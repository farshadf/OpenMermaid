import { expect, test } from '@playwright/test';
import { readLibrary, studioSource } from './fixtures/studio-library';
import { getTemplate } from '../../src/data/templates';

const release = '/editor/?customize=release-gantt-recipe';

test('comparison, backtracking and dismissal preserve search, focus and the library', async ({
  page,
}) => {
  await page.goto('/editor/');
  await expect(studioSource(page)).toBeVisible();
  const before = await readLibrary(page);
  await page.getByRole('button', { name: 'Templates', exact: true }).click();
  const query = page.getByLabel('Search templates');
  await query.fill('API retry');
  const open = page.getByRole('button', { name: 'Help me choose' });
  await open.click();
  const panel = page.getByRole('region', { name: 'Diagram Finder' });
  await panel.getByRole('button', { name: 'Show matches' }).click();
  const titles = panel.getByRole('heading', { level: 3 });
  await expect(titles).toHaveCount(3);
  const names = await titles.allTextContents();
  await panel.getByRole('button', { name: 'Compare with first' }).last().click();
  await expect(titles).toHaveText([names[0] ?? '', names[2] ?? '']);
  const enlarge = panel.getByRole('button', { name: 'Enlarge preview' }).first();
  await enlarge.press('Enter');
  await expect(panel.getByRole('button', { name: 'Reduce preview' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await expect(panel.getByRole('article')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(enlarge).toBeFocused();
  await expect(titles).toHaveText([names[0] ?? '', names[2] ?? '']);
  await panel.getByRole('button', { name: 'Show all suggestions' }).click();
  await panel.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(panel.getByRole('heading').first()).toContainText('Question 1');
  await panel.getByRole('button', { name: 'Browse all' }).click();
  await expect(open).toBeFocused();
  await expect(query).toHaveValue('API retry');
  await page.getByRole('button', { name: 'Recently used' }).click();
  await expect(page.locator('.picker-count')).toContainText('Templates you use');
  expect(await readLibrary(page)).toEqual(before);
});

test('invalid edits remove the current outcome and reset restores the exact source', async ({
  page,
}) => {
  await page.goto(release);
  const form = page.getByRole('dialog', { name: 'Plan a release' });
  const launch = form.getByRole('button', { name: 'Open in full editor' });
  await expect(launch).toBeEnabled({ timeout: 20000 });
  const before = await readLibrary(page);
  const notes = form.getByLabel('Release notes (days)');
  await notes.fill('6');
  await notes.fill('9');
  await form.getByLabel('Release title').fill('%%{init: malicious}%%');
  await expect(form).toContainText('Showing the last valid preview');
  await expect(form).not.toContainText('Earliest launch:');
  await expect(launch).toBeDisabled();
  await expect(form.getByRole('button', { name: 'Download .mmd' })).toBeDisabled();
  await form.getByLabel('Release title').fill('Review');
  await expect(form).toContainText('March 11, 2027');
  page.once('dialog', (question) => question.accept());
  await form.getByRole('button', { name: 'Reset to example' }).click();
  await expect(form).toContainText('March 6, 2027');
  await form.getByText('Generated source', { exact: true }).click();
  const template = getTemplate('release-gantt-recipe');
  if (!template) throw new Error('Missing reviewed release example');
  await expect(form.getByLabel('Generated Mermaid source')).toHaveValue(template.source);
  await form.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page).toHaveURL(/\/editor\/$/u);
  expect(await readLibrary(page)).toEqual(before);
});

for (const [entry, chunk] of [
  ['link', 'GuidedSession'],
  ['picker', 'GuidedSession'],
  ['link', 'OperationSessions'],
  ['picker', 'OperationSessions'],
] as const) {
  test(`retrying a missing form from the ${entry} (${chunk}) preserves the draft and opens no copy`, async ({
    page,
  }) => {
    let requests = 0;
    await page.route('**/_assets/' + chunk + '.*.js', (route) => {
      if (++requests === 1) return route.abort();
      return route.continue();
    });
    if (entry === 'link') {
      await page.goto(release);
    } else {
      await page.goto('/editor/');
      await studioSource(page).fill('flowchart LR\n  Existing --> Draft');
      await page.getByRole('button', { name: 'Templates', exact: true }).click();
      await page.getByLabel('Search templates').fill('release schedule');
      await page.getByRole('button', { name: 'Customize visually' }).first().click();
    }
    const retry = page.getByRole('button', { name: 'Retry loading templates' });
    await expect(retry).toBeVisible();
    if (entry === 'picker') {
      await expect
        .poll(async () => (await readLibrary(page))[0]?.source)
        .toBe('flowchart LR\n  Existing --> Draft');
    }
    const before = await readLibrary(page);
    await retry.click();
    const form = page.getByRole('dialog', { name: 'Plan a release' });
    await expect(form).toBeVisible();
    await expect(form.getByRole('button', { name: 'Open in full editor' })).toBeEnabled({
      timeout: 20000,
    });
    expect(requests).toBe(2);
    expect(await readLibrary(page)).toEqual(before);
  });
}

test('a renderer outage preserves the changed plan and permits a source download and retry', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'One full timeout tests the guided recovery UI.');
  test.setTimeout(60000);
  let missing = true;
  await page.route(/\/renderer\/assets\/runtime\.[a-f0-9]{64}\.js$/u, (route) =>
    missing ? route.fulfill({ status: 404 }) : route.continue(),
  );
  await page.goto(release);
  const form = page.getByRole('dialog', { name: 'Plan a release' });
  await form.getByLabel('Release notes (days)').fill('6');
  await expect(form).toContainText('Preview unavailable', { timeout: 35000 });
  const launch = form.getByRole('button', { name: 'Open in full editor' });
  await expect(launch).toBeDisabled();
  await expect(form.getByRole('button', { name: 'Download .mmd' })).toBeEnabled();
  missing = false;
  await form.getByRole('button', { name: 'Retry preview' }).click();
  await expect(form).toContainText('March 8, 2027', { timeout: 15000 });
  await expect(launch).toBeEnabled();
});
