import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { simulatedProviderOrigin } from '../src/lib/advertising/contracts.ts';
import { limits, observeMetrics, summarizeMetrics } from './ad-metrics.mjs';

const control = process.argv[3] ?? 'dist',
  candidate = process.argv[2],
  out = 'reports/ad-review';
assert(candidate, 'Supply a separately built simulation directory');
const manifest = async (root) => readFile(join(root, 'openmermaid-artifact-manifest.json'));
const original = await manifest(control);
assert.equal(JSON.parse(original).buildProfile.adMode, 'off');
assert.equal(JSON.parse(await manifest(candidate)).buildProfile.adMode, 'agency');
const hash = (value) => createHash('sha256').update(value).digest('hex');
const browser = await chromium.launch();
await mkdir(out, { recursive: true });
const samples = [];
try {
  for (const path of ['/guides/flowcharts/', '/templates/flowchart-starter/']) {
    for (const width of [390, 710, 1440]) {
      for (let run = 0; run < 3; run++) {
        for (const root of run === 1 ? [candidate, control] : [control, candidate]) {
          const agency = root === candidate;
          const origin = agency ? 'https://openmermaid.test' : 'https://openmermaid.org';
          const page = await browser.newPage({
            viewport: { width, height: 820 },
            serviceWorkers: 'block',
          });
          const errors = [],
            requests = [];
          page.on('pageerror', (e) => errors.push(e.message));
          await page.route('**/*', (route) => {
            const url = new URL(route.request().url());
            if (url.origin === origin && /^\/[\w./-]*$/u.test(url.pathname))
              return route.fulfill({
                path: join(root, url.pathname, url.pathname.endsWith('/') ? 'index.html' : ''),
              });
            if (
              agency &&
              url.origin === simulatedProviderOrigin &&
              ['/consent.js', '/unit.js'].includes(url.pathname)
            ) {
              requests.push(url.pathname);
              return route.fulfill({
                contentType: 'application/javascript',
                headers: { 'Access-Control-Allow-Origin': origin },
                body:
                  url.pathname === '/consent.js'
                    ? 'window.simulatedConsent=cb=>cb("accepted")'
                    : 'window.simulatedUnit=(c,s,width,height)=>{const node=document.createElement("div");node.textContent="Preview only · "+width+" × "+height;node.style.cssText="display:grid;place-items:center;color:#173548;background:#e0f4f1;font:600 15px system-ui;width:100%;height:100%";return {width,height,node}}',
              });
            }
            errors.push(url.origin + url.pathname);
            return route.abort();
          });
          await observeMetrics(page);
          await page.goto(origin + path);
          await page.waitForFunction(() => window.lab.lcp > 0, null, { timeout: 6000 });
          if (agency) {
            const slot = page.locator('[data-agency-ad-slot]');
            await slot.evaluate((n) => n.scrollIntoView({ block: 'center', behavior: 'instant' }));
            await page.waitForSelector('[data-ad-state="filled"]', { timeout: 4000 });
            if (run === 0)
              await page.screenshot({ path: join(out, path.split('/')[1] + '-' + width + '.png') });
          }
          await page.waitForTimeout(350);
          assert.deepEqual(errors, []);
          assert.deepEqual(requests, agency ? ['/consent.js', '/unit.js'] : []);
          const sample = await page.evaluate(() => window.lab);
          samples.push({ path, width, agency, run, ...sample });
          await page.close();
        }
      }
    }
  }
} finally {
  await browser.close();
}
const rows = summarizeMetrics(samples);
console.table(
  rows.map(({ path, width, off, simulated }) => ({
    path,
    width,
    baseMs: off.lcp,
    testMs: simulated.lcp,
    baseShift: off.shifts,
    testShift: simulated.shifts,
  })),
);
await writeFile(
  join(out, 'baseline.json'),
  JSON.stringify(
    {
      at: new Date().toISOString(),
      control: hash(original),
      candidate: hash(await manifest(candidate)),
      limits,
      rows,
      samples,
    },
    null,
    2,
  ) + '\n',
);
