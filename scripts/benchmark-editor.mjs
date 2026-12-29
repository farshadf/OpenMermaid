import { chromium } from '@playwright/test';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import { loadavg, availableParallelism } from 'node:os';
import { diagramTemplates } from '../src/data/templates.ts';
import { guides } from '../src/data/guides.ts';
import { startServer } from './benchmark-server.mjs';

const smoke = process.argv.includes('--smoke');
const arg = (name) => process.argv.find((a) => a.startsWith('--' + name + '='))?.split('=')[1];
const repetitions = Number(arg('runs') ?? (smoke ? 1 : 5));
const rendererDelay = Number(arg('delay') ?? 0);
const dir = 'reports/v2-performance';
const profiles = [
  { name: 'phone', viewport: { width: 390, height: 844 }, cpu: 1, latencyMs: 0, mbps: 0 },
  { name: 'desktop', viewport: { width: 1440, height: 900 }, cpu: 1, latencyMs: 0, mbps: 0 },
  { name: 'slow', viewport: { width: 1440, height: 900 }, cpu: 4, latencyMs: 100, mbps: 4 },
];
const defaults = {
  appearance: { theme: 'default', background: 'transparent' },
  createdWithMermaid: '11.16.0',
};
const sourceFor = (id) => diagramTemplates.find((t) => t.slug === id + '-starter').source;
const shared = { version: 1, source: 'flowchart LR\n  Shared --> Verified', ...defaults };
const hash = '#v1:' + deflateSync(JSON.stringify(shared)).toString('base64url');
const nearLimit = 'flowchart LR\n  Imported --> Verified\n%% ' + 'x'.repeat(49800);
const scenarios = [
  ...[
    ['flowchart', 'Ship the change'],
    ['sequence', 'Save diagram'],
    ['gantt', 'Draft content'],
  ].map(([id, label]) => ({ id, label, source: sourceFor(id), template: true, edit: true })),
  {
    id: 'guide',
    label: 'Issue reported',
    source: guides.find((g) => g.slug === 'flowcharts').source,
  },
  { id: 'new', source: sourceFor('flowchart'), label: 'Ship the change' },
  { id: 'share', source: shared.source, label: 'Shared' },
  {
    id: 'complex',
    source:
      'flowchart TD\n' +
      Array.from({ length: 70 }, (_, i) => 'N' + Math.floor(i / 2) + ' --> N' + (i + 1)).join('\n'),
    label: 'N70',
  },
  { id: 'recovery', source: 'flowchart LR\nRecovered --> Valid', label: 'Recovered' },
  { id: 'import', source: nearLimit, label: 'Imported' },
  ...[1, 100, 1000].map((count) => ({
    id: 'library' + count,
    count,
    source: 'flowchart TD\nSaved --> Existing',
    label: 'Existing',
  })),
];

async function seed(page, scenario, origin) {
  await page.goto(origin + '/favicon.svg');
  await page.evaluate(
    ({ count, source, defaults, nearLimit }) =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('openmermaid', 1);
        request.onupgradeneeded = () =>
          request.result
            .createObjectStore('documents', { keyPath: 'id' })
            .createIndex('by-updated-at', 'updatedAt');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('documents', 'readwrite');
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => reject(tx.error);
          for (let i = 0; i < count; i++) {
            const time = new Date(1750000000000 - i * 1000).toISOString();
            tx.objectStore('documents').put({
              id: crypto.randomUUID(),
              schemaVersion: 1,
              revision: 1,
              title: 'Synthetic ' + i,
              source:
                i === 0 ? source : i % 20 === 1 ? nearLimit : source + '\n%% ' + 'y'.repeat(i * 3),
              createdAt: time,
              updatedAt: time,
              ...defaults,
            });
          }
        };
      }),
    { count: scenario.count, source: scenario.source, defaults, nearLimit },
  );
}

