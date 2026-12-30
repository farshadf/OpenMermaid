import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  fieldRows,
  labRow,
  measurements,
  registryData,
  releasesFrom,
  scanRow,
} from './ops-evidence.mjs';

const at = '2026-12-29T00:00:00.000Z';

test('lab metrics omit report internals and reject unexpected hosts, routes and fragments', () => {
  const url = 'https://app.openmermaid.org/editor/';
  const sample = {
    fetchTime: at,
    requestedUrl: url,
    finalUrl: url,
    categories: {
      performance: { score: 0.95 },
      accessibility: { score: 1 },
      seo: { score: 0.92 },
      'best-practices': { score: 1 },
    },
    audits: {
      'cumulative-layout-shift': { numericValue: 0 },
      'largest-contentful-paint': { numericValue: 1234 },
    },
    rawLogs: 'sensitive',
  };
  assert.deepEqual(labRow(sample, 'live'), {
    at,
    route: '/editor/',
    source: 'live',
    device: 'unknown',
    performance: 95,
    accessibility: 100,
    seo: 92,
    bestPractices: 100,
    lcpMs: 1234,
    cls: 0,
    tbtMs: null,
  });
  for (const finalUrl of [
    url + '#v1:snapshot',
    url + '?code=private',
    url + 'secret/',
    'https://openmermaid.org/editor/',
    'https://x.test/editor/',
  ]) {
    assert.equal(labRow({ ...sample, requestedUrl: finalUrl, finalUrl }, 'live'), null);
  }
  assert.equal(labRow(sample, 'local'), null);
  assert.equal(labRow({ ...sample, runtimeError: {} }, 'live'), null);
  assert.equal(labRow({ ...sample, requestedUrl: url + '#private' }, 'live'), null);
});

test('Lighthouse history reads current and archived runs without mixing devices or raw reports', async (t) => {
  const reports = await mkdtemp(join(tmpdir(), 'om-labs-'));
  t.after(() => rm(reports, { recursive: true, force: true }));
  for (const [folder, route, formFactor] of [
    ['lighthouse-desktop', '/templates/release-gantt-recipe/', 'desktop'],
    ['lighthouse-static', '/templates/release-gantt-recipe/', 'mobile'],
    ['v2-rc1/lighthouse-static', '/templates/release-gantt-recipe/', 'mobile'],
    ['lighthouse-editor', '/editor/', 'unexpected'],
    ['lighthouse-desktop', '/guides/release-dependencies/', 'desktop'],
    ['lighthouse-desktop', '/editor/#private', 'desktop'],
  ]) {
    const url = 'http://localhost:4321' + route;
    const sample = {
      requestedUrl: url,
      finalUrl: url,
      fetchTime: at,
      configSettings: { formFactor },
      categories: Object.fromEntries(
        ['performance', 'accessibility', 'best-practices', 'seo'].map((name) => [
          name,
          { score: 1 },
        ]),
      ),
      raw: 'private',
    };
    await mkdir(join(reports, folder), { recursive: true });
    await writeFile(
      join(reports, folder, encodeURIComponent(route) + '.json'),
      JSON.stringify(sample),
    );
  }
  const { lighthouse } = await measurements(reports);
  assert.deepEqual(lighthouse.map((x) => x.route + x.device).sort(), [
    '/editor/unknown',
    '/guides/release-dependencies/desktop',
    '/templates/release-gantt-recipe/desktop',
    '/templates/release-gantt-recipe/mobile',
  ]);
  assert.doesNotMatch(JSON.stringify(lighthouse), /private|unexpected/u);
});

test('field rows preserve missing p75 and differentiate origins from page URLs', () => {
  const row = {
    status: 'partial',
    origin: 'https://app.openmermaid.org',
    formFactor: 'PHONE',
    latestPeriod: { lastDate: { year: 2026, month: 12, day: 29 } },
    metrics: [{ name: 'INP', value: 101 }],
  };
  assert.deepEqual(
    fieldRows({
      status: 'queried',
      results: [row, { ...row, status: 'unavailable' }, { ...row, origin: 'https://x.test' }],
    }),
    [{ at, route: 'app.openmermaid.org', device: 'PHONE', inpMs: 101, lcpMs: null, cls: null }],
  );
  assert.deepEqual(fieldRows({ status: 'not-configured', results: [row] }), []);
});

