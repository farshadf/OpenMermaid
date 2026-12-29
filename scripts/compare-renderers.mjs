import { chromium, firefox, webkit } from '@playwright/test';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { diagramTemplates } from '../src/data/templates.ts';
import { startServer } from './benchmark-server.mjs';
import { prototype } from './experiment-renderer.mjs';

const args = new Set(process.argv.slice(2));
const engine = args.has('webkit') ? 'webkit' : args.has('firefox') ? 'firefox' : 'chromium';
const profile = args.has('slow') ? { latencyMs: 100, mbps: 4 } : { latencyMs: 0, mbps: 0 };
const families = [
  ['flowchart', 'Ship the change'],
  ['sequence', 'Save diagram'],
  ['gantt', 'Draft content'],
];
const getSource = (id) => diagramTemplates.find((item) => item.slug === id + '-starter').source;
execFileSync(process.execPath, ['scripts/dist-manifest.mjs', 'verify'], { stdio: 'inherit' });
const bytes = await readFile('dist/openmermaid-artifact-manifest.json');
const manifest = JSON.parse(bytes);
const manifestSha256 = createHash('sha256').update(bytes).digest('hex');
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const { assets, files } = await prototype();
const results = [];
const tests = args.has('contracts');
const paths = args.has('split') ? ['split'] : args.has('full') ? ['full'] : ['full', 'split'];
const runs = tests || args.has('smoke') || engine !== 'chromium' ? 1 : 5;
const options = [...args].filter((arg) => arg !== engine);
if (options.some((arg) => !['slow', 'full', 'split', 'smoke', 'contracts'].includes(arg)))
  throw Error('Unknown experiment option');
const output = 'reports/renderer-' + [engine, ...options].join('-') + '.json';
await mkdir('reports', { recursive: true });

async function contracts(origin) {
  const tests = ['renderer-security', 'interaction-export'];
  if (engine === 'chromium') tests.push('mermaid-render-contract', 'renderer-cache');
  const child = spawn(
    'pnpm',
    [
      'exec',
      'playwright',
      'test',
      ...tests,
      '--config=playwright.renderer.config.ts',
      '--project=' + engine,
      '--workers=1',
      '--reporter=line',
    ],
    {
      stdio: 'inherit',
      env: { ...process.env, RENDERER_EXPERIMENT_ORIGIN: origin },
    },
  );
  const [code] = await once(child, 'exit');
  assert.equal(code, 0);
}