function observe({ expected, id, digest, hideSvg }) {
  if (top !== self) {
    if (hideSvg)
      new MutationObserver(() => {
        document.querySelector('[data-renderer-scene] > svg')?.remove();
      }).observe(document, { childList: true, subtree: true });
    return;
  }
  const obs = (window.bench = {});
  document.addEventListener(
    'input',
    (e) => {
      if (e.target.matches('.source-textarea')) obs.input = performance.now();
    },
    true,
  );
  document.addEventListener(
    'click',
    (e) => {
      if (e.target.closest('#preview-tab,.preview-start-button')) obs.click = performance.now();
    },
    true,
  );
  function frame() {
    const source = document.querySelector('.source-textarea:enabled');
    if (source) {
      obs.shell ??= performance.now();
      if (source.value === expected) obs.source ??= performance.now();
    }
    const img = document.querySelector('img.example-preview');
    if (
      img?.complete &&
      img.naturalWidth &&
      img.getClientRects().length &&
      new URL(img.src).pathname === '/editor-examples/' + digest + '.svg' &&
      !obs.decoding
    ) {
      obs.decoding = true;
      img
        .decode()
        .then(() =>
          requestAnimationFrame(() => {
            if (img.getClientRects().length) obs.image = performance.now();
          }),
        )
        .catch(() => {
          obs.decodeFailed = true;
        });
    }
    if (
      id.startsWith('library') &&
      document.querySelector('.library-item') &&
      Number(
        document.querySelector('.document-list')?.dataset.total ??
          document.querySelectorAll('.library-item').length,
      ) === Number(id.slice(7))
    )
      obs.list ??= performance.now();
    if (!obs.done) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

async function paint(page, label) {
  await page.waitForFunction(
    () => document.querySelector('.render-state[data-state="ready"]')?.getClientRects().length,
  );
  const frame = page.frames().find((f) => f.url().includes('/renderer/'));
  if (!frame) throw Error('missing-frame');
  await frame.waitForFunction((label) => {
    const svg = document.querySelector('[data-renderer-scene] > svg');
    if (!svg || !svg.textContent.includes(label)) return false;
    const r = svg.getBoundingClientRect();
    return (
      r.width > 0 &&
      r.height > 0 &&
      r.left >= -1 &&
      r.top >= -1 &&
      r.right <= innerWidth + 1 &&
      r.bottom <= innerHeight + 1
    );
  }, label);
  return page
    .evaluate(async () => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (
        !document.querySelector('iframe.preview-frame')?.getClientRects().length ||
        !document.querySelector('[aria-label="Fit diagram"]:enabled')
      )
        return 0;
      return performance.now();
    })
    .then((time) => {
      if (!time) throw Error('controls');
      return time;
    });
}

async function show(page, tab) {
  const button = page.locator('#' + tab + '-tab');
  if ((await button.isVisible()) && (await button.getAttribute('aria-selected')) !== 'true')
    await button.evaluate((el) => el.click());
}

async function measure(page, scenario, url, sample) {
  const { id, label, source } = scenario;
  const t = sample.ms;
  sample.stage = 'source';
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.bench.shell);
  const initial = await page.evaluate(() => window.bench);
  t.shell = initial.shell;
  const input = page.locator('.source-textarea');
  if (
    id === 'guide' &&
    !new URL(url).searchParams.has('guide') &&
    (await input.inputValue()) !== source
  ) {
    sample.outcome = 'wrong-example';
    return;
  }
  if (id === 'import') {
    sample.stage = 'import';
    await page.evaluate(() =>
      document.addEventListener(
        'change',
        (event) => {
          if (event.target.matches('input[type=file]')) window.bench.selected = performance.now();
        },
        true,
      ),
    );
    await page
      .locator('input[type=file]')
      .setInputFiles({ name: 'fixture.mmd', mimeType: 'text/plain', buffer: Buffer.from(source) });
    await page.waitForFunction(() => window.bench.source);
    t.import = await page.evaluate(() => window.bench.source - window.bench.selected);
    if (!(t.import >= 0)) throw Error('missing-file-selection');
  } else if (id === 'complex' || id === 'recovery') {
    if (id === 'recovery') {
      sample.stage = 'invalid';
      await input.fill('invalid mermaid');
      await show(page, 'preview');
      await page.waitForSelector('.render-state[data-state="error"]');
      await show(page, 'source');
    }
    await input.fill(source);
  }
  await page.waitForFunction(() => window.bench.source);
  t.source = await page.evaluate(() => window.bench.source);
  if (scenario.count) {
    sample.stage = 'library';
    await page.waitForFunction(() => window.bench.list);
    t.list = await page.evaluate(() => window.bench.list);
    return;
  }
  sample.stage = 'preview';
  await show(page, 'preview');
  const trigger = page.locator('.preview-start-button');
  if (await trigger.isVisible()) await trigger.evaluate((el) => el.click());
  const live = await paint(page, label);
  const obs = await page.evaluate(() => window.bench);
  t.live = live;
  if (obs.image) t.image = obs.image;
  t.visible = Math.min(obs.image ?? Infinity, live);
  if (obs.click) {
    t.manualAt = obs.click;
    t.explicit = live - obs.click;
  }
  if (id === 'recovery') t.recovery = live - obs.input;
  if (scenario.edit) {
    for (const edits of [['Edited'], ['First', 'Second', 'Latest']]) {
      sample.stage = 'edit';
      await show(page, 'source');
      await input.evaluate(
        (el, { source, label, edits }) => {
          for (const edit of edits) {
            el.value = source.replace(label, edit);
            el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
          }
        },
        { source, label, edits },
      );
      await show(page, 'preview');
      const updated = await paint(page, edits.at(-1));
      t[edits.length === 1 ? 'edit' : 'burst'] =
        updated - (await page.evaluate(() => window.bench.input));
    }
  }
  if (id === 'import') {
    sample.stage = 'export';
    await page
      .getByRole('button', { name: /Export/ })
      .first()
      .click();
    const download = page.waitForEvent('download');
    const start = performance.now();
    await page.getByRole('button', { name: /Sanitized SVG/ }).click();
    const svg = await readFile(await (await download).path(), 'utf8');
    if (!/<svg\b/u.test(svg) || !svg.includes(label)) throw Error('wrong-export');
    t.export = performance.now() - start;
  }
}

