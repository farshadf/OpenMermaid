// Test only. Apache serves disposable copies, never the operator's archive.
import assert from 'node:assert/strict';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packageEnvironment, verifyPackage } from './dashboard.mjs';

const immutable =
  /^(?:_assets\/(?:[\w.-]+\.[\w-]{8}\.(?:js|css)|thumb-[a-f0-9]{24}\.webp)|renderer\/assets\/runtime\.[a-f0-9]{64}\.js|editor-examples\/[a-f0-9]{64}\.svg)$/u;

async function materialize(root, active, retained) {
  const files = new Map(active);
  for (const [key, bytes] of retained) {
    if (!immutable.test(key.slice(key.indexOf('/') + 1))) continue;
    const existing = files.get(key);
    if (existing) assert(existing.equals(bytes), 'Immutable asset collision: ' + key);
    else files.set(key, bytes);
  }
  for (const [key, bytes] of files) {
    const path = join(root, key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes, { flag: 'wx' });
  }
  return files.size - active.size;
}

export async function prepareTransition(scratch, current, previous, staging) {
  const id = basename(current);
  assert.notEqual(previous, id, 'A rollback needs two distinct inventories.');
  assert.match(previous, /^[a-f0-9]{64}$/u);
  const archive = fileURLToPath(
    new URL(staging ? '../reports/staging/' : '../reports/hostinger/', import.meta.url),
  );
  const profile = packageEnvironment(staging ? 'staging' : 'fallback', {});
  const { verified: old } = await verifyPackage(join(archive, previous), profile, previous);
  const { verified: next } = await verifyPackage(current, profile, id);
  const restored = join(scratch, 'restored');
  const updated = join(scratch, 'updated');
  const original = join(scratch, 'original');
  const keptPrevious = await materialize(updated, next, old);
  const keptNext = await materialize(restored, old, next);
  assert(keptPrevious && keptNext, 'Expected different client assets in both directions.');
  const swap = async (out, incoming) => {
    await rename(current, out);
    await rename(incoming, current);
  };
  console.log('Loopback pairs:', { previous, id, keptPrevious, keptNext });
  // Bind each navigation to the actual HTML of the expected host and version.
  const checkPage = async (files, response) => {
    assert(response?.ok(), 'Expected a fresh HTML response');
    const { hostname, pathname } = new URL(response.url());
    const expected = files.get(hostname + pathname + 'index.html');
    assert(expected?.equals(Buffer.from(await response.text())), 'Wrong release: ' + pathname);
  };
  return {
    previousPage: (response) => checkPage(old, response),
    candidatePage: (response) => checkPage(next, response),
    start: () => swap(original, restored),
    update: () => swap(restored, updated),
    rollback: () => swap(updated, restored),
    finish: () => swap(restored, original),
  };
}

export async function exerciseTransition(pair, isolatedPage, expect, site, editor) {
  const page = await isolatedPage();
  const source = page.getByLabel('Mermaid diagram source');
  const first = 'flowchart LR\n  Preserve --> BeforeUpdate';
  const second = 'flowchart LR\n  Preserve --> AfterRollback';
  const save = async (value) => {
    await source.fill(value);
    await expect(page.locator('.save-state')).toHaveAttribute('data-state', 'saved');
  };
  const openPicker = async () => {
    await page.getByRole('button', { name: /^(?:Templates|Choose a Mermaid template)$/u }).click();
    await page.getByLabel('Search templates').fill('gantt');
    await expect(
      page
        .getByRole('dialog')
        .getByRole('button', { name: /^Gantt chart/iu })
        .first(),
    ).toBeVisible();
  };
  await pair.start();
  await pair.previousPage(await page.goto(editor + '/editor/'));
  await save(first);
  await pair.update();
  // The old tab has not fetched its picker yet. It must still be loadable.
  await openPicker();
  await pair.candidatePage(await page.reload());
  await expect(source).toHaveValue(first);
  // A plain draft doesn't exercise the four-theme reader in the production archive.
  await page.getByRole('button', { name: 'Diagram theme' }).click();
  await page.getByRole('button', { name: /^Ocean blue/ }).click();
  await save(second);
  await pair.candidatePage(await page.reload());
  await expect(page.getByRole('button', { name: 'Diagram theme' })).toHaveAttribute(
    'title',
    /Ocean blue/,
  );
  const catalogue = await isolatedPage();
  await pair.candidatePage(await catalogue.goto(site + '/templates/'));
  await expect(catalogue.getByRole('button', { name: 'Help me choose' }).first()).toBeVisible();
  await pair.rollback();
  // Now both V3 tabs must be able to lazy-load against the restored roots.
  await openPicker();
  await page.getByLabel('Search templates').fill('release schedule');
  await page.getByRole('button', { name: 'Customize visually' }).first().click();
  await expect(page.getByRole('button', { name: 'Open in full editor' })).toBeEnabled({
    timeout: 20000,
  });
  await catalogue.getByRole('button', { name: 'Help me choose' }).first().click();
  await expect(catalogue.getByRole('button', { name: 'Show matches' })).toBeVisible();
  await pair.previousPage(await page.reload());
  await expect(source).toHaveValue(second);
  await page.getByRole('button', { name: 'Render preview' }).click();
  await expect(
    page.frameLocator('iframe.preview-frame').locator('[data-renderer-scene] svg'),
  ).toContainText('AfterRollback', { timeout: 20000 });
  await pair.previousPage(await catalogue.reload());
  await expect(catalogue.getByLabel('Search the catalogue')).toBeVisible();
  await pair.finish();
  await pair.candidatePage(await page.reload());
  await expect(source).toHaveValue(second);
  await expect(page.getByRole('button', { name: 'Diagram theme' })).toHaveAttribute(
    'title',
    /Ocean blue/,
  );
  console.log(
    'Previous, updated, restored and re-updated clients: picker, Finder, form, draft and palette passed.',
  );
}
