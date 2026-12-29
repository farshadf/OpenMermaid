import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import { chromium, expect } from '@playwright/test';

const site = 'https://public.openmermaid.test:18280';
const editor = 'https://editor.openmermaid.test:18280';
const legacy = 'https://legacy.openmermaid.test:18280';
const aggregate = process.env.PUBLIC_TELEMETRY_MODE === 'aggregate';
const source = 'flowchart LR\n  Keep --> PrivateCanary';
const shared = 'flowchart LR\n  Shared --> Snapshot';
const hash =
  '#v1:' +
  deflateSync(
    JSON.stringify({
      version: 1,
      source: shared,
      title: 'Shared snapshot',
      createdWithMermaid: '11.16.0',
      appearance: { theme: 'default', background: 'transparent' },
    }),
  ).toString('base64url');

async function readLibrary(page) {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('openmermaid');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const all = db.transaction('documents').objectStore('documents').getAll();
          all.onerror = () => reject(all.error);
          all.onsuccess = () => resolve(all.result);
          db.close();
        };
      }),
  );
}

async function verifyRecovery(context) {
  const tab = await context.newPage();
  await tab.goto(editor + '/editor/');
  const input = tab.getByLabel('Mermaid diagram source');
  await input.fill(source);
  await expect.poll(async () => (await readLibrary(tab))[0]?.source).toBe(source);
  const [draft] = await readLibrary(tab);
  const pending = source + ' --> Recovery';
  await tab.evaluate(
    ({ draft, pending }) => {
      localStorage.setItem('isolation-test', 'PrivateCanary');
      localStorage.setItem(
        'openmermaid:pending-draft:v1',
        JSON.stringify({
          expectedRevision: draft.revision,
          document: { ...draft, source: pending },
        }),
      );
    },
    { draft, pending },
  );
  const second = await context.newPage();
  await second.goto(editor + '/editor/');
  await expect(second.getByLabel('Mermaid diagram source')).toHaveValue(pending);
  await expect.poll(async () => (await readLibrary(tab))[0].source).toBe(pending);
  await tab.close();
  await second.close();
  return pending;
}

async function verifySplit(context) {
  const pending = await verifyRecovery(context);
  const page = await context.newPage();
  await page.goto(site + '/templates/gantt-starter/');
  assert.equal(await page.evaluate(() => localStorage.getItem('isolation-test')), null);
  assert.equal(
    await page.evaluate(async () =>
      (await indexedDB.databases()).some(({ name }) => name === 'openmermaid'),
    ),
    false,
  );
  const launch = page.locator('a[href*="?template=gantt-starter"]').first();
  await expect(launch).toHaveAttribute('href', editor + '/editor/?template=gantt-starter');
  await launch.click();
  await expect(page.locator('#document-title')).toHaveValue('Gantt chart');
  await expect(page).toHaveURL(editor + '/editor/');
  const response = await page.goto(site + '/editor/?template=gantt-starter' + hash);
  assert.equal(response.status(), 200);
  const prior = await response.request().redirectedFrom()?.response();
  assert.equal(prior?.status(), 308);
  assert.equal(prior.headers().location, editor + '/editor/?template=gantt-starter');
  await expect(page).toHaveURL(editor + '/editor/');
  await expect(page.getByLabel('Mermaid diagram source')).toHaveValue(shared);
  await page.reload();
  await expect(page.getByLabel('Mermaid diagram source')).toHaveValue(shared);
  const docs = await readLibrary(page);
  assert.equal(docs.length, 3);
  assert.equal(docs.filter(({ source }) => source === pending).length, 1);
  assert.equal(docs.filter(({ source }) => source === shared).length, 1);
  assert.deepEqual(await context.cookies(), []);
  await page.close();
}

async function verifyMigration(context) {
  const oldTab = await context.newPage();
  await oldTab.goto(legacy + '/editor/');
  await oldTab.getByLabel('Mermaid diagram source').fill(source);
  await expect.poll(async () => (await readLibrary(oldTab))[0]?.source).toBe(source);
  const original = await readLibrary(oldTab);
  await oldTab.getByRole('button', { name: 'Export diagram' }).click();
  const download = oldTab.waitForEvent('download');
  await oldTab.getByRole('button', { name: 'Mermaid source .mmd' }).click();
  const file = await download;
  const buffer = await readFile(await file.path());
  assert.equal(buffer.toString(), source);
  await oldTab.close();
  const next = await context.newPage();
  await next.goto(editor + '/editor/');
  await next.getByLabel('Mermaid diagram source').waitFor();
  const before = await readLibrary(next);
  await next
    .locator('input[type=file]')
    .setInputFiles({ name: file.suggestedFilename(), mimeType: 'text/plain', buffer });
  await expect(next.getByLabel('Mermaid diagram source')).toHaveValue(source);
  const after = await readLibrary(next);
  assert.equal(after.length, before.length + 1);
  assert.equal(after.filter((doc) => doc.source === source).length, 1);
  await next.goto(legacy + '/editor/');
  await expect(next.getByLabel('Mermaid diagram source')).toHaveValue(source);
  assert.deepEqual(await readLibrary(next), original);
  await next.close();
  console.log('Explicit source export/import, document counts and return to legacy origin passed.');
}