async function runPair(browser, profile, scenario, server, run, report) {
  const context = await browser.newContext({ viewport: profile.viewport });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(process.argv.includes('--hide-svg') ? 3000 : 30000);
    if (profile.cpu !== 1)
      await (
        await context.newCDPSession(page)
      ).send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
    if (scenario.count) await seed(page, scenario, server.origin);
    let url = server.origin + '/editor/';
    const slug = scenario.template ? scenario.id + '-starter' : 'flowcharts';
    if (scenario.id === 'share') url += hash;
    let digest;
    if (scenario.template || scenario.id === 'guide') {
      const prefix = (scenario.template ? '/templates/' : '/guides/') + slug;
      const path = prefix + '/';
      // V2 used source hashes. Count either name only for the exact published SVG.
      const svg = hashes.get('examples' + prefix + '.svg');
      if (!svg) throw Error('missing-example');
      digest = [svg, createHash('sha256').update(scenario.source).digest('hex')].find(
        (key) => hashes.get('editor-examples/' + key + '.svg') === svg,
      );
      const html = await readFile('dist' + path + 'index.html', 'utf8');
      const links = [...html.matchAll(/href="([^"]*\/editor\/[^"]*)"/gu)].map((m) => m[1]);
      const href = links.find((link) => link.includes('?')) ?? links[0];
      if (!href) throw Error('missing-editor-link');
      url += new URL(href, server.origin).search;
    }
    for (const cache of ['cold', 'warm']) {
      // Successful share import consumes the hash. Navigating back to the
      // same path with a hash can otherwise reuse the old document and clock.
      if (cache === 'warm' && scenario.id === 'share') await page.goto('about:blank');
      // Keep a restored V1 document from satisfying the next import probe.
      const marker =
        cache === 'warm' && ['import', 'complex', 'recovery'].includes(scenario.id)
          ? '\n%% warm'
          : '';
      const init = await page.addInitScript(observe, {
        expected: scenario.source + marker,
        id: scenario.id,
        digest,
        hideSvg: process.argv.includes('--hide-svg'),
      });
      const sample = {
        profile: profile.name,
        id: scenario.id,
        run,
        cache,
        load1: loadavg()[0],
        ms: {},
        errors: [],
        outcome: 'ok',
      };
      const onError = (error) => sample.errors.push(error.name);
      page.on('pageerror', onError);
      server.requests.length = 0;
      try {
        await measure(page, { ...scenario, source: scenario.source + marker }, url, sample);
        delete sample.stage;
      } catch (error) {
        sample.outcome = error.name === 'TimeoutError' ? 'timeout' : 'failed';
        sample.errors.push(error.name);
        if (process.env.BENCH_DEBUG)
          console.log(
            sample.stage,
            error.message.split('\n')[0],
            await page
              .evaluate(() => [
                window.bench,
                document.querySelector('.render-state')?.dataset.state,
              ])
              .catch(() => null),
          );
      }
      page.off('pageerror', onError);
      await init.dispose();
      sample.requests = server.requests.slice();
      if (!sample.requests.some(({ asset }) => asset === '/editor/')) {
        sample.outcome = 'failed';
        sample.errors.push('missing-document-navigation');
      }
      sample.resources = await Promise.all(
        page.frames().map((f) =>
          f
            .evaluate(() => {
              if (window.bench) window.bench.done = true;
              return {
                frame: self === top ? 'page' : 'renderer',
                resources: performance.getEntriesByType('resource').map((r) => ({
                  asset: r.name.startsWith('http:') ? new URL(r.name).pathname : 'inline',
                  transferBytes: r.transferSize,
                  decodedBytes: r.decodedBodySize,
                  durationMs: r.duration,
                  delivery: r.deliveryType,
                })),
              };
            })
            .catch(() => ({ frame: 'detached' })),
        ),
      );
      for (const key in sample.ms) sample.ms[key] = Math.round(sample.ms[key]);
      report.samples.push(sample);
      console.log(
        profile.name,
        scenario.id,
        run,
        cache,
        sample.outcome,
        sample.stage ?? '',
        JSON.stringify(sample.ms),
      );
    }
  } finally {
    await context.close();
  }
}