async function measure(browser, server, variant, [family, label], missing = false) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text());
  });
  const cdp = engine === 'chromium' ? await page.context().newCDPSession(page) : null;
  if (cdp) {
    await cdp.send('Performance.enable');
    if (profile.mbps) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  }
  const cpu = async () =>
    cdp
      ? (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration')
          .value * 1000
      : null;
  const start = await cpu();
  server.requests.length = 0;
  await page.goto(server.origin + '/editor/?template=' + family + '-starter');
  const frame = page.frameLocator('iframe.preview-frame');
  const ready = async (text) => {
    await page.waitForFunction(() => document.querySelector('.render-state[data-state="ready"]'));
    const renderer = page.frames().find((f) => f.url().includes('/renderer/'));
    await renderer.waitForFunction(
      (label) => {
        const svg = document.querySelector('[data-renderer-scene] > svg');
        if (!svg?.textContent.includes(label)) return false;
        const bounds = svg.getBoundingClientRect();
        return (
          bounds.width > 0 &&
          bounds.height > 0 &&
          bounds.left >= -1 &&
          bounds.top >= -1 &&
          bounds.right <= innerWidth + 1 &&
          bounds.bottom <= innerHeight + 1
        );
      },
      text,
      { timeout: 15000 },
    );
    await page.waitForSelector('.render-state[data-state="ready"]');
    assert(await page.getByRole('button', { name: 'Fit diagram' }).isEnabled());
    return page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now()))),
        ),
    );
  };
  try {
    const live = await ready(label);
    const taskMs = cdp ? Math.round((await cpu()) - start) : null;
    const js = () =>
      server.requests.filter((r) => r.frame === 'renderer' && r.asset.endsWith('.js'));
    const cold = js();
    assert(cold.every((r) => r.status === 200));
    assert.equal(cold.filter((r) => r.asset.includes('/runtime.')).length, 1);
    if (variant === 'split') assert(cold.some((r) => r.asset.includes('/chunk.')));
    assert.equal(await frame.locator('body').evaluate(() => self.origin), 'null');
    assert.equal(cold.filter((r) => r.asset.includes('/full.')).length, Number(missing));
    if (!missing) assert.deepEqual(errors, []);
    const sample = {
      variant,
      family,
      live: Math.round(live),
      taskMs,
      requests: cold.length,
      gzip: cold.reduce((n, r) => n + r.encodedBytes, 0),
    };
    if (!missing) {
      const before = server.requests.length;
      await page.goto('about:blank');
      await page.goto(server.origin + '/editor/?template=' + family + '-starter');
      sample.warm = Math.round(await ready(label));
      assert.equal(
        server.requests
          .slice(before)
          .filter((r) => r.frame === 'renderer' && r.asset.endsWith('.js')).length,
        0,
        'Warm renderer must use the browser cache',
      );
    }
    if (family === 'flowchart' && !missing) {
      const source = page.getByLabel('Mermaid diagram source');
      await source.fill('flowchart LR\n  A[');
      await page.waitForSelector('.render-state[data-state="error"]');
      assert.equal(js().length, cold.length);
      for (const [next, nextLabel] of [families[1], families[2], families[0]]) {
        const from = await page.evaluate(() => performance.now());
        await source.fill(getSource(next));
        sample['switch_' + next] = Math.round((await ready(nextLabel)) - from);
      }
      sample.totalBytes = js().reduce((n, r) => n + r.encodedBytes, 0);
      assert.equal(js().length, new Set(js().map((r) => r.asset)).size);
      assert(!js().some((r) => r.asset.includes('/full.')));
      assert.deepEqual(errors, []);
      const complex =
        'flowchart TD\n' +
        Array.from({ length: 70 }, (_, i) => 'N' + Math.floor(i / 2) + ' --> N' + (i + 1)).join(
          '\n',
        );
      const complexStart = await page.evaluate(() => performance.now());
      await source.fill(complex);
      sample.complex = Math.round((await ready('N70')) - complexStart);
      await source.fill('---\ntitle: Example\n---\n%% comment\ngraph TD\n  A[Alias] --> B');
      await ready('Alias');
      assert(!js().some((r) => r.asset.includes('/full.')));
      const fallbackStart = await page.evaluate(() => performance.now());
      await source.fill('not a diagram');
      await page.waitForSelector('.render-state[data-state="error"]');
      sample.unknown = Math.round((await page.evaluate(() => performance.now())) - fallbackStart);
      assert.equal(
        js().filter((r) => r.asset.includes('/full.')).length,
        Number(variant === 'split'),
      );
      await source.fill('sequenceDiagram\n  User->>App: AfterRecovery');
      await ready('AfterRecovery');
      assert.equal(
        js().filter((r) => r.asset.includes('/full.')).length,
        Number(variant === 'split'),
      );
    }
    console.log(sample);
    return sample;
  } catch (e) {
    console.error(
      errors.slice(0, 4),
      await page
        .locator('.render-state')
        .textContent({ timeout: 1000 })
        .catch(() => ''),
      server.requests.filter((r) => r.frame === 'renderer').length,
    );
    throw e;
  } finally {
    await page.close();
  }
}
const servers = new Map();
const browser = await { chromium, firefox, webkit }[engine].launch();
try {
  for (const variant of paths) {
    const server = await startServer(
      manifest,
      profile,
      0,
      variant === 'split' ? assets : undefined,
    );
    servers.set(variant, server);
    if (tests) await contracts(server.origin);
  }
  if (!tests) {
    for (let run = 0; run < runs; run++)
      for (const family of families) {
        for (const variant of run % 2 ? [...paths].reverse() : paths) {
          results.push(await measure(browser, servers.get(variant), variant, family));
          await writeFile(
            output,
            JSON.stringify(
              { commit, manifestSha256, profile, engine, version: browser.version(), results },
              null,
              2,
            ),
          );
        }
      }
    if (paths.includes('split')) {
      const partial = new Map(assets);
      const key = Object.keys(files).find((key) => key.includes('flowDiagram'));
      assert(partial.delete(files[key][0]));
      const server = await startServer(manifest, profile, 0, partial);
      servers.set('missing', server);
      const fallback = await measure(browser, server, 'missing', families[0], true);
      await writeFile(
        output,
        JSON.stringify(
          {
            commit,
            manifestSha256,
            profile,
            engine,
            version: browser.version(),
            results,
            fallback,
          },
          null,
          2,
        ),
      );
    }
  }
} finally {
  for (const server of servers.values()) server.close();
  await browser.close();
}
