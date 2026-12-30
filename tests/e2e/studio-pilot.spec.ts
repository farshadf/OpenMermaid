import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { blockLocalWrites, readLibrary, studioSource } from './fixtures/studio-library';
import { readFile } from 'node:fs/promises';
import { previewUrl } from './fixtures/preview-url';
import { diagramTemplates } from '../../src/data/templates';
import { encodeShareHash } from '../../src/lib/share/codec';

const release = '/editor/?customize=release-gantt-recipe';

test('desktop source disclosure reveals the code and keeps keyboard focus', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(release);
  const form = page.locator('dialog.guided');
  const summary = form.locator('summary');
  await summary.press('Enter');
  const source = form.getByLabel('Generated Mermaid source');
  await expect(source).toBeInViewport({ ratio: 0.99 });
  await expect(summary).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(source).toBeFocused();
  await expect(source).toHaveJSProperty('readOnly', true);
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Space');
  await expect(source).toBeHidden();
  await expect(summary).toBeInViewport({ ratio: 0.99 });
});

test('desktop milestone form shows all three events together', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/editor/?customize=project-milestones');
  const form = page.locator('dialog.guided');
  for (const event of ['First', 'Second', 'Third']) {
    for (const field of ['milestone', 'date', 'owner']) {
      await expect(form.getByLabel(event + ' ' + field)).toBeInViewport({ ratio: 0.99 });
    }
  }
  const panel = form.locator('.guided-form');
  expect(await panel.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});

test('guided keyboard tabs preserve edits and keep preview controls in reach at 320px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.goto(release);
  const form = page.getByRole('dialog', { name: 'Plan a release' });
  const notes = form.getByLabel('Release notes (days)');
  await notes.fill('6');
  await expect(form).toContainText('March 8, 2027', { timeout: 20000 });
  const customize = form.getByRole('tab', { name: 'Customize' });
  const preview = form.getByRole('tab', { name: 'Preview' });
  await customize.press('ArrowRight');
  await expect(preview).toBeFocused();
  await expect(preview).toHaveAttribute('aria-selected', 'true');
  await expect(notes).toBeHidden();
  await expect(form.getByRole('button', { name: 'Fit diagram' })).toBeEnabled();
  const buttons = form.locator('.pane-actions button');
  await expect(buttons).toHaveCount(5);
  for (let index = 0; index < 5; index++) {
    const button = buttons.nth(index);
    await expect(button).toBeInViewport();
    // Read CSS dimensions directly: Firefox's protocol can lose precision
    // subtracting fractional screen coordinates for a 44px target.
    const [width, height] = await button.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return [rect.width, rect.height] as const;
    });
    expect(width).toBeGreaterThanOrEqual(44);
    expect(height).toBeGreaterThanOrEqual(44);
  }
  await preview.press('Home');
  await expect(customize).toBeFocused();
  await expect(notes).toHaveValue('6');
  expect(await form.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(320);
  page.once('dialog', (question) => question.dismiss());
  await page.keyboard.press('Escape');
  await expect(notes).toHaveValue('6');
});

test('keyboard zoom and Fit keep the threshold decision and original document at 320px', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Chromium forced colors emulation');
  await page.setViewportSize({ width: 320, height: 720 });
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.goto('/editor/?customize=purchase-approval');
  const form = page.locator('dialog.guided');
  const threshold = form.locator('#guided-threshold');
  await expect(threshold).toBeVisible();
  const before = await readLibrary(page);
  expect(before).toHaveLength(1);
  await threshold.fill('750');
  const amount = form.locator('#guided-amount');
  const result = form.locator('.guided-result');
  await amount.fill('749');
  await expect(result).toHaveText('Only Manager approval is required.', { timeout: 15000 });
  await amount.fill('750');
  await expect(result).toHaveText('Manager and Finance approval are required.');

  const customize = form.getByRole('tab', { name: 'Customize' });
  const preview = form.getByRole('tab', { name: 'Preview' });
  await customize.press('End');
  await expect(preview).toBeFocused();
  await expect(preview).toHaveAttribute('aria-selected', 'true');
  const frame = form.frameLocator('iframe.preview-frame');
  const svg = frame.locator('[data-renderer-scene] > svg');
  await expect(svg).toContainText('Purchase 750');
  const height = () => svg.evaluate((el) => el.getBoundingClientRect().height);
  const original = await height();
  expect(original).toBeGreaterThan(0);
  await form.getByRole('button', { name: 'Zoom in' }).press('Enter');
  await expect.poll(height).toBeGreaterThan(original * 1.1);
  // Selection must stay visible when focus moves to the toolbar.
  await expect(preview).toHaveCSS('outline-style', 'solid');
  await expect(customize).not.toHaveCSS('outline-style', 'solid');
  await form.getByRole('button', { name: 'Fit diagram' }).press('Enter');
  await expect.poll(height).toBeCloseTo(original, 0);
  await expect(svg).toBeInViewport({ ratio: 0.99 });
  await preview.press('Home');
  await expect(customize).toBeFocused();
  await expect(amount).toHaveValue('750');
  page.once('dialog', (question) => question.accept());
  await page.keyboard.press('Escape');
  await expect(form).toBeHidden();
  expect(await readLibrary(page)).toEqual(before);
});

