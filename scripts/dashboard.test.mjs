import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { dashboard, packageEnvironment, probe, snapshot } from './dashboard.mjs';

test('test and release packages pin separate origin pairs and strip provider settings', () => {
  for (const action of ['staging', 'build']) {
    const testBuild = action === 'staging';
    assert.deepEqual(
      packageEnvironment(action, {
        PUBLIC_INDEX_SITE: String(testBuild),
        PUBLIC_AD_PROVIDER: 'unexpected',
        PUBLIC_ADSENSE_CLIENT: 'unexpected',
        PUBLIC_TELEMETRY_MODE: 'aggregate',
      }),
      {
        PUBLIC_SITE_URL: testBuild ? 'https://test.openmermaid.org' : 'https://openmermaid.org',
        PUBLIC_EDITOR_ORIGIN: testBuild
          ? 'https://app-test.openmermaid.org'
          : 'https://app.openmermaid.org',
        PUBLIC_INDEX_SITE: String(!testBuild),
        PUBLIC_TELEMETRY_MODE: 'off',
        PUBLIC_AD_MODE: 'off',
      },
    );
  }
  assert.throws(() => packageEnvironment('unknown'));
});

test('operator jobs require an exact origin, token and known action', async (t) => {
  const { server } = dashboard();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const status = await fetch(origin + '/api/status');
  const { token } = await status.json();
  assert.ok(token);
  assert.equal(status.headers.get('cache-control'), 'no-store');
  assert.equal(
    (await fetch(origin + '/api/status', { headers: { origin: 'https://openmermaid.org' } }))
      .status,
    403,
  );
  assert.equal((await fetch(origin + '/package.json')).status, 404);
  const post = async (id, headers = {}) =>
    (
      await fetch(origin + '/api/run', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-operator-token': token,
          origin,
          ...headers,
        },
        body: JSON.stringify({ id }),
      })
    ).status;
  assert.equal(await post('health', { origin: 'https://ops.openmermaid.org' }), 403);
  assert.equal(await post('health', { 'x-operator-token': 'invalid' }), 403);
  assert.equal(await post('build --deploy'), 400);
  assert.equal(await post('x'.repeat(257)), 413);
});

test('operator export excludes secrets, commands, paths and mutable state', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'om-dash-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const out = await snapshot(
    { token: 'SECRET', checks: [{ id: 'tests', detail: 'SECRET' }], running: 'SECRET' },
    pathToFileURL(dir + '/'),
  );
  assert.deepEqual((await readdir(out)).sort(), [
    'index.html',
    'panel.css',
    'panel.js',
    'status.json',
  ]);
  const raw = await readFile(join(out, 'status.json'), 'utf8');
  assert.ok(!raw.includes('SECRET'));
  assert.ok(JSON.parse(raw).generatedAt);
});

test('fixed health probes use HEAD, reject redirects and report transport failures', async () => {
  const rows = await probe(async (url, options) => {
    assert.equal(options.method, 'HEAD');
    assert.equal(options.redirect, 'manual');
    if (url.endsWith('/editor/')) throw Error();
    return { status: url.endsWith('/templates/') ? 302 : 200 };
  });
  assert.deepEqual(
    rows.map((x) => x.status),
    [200, 0, 200, 302],
  );
  assert.deepEqual(
    rows.map((x) => x.expected),
    [200, 200, 404, 404],
  );
});
