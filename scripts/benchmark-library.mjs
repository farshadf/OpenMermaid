import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { loadavg } from 'node:os';
import { startServer } from './benchmark-server.mjs';

// Run the real repository independently of Preact on a disposable origin.
const probe = await build({
  entryPoints: ['src/lib/storage/index.ts'],
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'storageProbe',
});
execFileSync(process.execPath, ['scripts/dist-manifest.mjs', 'verify'], { stdio: 'inherit' });
const raw = await readFile('dist/openmermaid-artifact-manifest.json');
const server = await startServer(JSON.parse(raw), { latencyMs: 0 }, 0);
const browser = await chromium.launch();
const samples = [];
const runs = process.argv.includes('--smoke') ? 1 : 5;
try {
  for (const count of [1, 100, 1000])
    for (let run = 0; run < runs; run++) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      page.setDefaultTimeout(60000);
      await page.goto(server.origin + '/empty-benchmark-page');
      await page.setContent('<!doctype html><title>Library probe</title>');
      await page.addScriptTag({ content: probe.outputFiles[0].text });
      const sample = await page.evaluate(async (count) => {
        const { IndexedDbDiagramRepository, writeRecoveryJournal, RECOVERY_JOURNAL_KEY } =
          window.storageProbe;
        const repo = new IndexedDbDiagramRepository({ enableBroadcast: false });
        const records = Array.from({ length: count }, (_, i) => {
          const time = new Date(1750000000000 - i * 1000).toISOString();
          return {
            id: crypto.randomUUID(),
            schemaVersion: 1,
            revision: 1,
            title: 'Synthetic ' + i,
            appearance: { theme: 'default', background: 'transparent' },
            createdWithMermaid: '11.16.0',
            createdAt: time,
            updatedAt: time,
            source:
              'flowchart LR\nA --> B\n%% ' +
              (i === count - 1 ? 'LastRecord' : 'Other') +
              'x'.repeat(i % 20 === 0 || i === count - 1 ? 49800 : i * 3),
          };
        });
        await Promise.all(records.map((doc) => repo.put(doc)));
        await repo.close();
        const reader = new IndexedDbDiagramRepository({ enableBroadcast: false });
        const before = performance.now();
        const result = await reader.list();
        const list = performance.now() - before;
        await reader.close();
        if (result.length !== count) throw Error('Missing synthetic records');
        const start = performance.now();
        for (let i = 0; i < 20; i++) {
          if (!writeRecoveryJournal({ ...result[0], source: result[0].source + i }, 1))
            throw Error('Recovery failed');
        }
        const journal = (performance.now() - start) / 20;
        localStorage.removeItem(RECOVERY_JOURNAL_KEY);
        return { count, list, journal };
      }, count);
      sample.load = loadavg()[0];
      await page.addInitScript(() => {
        const m = (window.timings = {});
        const create = Document.prototype.createElementNS;
        Document.prototype.createElementNS = function (ns, tag, ...args) {
          if (tag === 'ul') m.listStart ??= performance.now();
          return create.call(this, ns, tag, ...args);
        };
        new MutationObserver(() => {
          if (!m.firstRow && document.querySelector('.library-item'))
            m.firstRow = performance.now();
        }).observe(document, { childList: true, subtree: true });
        document.addEventListener(
          'input',
          (e) => {
            if (e.target.matches('.source-textarea')) m.input = performance.now();
          },
          true,
        );
      });
      await page.goto(server.origin + '/editor/');
      await page.waitForFunction(
        () => document.querySelector('.source-textarea:enabled')?.value.length > 49800,
      );
      Object.assign(
        sample,
        await page.evaluate(async (count) => {
          const m = window.timings;
          const paint = () =>
            new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now()))),
            );
          const ready = await paint();
          const input = document.querySelector('input[type=search]');
          const start = performance.now();
          input.value = 'lastrecord';
          input.dispatchEvent(new InputEvent('input', { bubbles: true }));
          const search = (await paint()) - start;
          const buttons = document.querySelectorAll('.library-item__button');
          if (
            buttons.length !== 1 ||
            buttons[0].querySelector('.library-item__title').textContent !==
              'Synthetic ' + (count - 1)
          )
            throw Error('Full-source search failed');
          m.selected = performance.now();
          buttons[0].click();
          return { ready, construct: m.firstRow - m.listStart, layout: ready - m.firstRow, search };
        }, count),
      );
      await page.waitForFunction(() =>
        document.querySelector('.source-textarea')?.value.includes('LastRecord'),
      );
      sample.switch =
        count === 1 ? null : await page.evaluate(() => performance.now() - window.timings.selected);
      sample.block = await page.evaluate(async () => {
        const source = document.querySelector('.source-textarea');
        source.value += 'Z';
        source.dispatchEvent(new InputEvent('input', { bubbles: true }));
        await Promise.resolve();
        return performance.now() - window.timings.input;
      });
      await page.waitForFunction(
        () =>
          document.querySelector('.save-state[data-state=saved]') &&
          !localStorage.getItem('openmermaid:pending-draft:v1'),
      );
      sample.autosave = await page.evaluate(() => performance.now() - window.timings.input);
      await page.reload();
      await page.waitForFunction(() =>
        document.querySelector('.source-textarea')?.value.endsWith('Z'),
      );
      sample.reopen = await page.evaluate(() => performance.now());
      // Simulate an interrupted save with no unload handler available to flush it.
      await page.goto(server.origin + '/favicon.svg');
      await page.evaluate(async () => {
        const db = await new Promise((resolve, reject) => {
          const open = indexedDB.open('openmermaid');
          open.onsuccess = () => resolve(open.result);
          open.onerror = () => reject(open.error);
        });
        const record = await new Promise((resolve, reject) => {
          const cursor = db
            .transaction('documents')
            .objectStore('documents')
            .index('by-updated-at')
            .openCursor(null, 'prev');
          cursor.onsuccess = () => resolve(cursor.result.value);
          cursor.onerror = () => reject(cursor.error);
        });
        db.close();
        if (!record.source.endsWith('Z')) throw Error('Save not persisted');
        localStorage.setItem(
          'openmermaid:pending-draft:v1',
          JSON.stringify({
            document: { ...record, source: record.source + 'R', revision: record.revision + 1 },
            expectedRevision: record.revision,
          }),
        );
      });
      await page.goto(server.origin + '/editor/');
      await page.waitForFunction(
        () =>
          document.querySelector('.source-textarea')?.value.endsWith('ZR') &&
          !localStorage.getItem('openmermaid:pending-draft:v1'),
      );
      sample.recovery = await page.evaluate(() => performance.now());
      if (count > 50 && (await page.locator('.document-list[data-total]').count())) {
        const rows = page.locator('.library-item');
        if ((await rows.count()) !== 50) throw Error('Initial list was not bounded');
        const next = page.getByRole('button', { name: 'Show more', exact: false });
        await next.focus();
        await next.press('Enter');
        await page.waitForFunction(
          () => document.activeElement === document.querySelectorAll('.library-item__button')[50],
        );
        if ((await rows.count()) !== 100) throw Error('Missing next page of documents');
      }
      await page.close();
      samples.push(sample);
      console.log(sample);
    }
  await mkdir('reports/v2-performance', { recursive: true });
  await writeFile(
    'reports/v2-performance/library-' + Date.now() + '.json',
    JSON.stringify(
      {
        manifest: createHash('sha256').update(raw).digest('hex'),
        browser: browser.version(),
        samples,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
  server.close();
}
