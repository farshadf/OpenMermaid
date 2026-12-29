import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chromium, expect } from '@playwright/test';
import { TelemetryCollector, loadCollectorConfig } from '../services/telemetry/src/server.ts';

const [off, agency, offDigest, agencyDigest] = process.argv.slice(2);
for (const id of [off, agency]) assert.match(id, /^sha256:[0-9a-f]{64}$/u);
assert.notEqual(off, agency);
for (const digest of [offDigest, agencyDigest]) assert.match(digest, /^[0-9a-f]{64}$/u);
assert.notEqual(offDigest, agencyDigest);
const site = 'https://openmermaid.test';
const editor = 'https://app.openmermaid.test';
const aggregate = process.env.PUBLIC_TELEMETRY_MODE === 'aggregate';
const collector = aggregate
  ? new TelemetryCollector(
      loadCollectorConfig({
        OPEN_MERMAID_TELEMETRY_ORIGIN: editor,
        OPEN_MERMAID_TELEMETRY_DATABASE_PATH: ':memory:',
      }),
    )
  : undefined;
const uses = editor + '/api/telemetry/v1/template-uses';
const counts = site + '/api/telemetry/v1/template-counts';
const expectedTelemetry = [];
const source = 'flowchart LR\n  Keep --> RollbackCanary';
const violations = [];
let count = 0;
let container;
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8' }).trim();
const browser = await chromium.launch({
  args: [
    '--no-proxy-server',
    '--host-resolver-rules=MAP openmermaid.test 127.0.0.1:18380, MAP app.openmermaid.test 127.0.0.1:18380, MAP * ~NOTFOUND',
  ],
});
const stop = () => {
  if (container) {
    docker('rm', '-f', container);
    container = undefined;
  }
};
try {
  if (collector) await collector.listen(18382, '127.0.0.1');
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  const intercept = async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (
      JSON.stringify([req.url(), await req.allHeaders(), req.postData()]).includes('RollbackCanary')
    ) {
      violations.push('private data');
      return route.abort();
    }
    if (url.pathname.startsWith('/api/telemetry/')) {
      const headers = await req.allHeaders();
      if (
        !aggregate ||
        url.href !== expectedTelemetry.shift() ||
        headers.referer ||
        headers.cookie ||
        !(
          (url.href === counts && req.method() === 'GET') ||
          (url.href === uses && req.method() === 'POST' && headers.origin === editor)
        )
      ) {
        violations.push('unexpected telemetry request');
        return route.abort();
      }
    }
    if ([site, editor].includes(url.origin)) return route.continue();
    if (
      url.href === 'https://provider.openmermaid.test/consent.js' &&
      req
        .frame()
        .url()
        .startsWith(site + '/')
    ) {
      count++;
      return route.fulfill({
        headers: { 'access-control-allow-origin': site },
        contentType: 'application/javascript',
        body: 'window.simulatedConsent=notify=>notify("denied")',
      });
    }
    violations.push('unexpected destination');
    return route.abort();
  };
  await context.route('**/*', intercept);
  const page = await context.newPage();
  const input = page.getByLabel('Mermaid diagram source');
  let snapshot;
  for (const [index, id] of [off, agency, off].entries()) {
    stop();
    container = docker(
      'run',
      '--detach',
      '--pull=never',
      '--read-only',
      '--cap-drop=ALL',
      '--security-opt=no-new-privileges',
      '--tmpfs',
      '/tmp:rw,noexec,nosuid,nodev,size=16m,mode=1777',
      '-p',
      '127.0.0.1:18381:8080',
      id,
    );
    const active = id === agency;
    const manifest = execFileSync('docker', [
      'exec',
      container,
      'cat',
      '/usr/share/nginx/html/openmermaid-artifact-manifest.json',
    ]);
    const digest = createHash('sha256').update(manifest).digest('hex');
    const profile = JSON.parse(manifest.toString('utf8')).buildProfile;
    assert.equal(profile.adMode, active ? 'agency' : 'off');
    assert.equal(profile.telemetryMode, aggregate ? 'aggregate' : 'off');
    const expected = active ? agencyDigest : offDigest;
    assert.equal(digest, expected, 'Image contains a stale or unverified artifact');
    // A container switch can leave one Caddy handler recovering even when
    // the other already serves 200. Never retry the application checks.
    await expect
      .poll(
        async () => {
          const statuses = [];
          for (const origin of [site, editor]) {
            const response = await page
              .goto(origin + '/healthz', { timeout: 5000 })
              .catch(() => null);
            statuses.push(response?.status());
          }
          return statuses;
        },
        { timeout: 45000 },
      )
      .toEqual([200, 200]);
    for (const path of ['/', '/guides/flowcharts/', '/templates/gantt-starter/', '/privacy/']) {
      const inventory = active && (path.startsWith('/guides/') || path.startsWith('/templates/'));
      const response = await page.goto(site + path);
      assert.equal(response.status(), 200);
      assert.equal(
        response.headers()['referrer-policy'],
        inventory ? 'strict-origin-when-cross-origin' : 'no-referrer',
      );
      assert.equal(await page.locator('[data-ad-placement]').count(), inventory ? 1 : 0);
      if (inventory)
        await expect(page.locator('[data-agency-ad-slot]')).toHaveAttribute(
          'data-ad-state',
          'denied',
        );
      else
        assert.doesNotMatch(await response.text(), /provider\.openmermaid\.test|data-ad-provider/u);
    }
    for (const path of ['/ads.txt', '/openmermaid-advertising-manifest.json']) {
      assert.equal((await page.goto(site + path)).status(), active ? 200 : 404);
      assert.equal((await page.goto(editor + path)).status(), 404);
    }
    if (aggregate) {
      // Keep the chooser's library separate from the rollback canary.
      const probe = await browser.newContext({ ignoreHTTPSErrors: true });
      await probe.route('**/*', intercept);
      const tab = await probe.newPage();
      const events = [];
      tab.on('request', (request) => {
        if (request.url() === uses) events.push(request.postDataJSON());
      });
      const snapshotResponse = tab.waitForResponse(counts);
      expectedTelemetry.push(counts);
      await tab.goto(site + '/templates/');
      assert.equal((await snapshotResponse).status(), 200);
      await tab.goto(editor + '/editor/?settings=telemetry');
      const preference = tab.getByLabel('Share privacy-minimized template usage');
      await expect(preference).toBeVisible();
      await expect(preference).not.toBeChecked();
      await preference.check();
      await tab.goto(site + '/templates/gantt-starter/');
      if (active) {
        await expect(tab.locator('[data-agency-ad-slot]')).toHaveAttribute(
          'data-ad-state',
          'denied',
        );
      }
      assert.equal(events.length, 0);
      expectedTelemetry.push(uses);
      const response = tab.waitForResponse(uses);
      await tab.locator('a[href*="?template=gantt-starter"]').first().click();
      assert.equal((await response).status(), 204);
      await expect(tab.locator('#document-title')).toHaveValue('Gantt chart');
      await tab.reload({ waitUntil: 'networkidle' });
      assert.equal(events.length, 1);
      const event = events[0].events[0];
      // The collector validates both the UUID and catalog version. Assert the
      // entire request too, so that advertising fields cannot ride along.
      assert.deepEqual(events[0], {
        schemaVersion: 1,
        events: [
          {
            eventId: event.eventId,
            kind: 'template_applied',
            templateId: 'gantt-starter',
            catalogVersion: event.catalogVersion,
          },
        ],
      });
      await expect(tab.getByLabel('Share privacy-minimized template usage')).toBeChecked();
      assert.deepEqual(expectedTelemetry, []);
      assert.deepEqual(await probe.cookies(), []);
      await probe.close();
    }
    const response = await page.goto(editor + '/editor/');
    assert.equal(response.status(), 200);
    assert.equal(response.headers()['referrer-policy'], 'no-referrer');
    if (index === 0) {
      await input.fill(source);
      await expect(page.locator('.save-state')).toHaveAttribute('data-state', 'saved', {
        timeout: 15000,
      });
      await page.getByRole('button', { name: 'Share snapshot' }).click();
      snapshot = await page.getByLabel('Share URL').inputValue();
      assert.ok(snapshot.startsWith(editor + '/editor/#v1:'));
    }
    await expect(input).toHaveValue(source);
    if (index === 2) {
      // Exercise a fresh editor bootstrap, not an in-document hash change.
      await page.goto('about:blank');
      await page.goto(snapshot);
      await expect(input).toHaveValue(source);
      await expect.poll(() => new URL(page.url()).hash.length).toBe(0);
      assert.equal(page.url(), editor + '/editor/');
      await expect(page.locator('.library-item')).toHaveCount(2);
    }
    assert.equal(count, index === 0 ? 0 : aggregate ? 3 : 2);
    assert.deepEqual(violations, []);
    assert.deepEqual(await context.cookies(), []);
    console.log('Verified', active ? 'synthetic agency' : 'off', id, 'manifest', digest);
  }
} finally {
  stop();
  await browser.close();
  await collector?.close();
}
