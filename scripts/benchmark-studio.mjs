import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { studioFixture } from './studio-fixture.mjs';
import { startServer } from './benchmark-server.mjs';

execFileSync(process.execPath, ['scripts/dist-manifest.mjs', 'verify'], { stdio: 'inherit' });
const bytes = await readFile('dist/openmermaid-artifact-manifest.json');
const manifest = JSON.parse(bytes);
const cpu = 4;
const entries = Number(process.argv.find((arg) => arg.startsWith('--entries='))?.slice(10) ?? 200);
assert([100, 200].includes(entries), 'Use --entries=100 or --entries=200');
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

const { experiments, sizes, originals } = await studioFixture(manifest, entries);
const server = await startServer(manifest, profile, 0, experiments);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await (
    await page.context().newCDPSession(page)
  ).send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await page.goto(server.origin + '/templates/');
  assert.equal(await page.locator('[data-template-card]').count(), entries);
  const loaded = async (imagePrefix, surface = page) => {
    await surface.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    const requests = server.requests.splice(0);
    return {
      requests: requests.length,
      images: requests.filter(
        ({ asset }) => asset.startsWith(imagePrefix) || asset.startsWith('/_assets/thumb-'),
      ).length,
      transferred: requests.reduce((sum, request) => sum + request.encodedBytes, 0),
    };
  };
  const initial = await loaded('/examples/templates/');
  const samples = await page.evaluate(
    async ({ queries, trials, entries }) => {
      const paint = () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now()))),
        );
      const search = document.querySelector('#template-query');
      const timings = { search: [], searchDispatch: [], answers: [], answerDispatch: [] };
      search.focus();
      await paint();
      for (let i = 0; i < trials; i++) {
        const start = performance.now();
        search.value = queries[i % queries.length];
        search.dispatchEvent(new Event('input', { bubbles: true }));
        timings.searchDispatch.push(performance.now() - start);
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
        timings.answerDispatch.push(performance.now() - begin);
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
  // Diagnostics only: dispatch excludes the browser's subsequent layout and paint.
  // Keep the full timings above as the pass/fail metric.
  const dispatchP95Ms = {
    search: p95(samples.searchDispatch),
    answers: p95(samples.answerDispatch),
  };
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
  // A separate profile prevents the public catalogue from warming editor images.
  const editor = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await (
    await editor.context().newCDPSession(editor)
  ).send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await editor.goto(server.origin + '/editor/');
  const choose = editor.getByRole('button', { name: 'Choose a Mermaid template' });
  await choose.waitFor();
  server.requests.length = 0;
  const start = performance.now();
  await choose.click();
  await editor.locator('.template-picker article').last().waitFor({ state: 'attached' });
  const picker = await loaded('/editor-examples/', editor);
  picker.openMs = performance.now() - start;
  assert.equal(await editor.locator('.template-picker article').count(), entries);
  for (const { images } of [initial, picker]) {
    assert(images > 0 && images < entries, 'Expected only some thumbnails to load up front');
  }
  const result = {
    manifest: createHash('sha256').update(bytes).digest('hex'),
    browser: browser.version(),
    cpu,
    entries,
    originals,
    sizes,
    initial,
    picker,
    trials,
    queries,
    samples,
    guided,
    p95Ms: summary,
    dispatchP95Ms,
  };
  await mkdir('reports/v3-performance', { recursive: true });
  await writeFile(
    'reports/v3-performance/' + result.manifest + '-' + Date.now() + '.json',
    JSON.stringify(result, null, 2),
  );
  console.log({
    entries,
    sizes,
    initial,
    picker,
    p95Ms: summary,
    dispatchP95Ms,
    coldFinderMs: samples.coldFinder,
    guided,
  });
  if (Math.max(summary.search, summary.answers) > 100) process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
