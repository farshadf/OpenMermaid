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
const mode = process.argv.find((arg) => arg.startsWith('--entries='))?.slice(10) ?? '200';
assert(
  ['actual', '100', '200'].includes(mode),
  'Use --entries=actual, --entries=100 or --entries=200',
);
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

const { experiments, sizes, originals, entries, thumbnails } = await studioFixture(
  manifest,
  mode === 'actual' ? undefined : Number(mode),
);
if (mode === 'actual') {
  assert.equal(experiments.size, 0);
  assert.equal(sizes.actualArtifactBytes, sizes.simulatedBytes);
}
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
  const catalogueGrid = { input: '#template-query', card: '[data-template-card]' };
  const pickerGrid = {
    input: '.template-search input',
    card: '.template-grid article:not([hidden] *)',
  };
  const measureSearch = (surface, { input, card }) =>
    surface.evaluate(
      async ({ queries, trials, entries, input, card }) => {
        const paint = () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now()))),
          );
        const search = document.querySelector(input);
        const timings = {
          search: [],
          searchDispatch: [],
          results: [],
          leaders: [],
          leaderReady: [],
        };
        search.focus();
        await paint();
        const slugs = () =>
          Array.from(document.querySelectorAll(card), (tile) => tile.dataset.slug);
        const original = slugs();
        const rankings = [];
        for (let i = 0; i < trials; i++) {
          const start = performance.now();
          search.value = queries[i % queries.length];
          search.dispatchEvent(new Event('input', { bubbles: true }));
          timings.searchDispatch.push(performance.now() - start);
          timings.search.push((await paint()) - start);
          const cards = slugs();
          rankings.push(cards);
          const count = cards.length;
          timings.results.push(count);
          timings.leaders.push(cards[0]);
          const image = document.querySelector(card)?.querySelector('img');
          timings.leaderReady.push(
            Boolean(image && !image.hidden && image.complete && image.naturalWidth),
          );
          if (search.value ? !count || count === entries : count !== entries)
            throw Error('Search did not filter or restore cards');
        }
        return { timings, original, rankings };
      },
      { queries, trials, entries, input, card },
    );
  const catalogue = await measureSearch(page, catalogueGrid);
  const finder = await page.evaluate(async (trials) => {
    const paint = () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now()))),
      );
    const timings = { answers: [], answerDispatch: [] };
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
  }, trials);
  const samples = { ...catalogue.timings, ...finder };
  const p95 = (values) => [...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1];
  const summary = { search: p95(samples.search), answers: p95(samples.answers) };
  // Retain individual actions so intermittent delays do not disappear in an average.
  const slowQueries = (timings) =>
    timings.search.flatMap((ms, i) =>
      ms > 100
        ? [
            {
              index: i,
              query: queries[i % queries.length],
              results: timings.results[i],
              dispatchMs: timings.searchDispatch[i],
              totalMs: ms,
            },
          ]
        : [],
    );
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
  const choose = editor.getByRole('button', { name: 'Templates', exact: true });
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
  const pickerResults = await measureSearch(editor, pickerGrid);
  const editorSearch = pickerResults.timings;
  // Count actual requests separately from the number of matching DOM cards.
  // Do not sample the network inside the timed input loop.
  picker.searchImages = server.requests.filter(
    ({ asset }) => asset.startsWith('/editor-examples/') || asset.startsWith('/_assets/thumb-'),
  ).length;
  assert.equal(catalogue.original.length, entries);
  assert(catalogue.original.every(Boolean));
  assert.equal(new Set(catalogue.original).size, entries);
  assert.deepEqual([...pickerResults.original].sort(), [...catalogue.original].sort());
  for (let i = 0; i < trials; i++) {
    const query = queries[i % queries.length];
    if (query) {
      assert.deepEqual(pickerResults.rankings[i], catalogue.rankings[i], 'Rank mismatch: ' + query);
    } else {
      // Each surface must restore its own default order, not just the count.
      for (const grid of [catalogue, pickerResults])
        assert.deepEqual(grid.rankings[i], grid.original);
    }
  }
  summary.pickerSearch = p95(editorSearch.search);
  dispatchP95Ms.pickerSearch = p95(editorSearch.searchDispatch);
  const slowSearches = slowQueries(samples);
  const slowPickerSearches = slowQueries(editorSearch);
  // A DOM match alone can be a blank, deferred tile. Replay once after all
  // timing and request samples so waiting for image decode can't warm them.
  const checkPreviews = async (surface, { input, card }, timings) => {
    const search = surface.locator(input);
    const leader = surface.locator(card).first();
    const previews = [];
    for (const [i, query] of queries.entries()) {
      await search.fill(query);
      const slug = timings.leaders[i];
      await surface.waitForFunction(
        ({ card, slug }) => document.querySelector(card)?.dataset.slug === slug,
        { card, slug },
        { timeout: 5000 },
      );
      assert.equal(await leader.getAttribute('data-slug'), slug);
      const img = leader.locator('img');
      await img.waitFor({ state: 'visible', timeout: 5000 });
      const path = await img.evaluate(async (image) => {
        await image.decode();
        const rect = image.getBoundingClientRect();
        if (
          rect.top >= innerHeight ||
          rect.bottom <= 0 ||
          rect.left >= innerWidth ||
          rect.right <= 0
        )
          throw Error('Leading preview is outside the viewport');
        return new URL(image.currentSrc).pathname;
      });
      assert.equal(path, thumbnails.get(slug), 'Unexpected thumbnail: ' + query);
      previews.push(slug);
    }
    return previews;
  };
  const pickerPreviews = await checkPreviews(editor, pickerGrid, editorSearch);
  await page.goto(server.origin + '/templates/');
  const cataloguePreviews = await checkPreviews(page, catalogueGrid, samples);
  const result = {
    manifest: createHash('sha256').update(bytes).digest('hex'),
    browser: browser.version(),
    mode,
    cpu,
    entries,
    originals,
    sizes,
    initial,
    picker,
    trials,
    queries,
    checked: { rankedActions: trials, pickerPreviews, cataloguePreviews },
    samples,
    editorSearch,
    guided,
    p95Ms: summary,
    slowSearches,
    slowPickerSearches,
    dispatchP95Ms,
  };
  await mkdir('reports/v3-performance', { recursive: true });
  await writeFile(
    'reports/v3-performance/' + result.manifest + '-' + Date.now() + '.json',
    JSON.stringify(result, null, 2),
  );
  console.log({
    mode,
    entries,
    sizes,
    initial,
    picker,
    p95Ms: summary,
    slowSearches,
    slowPickerSearches,
    dispatchP95Ms,
    coldFinderMs: samples.coldFinder,
    guided,
  });
  if (Math.max(...Object.values(summary)) > 100) process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