test('a rejected incoming snapshot leaves the changed release form usable', async ({ page }) => {
  await page.goto(release);
  const form = page.getByRole('dialog', { name: 'Plan a release' });
  const title = form.getByLabel('Release title');
  await title.fill('Keep this plan');
  const before = await readLibrary(page);
  const [original] = before;
  if (!original) throw new Error('Expected a saved draft');
  const hash = encodeShareHash({
    version: 1,
    title: 'Incoming',
    source: 'flowchart LR\n  Fresh --> Snapshot',
    createdWithMermaid: original.createdWithMermaid,
    appearance: original.appearance,
  });
  await page.evaluate(blockLocalWrites);
  page.once('dialog', (question) => question.accept());
  await page.evaluate((value) => {
    location.hash = value;
  }, hash);
  await expect(form.getByRole('alert')).toContainText('Could not open the shared diagram');
  await expect(title).toHaveValue('Keep this plan');
  expect(new URL(page.url()).hash).toBe(hash);
  expect(await readLibrary(page)).toEqual(before);
  const download = page.waitForEvent('download');
  await form.getByRole('button', { name: 'Download .mmd' }).click();
  expect(await readFile(await (await download).path(), 'utf8')).toContain('title Keep this plan');
});

test('Finder and the release form have no serious or critical axe findings', async ({ page }) => {
  const audit = async () => {
    const results = await new AxeBuilder({ page }).exclude('iframe').analyze();
    expect(
      results.violations.filter(({ impact }) => impact === 'serious' || impact === 'critical'),
    ).toEqual([]);
  };
  await page.goto('/templates/#finder');
  await expect(page.getByRole('region', { name: 'Diagram Finder' })).toBeVisible();
  await audit();
  const panel = page.getByRole('region', { name: 'Diagram Finder' });
  await panel.getByRole('button', { name: 'A project timeline' }).click();
  await panel.getByRole('button', { name: 'Show matches' }).click();
  await audit();
  await panel.getByRole('button', { name: 'Enlarge preview' }).last().click();
  await audit();
  await page.goto(release);
  await expect(page.getByRole('button', { name: 'Open in full editor' })).toBeEnabled({
    timeout: 20000,
  });
  await audit();
});

