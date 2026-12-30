import { expect, type Page } from '@playwright/test';

import { MERMAID_VERSION } from '../../../src/lib/documents';
import { fromStoredRecord } from '../../../src/lib/storage/palette-record';
import { encodeShareHash } from '../../../src/lib/share/codec';
import { RECOVERY_JOURNAL_KEY } from '../../../src/lib/storage/recovery-journal';

export const studioSource = (page: Page) => page.getByLabel('Mermaid diagram source');
export const readJournal = (page: Page) =>
  page.evaluate((key) => localStorage.getItem(key), RECOVERY_JOURNAL_KEY);

export async function readLibrary(page: Page) {
  const records = await page.evaluate(
    () =>
      new Promise<unknown[]>((resolve, reject) => {
        const open = indexedDB.open('openmermaid');
        open.onerror = () => reject(open.error ?? new Error('Could not open the local library.'));
        open.onsuccess = () => {
          const db = open.result;
          const read = db.transaction('documents').objectStore('documents').getAll();
          read.onerror = () => reject(read.error ?? new Error('Could not read documents.'));
          read.onsuccess = () => resolve(read.result);
          db.close();
        };
      }),
  );
  return records.map((record) => fromStoredRecord(record, MERMAID_VERSION));
}

// Fail writes in this tab until navigation. The application itself must journal the dirty edit.
export function blockLocalWrites() {
  const original = Reflect.get(IDBDatabase.prototype, 'transaction');
  IDBDatabase.prototype.transaction = new Proxy(original, {
    apply(target, db: IDBDatabase, args: Parameters<IDBDatabase['transaction']>) {
      if (db.name === 'openmermaid' && args[1] === 'readwrite') {
        throw new DOMException('Full', 'QuotaExceededError');
      }
      return Reflect.apply(target, db, args);
    },
  });
}

export async function setupStudioLibrary(page: Page) {
  await page.goto('/editor/');
  await expect(studioSource(page)).toBeVisible();
  await expect(page.locator('.save-state')).toHaveAttribute('data-state', 'saved');
  const [saved] = await readLibrary(page);
  if (!saved) throw new Error('No durable document on first launch.');

  const second = await page.context().newPage();
  await second.goto('/editor/');
  await expect(studioSource(second)).toHaveValue(saved.source);

  const dirty = 'flowchart LR\n  Original --> Unsaved';
  await page.evaluate(blockLocalWrites);
  await studioSource(page).fill(dirty);
  await expect(page.locator('.save-state')).toHaveAttribute('data-state', 'error');
  const journal = await readJournal(page);
  if (!journal) throw new Error('No recovery record for the unsaved change.');
  expect(JSON.parse(journal)).toMatchObject({
    document: { id: saved.id, source: dirty },
    expectedRevision: saved.revision,
  });
  expect(await readLibrary(second)).toEqual([saved]);

  const shared = 'flowchart LR\n  Snapshot --> Copy';
  const snapshot = encodeShareHash({
    version: 1,
    title: 'Studio snapshot',
    source: shared,
    createdWithMermaid: saved.createdWithMermaid,
    appearance: saved.appearance,
  });
  return { saved, second, dirty, journal, shared, snapshot };
}