test('no implicit registry network, only normalized project updates and production risk counts', async () => {
  const dependencies = new Set(['typescript']);
  let calls = 0;
  const audit = { critical: 0, high: 1, moderate: 3, low: 0 };
  const run = async (cmd, args) => {
    calls++;
    assert.equal(cmd, 'pnpm');
    const stdout = JSON.stringify(
      args[0] === 'audit'
        ? { metadata: { vulnerabilities: audit }, advisories: { password: 'secret' } }
        : { typescript: { current: '1.0.0', latest: '2.0.0', homepage: 'secret' } },
    );
    throw Object.assign(Error('findings'), { code: 1, stdout });
  };
  assert.deepEqual(await registryData(false, dependencies, run), {
    at: null,
    audit: null,
    updates: null,
  });
  assert.equal(calls, 0);
  const actual = await registryData(true, dependencies, run);
  assert.equal(calls, 2);
  assert.deepEqual(actual.audit, audit);
  assert.deepEqual(actual.updates, [{ name: 'typescript', current: '1.0.0', latest: '2.0.0' }]);
  assert.ok(!JSON.stringify(actual).includes('secret'));
  const bad = await registryData(true, dependencies, async () => ({
    stdout: '{"error":"secret"}',
  }));
  assert.equal(bad.updates, null);
  assert.equal(bad.audit, null);
});

test('image scan does not confuse missing or invalid data with zero risk', () => {
  const descriptor = {
    name: 'grype',
    timestamp: at,
    db: { status: { valid: true } },
    configuration: { password: 'secret' },
  };
  assert.deepEqual(
    scanRow({ descriptor, matches: [{ vulnerability: { severity: 'Critical' } }] }, 'static'),
    { name: 'static', at, critical: 1, high: 0, medium: 0, low: 0, other: 0 },
  );
  assert.equal(scanRow({ descriptor }, 'static'), null);
  assert.equal(scanRow({ descriptor: { ...descriptor, db: {} }, matches: [] }, 'static'), null);
});

test('deployment records require a matching intact package and an explicit success receipt', async (t) => {
  const reports = await mkdtemp(join(tmpdir(), 'ops-evidence-'));
  t.after(() => rm(reports, { recursive: true, force: true }));
  const digest = (s) => createHash('sha256').update(s).digest('hex');
  const manifest = digest('manifest');
  const files = [
    { host: 'openmermaid.org', path: 'index.html', sha256: digest('sample') },
    { host: 'app.openmermaid.org', path: 'editor/index.html', sha256: digest('sample') },
  ];
  const inventory = JSON.stringify({
    manifestSha256: manifest,
    profile: {
      PUBLIC_SITE_URL: 'https://openmermaid.org',
      PUBLIC_EDITOR_ORIGIN: 'https://app.openmermaid.org',
    },
    files,
  });
  const packageId = digest(inventory);
  const folder = join(reports, 'hostinger', packageId);
  await mkdir(join(folder, 'app.openmermaid.org/editor'), { recursive: true });
  await mkdir(join(folder, 'openmermaid.org'));
  await writeFile(join(folder, 'package.json'), inventory);
  for (const f of files) await writeFile(join(folder, f.host, f.path), 'sample');
  assert.deepEqual(
    (await releasesFrom(reports, [])).map((x) => x.kind),
    ['local'],
  );
  const receipt = {
    status: 'succeeded',
    manifest,
    packageId,
    at,
    version: '2.0.0-rc.1',
    commit: 'a'.repeat(40),
    secret: 'private',
  };
  await writeFile(
    join(reports, 'ops-deployments.json'),
    JSON.stringify([
      receipt,
      { ...receipt, status: 'pending' },
      { ...receipt, manifest: digest('different') },
    ]),
  );
  const history = await releasesFrom(reports, []);
  assert.deepEqual(
    history.map((x) => x.kind),
    ['deployed', 'local'],
  );
  assert.ok(!JSON.stringify(history).includes('private'));
  await writeFile(join(folder, 'openmermaid.org/index.html'), 'changed');
  const alerts = [];
  assert.deepEqual(await releasesFrom(reports, alerts), []);
  assert.ok(alerts.includes('A local release failed inventory verification.'));
});
