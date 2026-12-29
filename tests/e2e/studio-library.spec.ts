import { expect, test } from '@playwright/test';
import { getTemplate } from '../../src/data/templates';
import {
  readJournal,
  readLibrary,
  setupStudioLibrary,
  studioSource,
} from './fixtures/studio-library';

test('snapshot waits for a failed save and a second tab recovers the original before opening a template', async ({
  page,
}) => {
  const { saved, second, dirty, journal, snapshot } = await setupStudioLibrary(page);
  await page.evaluate((hash) => {
    location.hash = hash;
  }, snapshot);
  await expect(page.getByText('Local storage is full.', { exact: false })).toBeVisible();
  expect(new URL(page.url()).hash).toBe(snapshot);
  await expect(studioSource(page)).toHaveValue(dirty);
  expect(await readJournal(page)).toBe(journal);

  const release = getTemplate('release-gantt-recipe');
  if (!release) throw new Error('Missing release plan pilot');
  await second.goto('/editor/?template=' + release.slug);
  await expect(studioSource(second)).toHaveValue(release.source);
  await expect(second).toHaveURL(/\/editor\/$/u);
  expect(await readJournal(second)).toBeNull();
  await second.reload();
  await expect(studioSource(second)).toHaveValue(release.source);
  const library = await readLibrary(second);
  expect(library).toHaveLength(2);
  expect(library.find(({ id }) => id === saved.id)).toMatchObject({
    source: dirty,
    revision: saved.revision + 1,
  });
  expect(library.find(({ id }) => id !== saved.id)?.source).toBe(release.source);
  await second.close();
});

test('a snapshot takes precedence on recovery and reload creates no extra copies', async ({
  page,
}) => {
  const { saved, second, dirty, snapshot, shared } = await setupStudioLibrary(page);
  await second.goto('/editor/?template=gantt' + snapshot);
  await expect(studioSource(second)).toHaveValue(shared);
  await expect(second).toHaveURL(/\/editor\/$/u);
  expect(await readJournal(second)).toBeNull();
  await second.reload();
  await expect(studioSource(second)).toHaveValue(shared);
  const library = await readLibrary(second);
  expect(library).toHaveLength(2);
  expect(library.find(({ id }) => id === saved.id)?.source).toBe(dirty);
  expect(library.find(({ id }) => id !== saved.id)?.source).toBe(shared);
  await second.close();
});
