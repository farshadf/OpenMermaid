import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { simulatedProviderOrigin } from '../src/lib/advertising/contracts.ts';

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
const limits = { shifts: 0.1, delta: 0.01, lcp: 2500 };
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
          await page.addInitScript(() => {
            window.lab = { lcp: 0, shifts: 0 };
            for (const type of ['largest-contentful-paint', 'layout-shift']) {
              if (!PerformanceObserver.supportedEntryTypes.includes(type)) throw Error(type);
              new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                  if (type === 'layout-shift') window.lab.shifts += entry.value;
                  else window.lab.lcp = entry.startTime;
                }
              }).observe({ type, buffered: true });
            }
          });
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
const rows = [];
for (const { path, width } of samples.filter((s) => !s.agency && !s.run)) {
  const subset = (agency) =>
    samples.filter((s) => s.path === path && s.width === width && s.agency === agency);
  const summarize = (group) => ({
    lcp: group.map((s) => s.lcp).sort((a, b) => a - b)[1],
    shifts: Math.max(...group.map((s) => s.shifts)),
  });
  const off = summarize(subset(false)),
    simulated = summarize(subset(true));
  rows.push({ path, width, off, simulated });
}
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
for (const { off, simulated } of rows) {
  assert(
    Math.max(off.shifts, simulated.shifts) <= limits.shifts &&
      simulated.shifts - off.shifts <= limits.delta,
    'Shift budget exceeded',
  );
  assert(Math.max(off.lcp, simulated.lcp) <= limits.lcp, 'LCP budget exceeded');
}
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