test('a failed document write preserves the inputs and the prior library', async ({ page }) => {
  await page.goto(release);
  const dialog = page.getByRole('dialog', { name: 'Plan a release' });
  const notes = dialog.getByLabel('Release notes (days)');
  await notes.fill('6');
  const before = await readLibrary(page);
  await page.evaluate(blockLocalWrites);
  await dialog.getByRole('button', { name: 'Open in full editor' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Could not create');
  await expect(notes).toHaveValue('6');
  await expect(dialog.getByRole('button', { name: 'Download .mmd' })).toBeEnabled();
  await expect(page).toHaveURL(/customize=release-gantt-recipe$/u);
  expect(await readLibrary(page)).toEqual(before);
});

test('a changed form must be discarded explicitly before accepting a snapshot', async ({
  page,
}) => {
  await page.goto(release);
  const title = page.getByLabel('Release title');
  await title.fill('Keep my edit');
  const [original] = await readLibrary(page);
  if (!original) throw new Error('Expected a saved draft');
  const source = 'flowchart LR\n  Fresh --> Snapshot';
  const hash = encodeShareHash({
    version: 1,
    title: 'Incoming',
    source,
    createdWithMermaid: original.createdWithMermaid,
    appearance: original.appearance,
  });
  page.once('dialog', (question) => question.dismiss());
  await page.evaluate((value) => {
    location.hash = value;
  }, hash);
  await expect(page).toHaveURL(/customize=release-gantt-recipe$/u);
  await expect(title).toHaveValue('Keep my edit');
  expect(await readLibrary(page)).toEqual([original]);
  page.once('dialog', (question) => question.accept());
  await page.evaluate((value) => {
    location.hash = value;
  }, hash);
  await expect(page).toHaveURL(/\/editor\/$/u);
  await expect(studioSource(page)).toHaveValue(source);
  expect(await readLibrary(page)).toHaveLength(2);
});

test('find, change, download and save a release without transmitting input', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url() + ' ' + (request.postData() ?? '')));
  await page.goto('/templates/#finder');
  const finder = page.getByRole('region', { name: 'Diagram Finder' });
  await finder.getByRole('button', { name: 'A project timeline', exact: true }).click();
  for (const name of ['Task dates and dependencies', 'A release']) {
    const choice = finder.getByRole('button', { name, exact: true });
    if (await choice.isVisible()) await choice.click();
  }
  const first = finder.getByRole('article').first();
  await expect(first).toContainText('Release Gantt');
  await first.getByRole('button', { name: 'Customize visually' }).click();
  await expect(page).toHaveURL(new RegExp('/editor/[?]customize=release-gantt-recipe$', 'u'));
  const dialog = page.getByRole('dialog', { name: 'Plan a release' });
  await dialog.getByLabel('Release title').fill('Private canary 73');
  await dialog.getByLabel('Release notes (days)').fill('6');
  await expect(dialog).toContainText('March 8, 2027', { timeout: 15000 });
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Download .mmd' }).click();
  const file = await download;
  const source = await readFile(await file.path(), 'utf8');
  expect(source).toContain('Notes :notes, after freeze, 6d');
  expect(source).toContain('after tests notes, 0d');
  const before = await readLibrary(page);
  await dialog.getByRole('button', { name: 'Open in full editor' }).click();
  await expect(page).toHaveURL(/\/editor\/$/u);
  await expect(studioSource(page)).toHaveValue(source);
  await page.reload();
  await expect(studioSource(page)).toHaveValue(source);
  expect(await readLibrary(page)).toHaveLength(before.length + 1);
  expect(
    requests.filter((request) =>
      /canary|after%20freeze|after freeze|template-uses/iu.test(request),
    ),
  ).toEqual([]);
});

test('picker keeps source-matched previews, favorites, and the original draft on cancellation', async ({
  page,
}) => {
  await page.goto('/editor/');
  const source = 'flowchart LR\n  Before --> After';
  await studioSource(page).fill(source);
  await page.getByRole('button', { name: 'Templates', exact: true }).click();
  const cards = page.locator('.template-picker .picker-slot:not([hidden]) article');
  await expect(cards).toHaveCount(diagramTemplates.length);
  const urls = await cards.evaluateAll((elements) =>
    elements.map((e) => [e.getAttribute('data-slug'), e.querySelector('img')?.getAttribute('src')]),
  );
  for (const item of diagramTemplates) {
    expect(urls).toContainEqual([item.slug, await previewUrl('template', item.slug, item.source)]);
  }
  await page.getByLabel('Search templates').fill('relese schedule');
  const first = cards.first();
  await expect(first).toHaveAttribute('data-slug', 'release-gantt-recipe');
  await first.getByRole('button', { name: /Favorite:/u }).click();
  await page.getByRole('button', { name: 'Favorites', exact: true }).click();
  await expect(cards).toHaveCount(1);
  await first.getByRole('button', { name: 'Customize visually' }).click();
  await page.getByLabel('Release title').fill('Try me');
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(studioSource(page)).toHaveValue(source);
  expect(await readLibrary(page)).toHaveLength(1);
});

test('unsupported guided links require an explicit action', async ({ page }) => {
  await page.goto('/editor/?customize=gantt-starter');
  await expect(page.getByText(/no guided form/u)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/editor\/$/u);
  expect(await readLibrary(page)).toHaveLength(1);
  await page.goto(release + '&template=gantt');
  await expect(studioSource(page)).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