function summaries(samples) {
  const rows = [];
  for (const group of Object.values(
    Object.groupBy(samples, (s) => [s.profile, s.id, s.cache].join('/')),
  )) {
    const { profile, id, cache } = group[0];
    const row = {
      profile,
      id,
      cache,
      failures: group.filter((s) => s.outcome !== 'ok' || s.errors.length).length,
    };
    for (const key of new Set(group.flatMap((s) => Object.keys(s.ms)))) {
      const values = group
        .map((s) => s.ms[key])
        .filter(Number.isFinite)
        .sort((a, b) => a - b);
      const mid = Math.floor(values.length / 2);
      row[key] = {
        n: values.length,
        median: (values[mid] + values[Math.ceil(values.length / 2) - 1]) / 2,
        worst: values.at(-1),
      };
    }
    rows.push(row);
  }
  return rows;
}

execFileSync(process.execPath, ['scripts/dist-manifest.mjs', 'verify'], { stdio: 'inherit' });
const raw = await readFile('dist/openmermaid-artifact-manifest.json');
const manifest = JSON.parse(raw);
const hashes = new Map(manifest.files.map(({ path, sha256 }) => [path, sha256]));
await mkdir(dir, { recursive: true });
const browser = await chromium.launch();
const report = {
  availableCpus: availableParallelism(),
  startedAt: new Date().toISOString(),
  hideSvg: process.argv.includes('--hide-svg'),
  gzip: true,
  fixtures: Object.fromEntries(
    scenarios.map(({ id, source }) => [id, createHash('sha256').update(source).digest('hex')]),
  ),
  commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  manifestSha256: createHash('sha256').update(raw).digest('hex'),
  browser: browser.version(),
  profiles,
  rendererDelay,
  repetitions,
  samples: [],
};
const filename = dir + '/' + new Date().toISOString().replaceAll(':', '-') + '.json';
console.log(filename);
try {
  for (const profile of profiles) {
    if (arg('profile') ? arg('profile') !== profile.name : smoke && profile.name !== 'desktop')
      continue;
    const server = await startServer(manifest, profile, rendererDelay);
    try {
      for (const scenario of scenarios) {
        if (
          arg('case')
            ? !arg('case').split(',').includes(scenario.id)
            : smoke && !['new', 'gantt'].includes(scenario.id)
        )
          continue;
        for (let run = 1; run <= repetitions; run++) {
          await runPair(browser, profile, scenario, server, run, report);
          report.summary = summaries(report.samples);
          await writeFile(filename, JSON.stringify(report, null, 2));
        }
      }
    } finally {
      server.close();
    }
  }
  if (
    !report.samples.length ||
    report.samples.some(
      (s) =>
        s.errors.length ||
        (s.outcome !== 'ok' &&
          !(s.outcome === 'wrong-example' && process.argv.includes('--legacy'))),
    )
  )
    process.exitCode = 1;
} finally {
  await browser.close();
}
