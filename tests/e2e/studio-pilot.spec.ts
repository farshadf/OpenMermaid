import { expect, test } from '@playwright/test';
import { readLibrary, studioSource } from './fixtures/studio-library';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { diagramTemplates } from '../../src/data/templates';

const release = '/editor/?customize=release-gantt-recipe';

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
  await page.getByRole('button', { name: 'Choose a Mermaid template' }).click();
  const cards = page.locator('.template-picker article');
  await expect(cards).toHaveCount(diagramTemplates.length);
  const urls = await cards.evaluateAll((elements) =>
    elements.map((e) => [e.getAttribute('data-slug'), e.querySelector('img')?.getAttribute('src')]),
  );
  for (const item of diagramTemplates) {
    expect(urls).toContainEqual([
      item.slug,
      '/editor-examples/' + createHash('sha256').update(item.source).digest('hex') + '.svg',
    ]);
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