async function verifyReporting(context) {
  const page = await context.newPage();
  const reports = [];
  const counts = page.waitForResponse(site + '/api/telemetry/v1/template-counts');
  page.on('request', (request) => {
    if (request.url().endsWith('/template-uses')) reports.push(request);
  });
  await page.goto(site + '/templates/');
  assert.equal((await counts).status(), 200);
  await page.goto(site + '/privacy/');
  assert.equal(await page.locator('[data-template-telemetry-toggle]').count(), 0);
  await page.evaluate(() =>
    localStorage.setItem('open-mermaid:aggregate-template-usage:v1', 'enabled'),
  );
  const settings = page.locator('a[href*="settings=telemetry"]');
  await expect(settings).toHaveAttribute('href', editor + '/editor/?settings=telemetry');
  await settings.click();
  const toggle = page.getByLabel('Share privacy-minimized template usage');
  await expect(toggle).toBeVisible();
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await page.goto(editor + '/editor/?guide=flowcharts', { waitUntil: 'networkidle' });
  const input = page.getByLabel('Mermaid diagram source');
  await expect(input).toHaveValue(/Issue reported/u);
  await expect(page).toHaveURL(editor + '/editor/');
  assert.equal(reports.length, 0, 'Guide launches are not template applications');
  const reported = page.waitForResponse(editor + '/api/telemetry/v1/template-uses');
  await page.goto(editor + '/editor/?template=sequence-starter');
  const response = await reported;
  assert.equal(response.request().method(), 'POST');
  assert.equal(response.status(), 204);
  const { events } = response.request().postDataJSON();
  assert.equal(events.length, 1);
  assert.equal(events[0].templateId, 'sequence-starter');
  await expect(page).toHaveURL(editor + '/editor/');
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.locator('#document-title')).toHaveValue('Sequence diagram');
  assert.equal(reports.length, 1);

  // Fail only document writes: the telemetry queue must stay writable so an
  // erroneous event cannot be masked by the simulated quota failure.
  await page.addInitScript((origin) => {
    if (location.origin !== origin) return;
    IDBDatabase.prototype.transaction = new Proxy(IDBDatabase.prototype.transaction, {
      apply(target, database, args) {
        if (database.name === 'openmermaid' && args[1] === 'readwrite')
          throw new DOMException('Full', 'QuotaExceededError');
        return Reflect.apply(target, database, args);
      },
    });
  }, editor);
  await page.goto(editor + '/editor/?template=gantt-starter', { waitUntil: 'networkidle' });
  await expect(page.getByRole('button', { name: 'Retry opening example' })).toBeVisible();
  await expect(page.locator('#document-title')).toHaveValue('Sequence diagram');
  assert.equal(reports.length, 1, 'A failed document save must not count as a template use');
  await page.close();
  console.log(
    'Public counts, preference isolation, editor-only reporting, guide, reload and quota checks passed.',
  );
}

export async function checkSplitHosts() {
  const browser = await chromium.launch({
    args: [
      '--no-proxy-server',
      '--host-resolver-rules=MAP public.openmermaid.test 127.0.0.1, MAP editor.openmermaid.test 127.0.0.1, MAP legacy.openmermaid.test 127.0.0.1, MAP * ~NOTFOUND',
    ],
  });
  try {
    const context = await browser.newContext({ ignoreHTTPSErrors: true });
    context.setDefaultTimeout(30000);
    const violations = [];
    await context.route('**/*', async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (
        ![site, editor, legacy].includes(url.origin) ||
        request.url().includes(hash.slice(4)) ||
        decodeURIComponent(request.url()).includes('PrivateCanary') ||
        request.postData()?.includes('PrivateCanary')
      ) {
        violations.push('unexpected request');
        return route.abort();
      }
      return route.continue();
    });
    await verifySplit(context);
    await verifyMigration(context);
    if (aggregate) await verifyReporting(context);
    assert.deepEqual(violations, []);
    await context.close();
    console.log(
      'Split origin links, snapshot precedence, storage isolation, two-tab recovery, reload and cookies passed.',
    );
  } finally {
    await browser.close();
  }
}
