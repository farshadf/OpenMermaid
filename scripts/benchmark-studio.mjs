import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { JSDOM } from 'jsdom';
import { startServer } from './benchmark-server.mjs';

execFileSync(process.execPath, ['scripts/dist-manifest.mjs', 'verify'], { stdio: 'inherit' });
const bytes = await readFile('dist/openmermaid-artifact-manifest.json');
const manifest = JSON.parse(bytes);
const cpu = 4;
const entries = 200;
const trials = 50;
const profile = { latencyMs: 0, mbps: 0 };
const queries = [
  're',
  'release',
  'relese schedule',
  'api retry',
  'workflow',
  'order items',
  'project timeline',
  'sequence',
  'flowchart',
  '',
];

// Scale only the response in this benchmark. Keep the deployed HTML and JS untouched.
const dom = new JSDOM(await readFile('dist/templates/index.html', 'utf8'));
const cards = [...dom.window.document.querySelectorAll('[data-template-card]')];
assert(cards.length && cards.length <= entries);
for (let i = cards.length; i < entries; i++) {
  const original = cards[i % cards.length];
  const card = original.cloneNode(true);
  card.dataset.slug += '-sample-' + i;
  card.dataset.rank = String(i);
  original.parentElement.append(card);
}
const html = dom.serialize();
dom.window.close();
// Browser interception would disable the HTTP cache and re-fetch every illustration.
const server = await startServer(manifest, profile, 0, new Map([['/templates/', html]]));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await (
    await page.context().newCDPSession(page)
  ).send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await page.goto(server.origin + '/templates/');
  assert.equal(await page.locator('[data-template-card]').count(), entries);
  const samples = await page.evaluate(
    async ({ queries, trials, entries }) => {
      const paint = () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now()))),
        );
      const search = document.querySelector('#template-query');
      const timings = { search: [], answers: [] };
      search.focus();
      await paint();
      for (let i = 0; i < trials; i++) {
        const start = performance.now();
        search.value = queries[i % queries.length];
        search.dispatchEvent(new Event('input', { bubbles: true }));
        timings.search.push((await paint()) - start);
        const count = document.querySelectorAll('[data-template-card]').length;
        if (!count || (search.value && count === entries))
          throw Error('Search did not filter cards');
      }
      const start = performance.now();
      document.querySelector('[data-open-finder]').click();
      while (!document.querySelector('.finder-options button')) {
        if (performance.now() - start > 10000) throw Error('Finder did not load');
        await paint();
      }
      const coldFinder = (await paint()) - start;
      for (let i = 0; i < trials; i++) {
        const options = document.querySelectorAll('.finder-options button');
        const button = options[i % options.length];
        const begin = performance.now();
        button.click();
        timings.answers.push((await paint()) - begin);
        if (button.isConnected) throw Error('Finder did not advance');
        const back = [...document.querySelectorAll('.finder-actions button')].find(
          (b) => b.textContent === 'Back',
        );
        back.click();
        await paint();
      }
      return { ...timings, coldFinder };
    },
    { queries, trials, entries },
  );
  const p95 = (values) => [...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1];
  const summary = { search: p95(samples.search), answers: p95(samples.answers) };
  await page.goto(server.origin + '/editor/?customize=release-gantt-recipe');
  const form = page.getByRole('dialog', { name: 'Plan a release' });
  await form.locator('.render-state[data-state="ready"]').waitFor({ state: 'attached' });
  const guided = await form.evaluate(async (dialog) => {
    const duration = dialog.querySelector('#guided-notes');
    const outcome = dialog.querySelector('.guided-result');
    const initial = performance.now();
    const edits = [];
    for (const [value, date] of [
      ['6', 'March 8'],
      ['4', 'March 6'],
      ['7', 'March 9'],
      ['2', 'March 6'],
    ]) {
      const start = performance.now();
      duration.value = value;
      duration.dispatchEvent(new Event('input', { bubbles: true }));
      while (
        !outcome.textContent.includes(date) ||
        !dialog.querySelector('.render-state[data-state="ready"]')
      ) {
        if (performance.now() - start > 10000) throw Error('Outdated guided render');
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
      edits.push(performance.now() - start);
    }
    return { initialReadyMs: initial, editsMs: edits };
  });
  const result = {
    manifest: createHash('sha256').update(bytes).digest('hex'),
    browser: browser.version(),
    cpu,
    entries,
    originals: cards.length,
    trials,
    queries,
    samples,
    guided,
    p95Ms: summary,
  };
  await mkdir('reports/v3-performance', { recursive: true });
  await writeFile(
    'reports/v3-performance/' + result.manifest + '-' + Date.now() + '.json',
    JSON.stringify(result, null, 2),
  );
  console.log({ p95Ms: summary, coldFinderMs: samples.coldFinder, guided });
  if (Math.max(summary.search, summary.answers) > 100) process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
