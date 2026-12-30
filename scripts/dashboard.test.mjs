import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import {
  artifactEnvironment,
  dashboard,
  packageEnvironment,
  probe,
  releaseJob,
  snapshot,
} from './dashboard.mjs';

test('private and static fallback packages pin separate origins and strip provider settings', () => {
  for (const action of ['staging', 'fallback']) {
    const testBuild = action === 'staging';
    assert.deepEqual(
      packageEnvironment(action, {
        PUBLIC_INDEX_SITE: String(testBuild),
        PUBLIC_AD_PROVIDER: 'unexpected',
        PUBLIC_ADSENSE_CLIENT: 'unexpected',
        PUBLIC_ADSENSE_VERIFICATION: 'ca-pub-1234567890123456',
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

test('production preserves verification and opt-in counts but never serving settings', () => {
  for (const value of [undefined, '', 'invalid', 'ca-pub-1234']) {
    assert.throws(
      () => packageEnvironment('build', { PUBLIC_ADSENSE_VERIFICATION: value }),
      /PUBLIC_ADSENSE_VERIFICATION/u,
    );
  }
  const ownership = 'ca-pub-1234567890123456';
  assert.deepEqual(
    packageEnvironment('build', {
      PUBLIC_ADSENSE_VERIFICATION: ownership,
      PUBLIC_TELEMETRY_MODE: 'off',
      PUBLIC_AD_MODE: 'agency',
      PUBLIC_AD_PROVIDER: 'unexpected',
      PUBLIC_ADSENSE_SLOT: 'unexpected',
      PUBLIC_ADSENSE_CLIENT: 'unexpected',
      PUBLIC_SITE_URL: 'https://example.invalid',
    }),
    {
      PUBLIC_SITE_URL: 'https://openmermaid.org',
      PUBLIC_EDITOR_ORIGIN: 'https://app.openmermaid.org',
      PUBLIC_AD_MODE: 'off',
      PUBLIC_INDEX_SITE: 'true',
      PUBLIC_TELEMETRY_MODE: 'aggregate',
      PUBLIC_ADSENSE_VERIFICATION: ownership,
    },
  );
});

test('local verification uses the artifact reporting mode, not an inherited override', () => {
  for (const telemetryMode of ['off', 'aggregate']) {
    const env = artifactEnvironment(
      { adMode: 'off', telemetryMode },
      { PUBLIC_TELEMETRY_MODE: 'invalid' },
    );
    assert.equal(env.PUBLIC_TELEMETRY_MODE, telemetryMode);
    assert.equal(env.PUBLIC_AD_MODE, 'off');
  }
  for (const profile of [
    null,
    { adMode: 'agency', telemetryMode: 'off' },
    { adMode: 'off', telemetryMode: 'unknown' },
  ]) {
    assert.throws(() => artifactEnvironment(profile));
  }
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
  assert.equal(await post('stage-update'), 400);
  assert.equal(await post('x'.repeat(257)), 413);
});

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
async function makePackage(t, mutate, legacy = false, images = []) {
  const reports = await mkdtemp(join(tmpdir(), 'om-handoff-'));
  t.after(() => rm(reports, { recursive: true, force: true }));
  const paths = [
    'openmermaid.org/index.html',
    'openmermaid.org/.htaccess',
    'app.openmermaid.org/.htaccess',
    'app.openmermaid.org/editor/index.html',
    'app.openmermaid.org/renderer/index.html',
    'app.openmermaid.org/renderer/.htaccess',
    'openmermaid.org/robots.txt',
    ...images,
  ];
  if (!legacy) paths.push('app.openmermaid.org/robots.txt');
  function content(path) {
    if (path.endsWith('.webp')) return 'diagram';
    if (!path.endsWith('/robots.txt')) return path;
    const policy = 'User-agent: *\nAllow: /\nDisallow: /renderer/\n';
    return path.startsWith('app.')
      ? policy
      : policy + 'Sitemap: https://openmermaid.org/sitemap-index.xml\n';
  }
  const inventory = {
    profile: packageEnvironment('fallback', {}),
    manifestSha256: digest('source'),
    files: paths.map((path) => ({
      host: path.split('/')[0],
      path: path.slice(path.indexOf('/') + 1),
      sha256: digest(content(path)),
    })),
  };
  mutate?.(inventory);
  const raw = JSON.stringify(inventory);
  const packageId = 'hostinger/' + digest(raw);
  const base = join(reports, packageId);
  for (const path of paths) {
    await mkdir(dirname(join(base, path)), { recursive: true });
    await writeFile(join(base, path), content(path));
  }
  await writeFile(join(base, 'package.json'), raw);
  return { reports, packageId, base };
}

test('aggregate handoffs require both PHP handlers and identify their profile', async (t) => {
  const configure = (data) => {
    data.profile.PUBLIC_TELEMETRY_MODE = 'aggregate';
  };
  const handlers = ['openmermaid.org/usage.php', 'app.openmermaid.org/usage.php'];
  const good = await makePackage(t, configure, false, handlers);
  const receipt = await releaseJob('stage-update', good.packageId, good.reports);
  assert.equal(receipt.profile.PUBLIC_TELEMETRY_MODE, 'aggregate');
  assert.equal(receipt.profile.PUBLIC_AD_MODE, 'off');
  for (const path of handlers) {
    const bad = await makePackage(t, configure, false, [path]);
    await assert.rejects(
      releaseJob('stage-update', bad.packageId, bad.reports),
      /Incomplete release pair/u,
    );
  }
});

test('authenticated local jobs stage independent verified pairs, retaining earlier handoffs', async (t) => {
  const { reports, packageId } = await makePackage(t);
  const { server } = dashboard(reports);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const status = async () => (await fetch(origin + '/api/status')).json();
  const { token, packages } = await status();
  assert.deepEqual(packages, [packageId]);
  for (const id of ['verify-package', 'stage-update', 'stage-rollback', 'stage-update']) {
    const response = await fetch(origin + '/api/run', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-operator-token': token, origin },
      body: JSON.stringify({ id, packageId }),
    });
    assert.equal(response.status, 202);
    let state = await status();
    for (let i = 0; state.running && i < 50; i++) {
      await wait(10);
      state = await status();
    }
    const check = state.checks.find((item) => item.id === id);
    assert.equal(check.status, 'passed');
    const result = JSON.parse(check.detail);
    assert.equal(result.packageId, packageId);
    assert.equal(result.files, 8);
    if (id === 'verify-package') {
      assert.equal(result.directory, undefined);
      continue;
    }
    const handoff = join(reports, 'handoffs', basename(result.directory));
    const receipt = JSON.parse(await readFile(join(handoff, 'receipt.json'), 'utf8'));
    assert.equal(receipt.action, id);
    assert.equal(receipt.packageId, packageId);
    assert.equal(
      await readFile(join(handoff, 'package', 'app.openmermaid.org', '.htaccess'), 'utf8'),
      'app.openmermaid.org/.htaccess',
    );
  }
  assert.equal((await readdir(join(reports, 'handoffs'))).length, 3);
});

test('only accepts digest-named thumbnails shared by both package roots', async (t) => {
  const name = '_assets/thumb-' + digest('diagram').slice(0, 24) + '.webp';
  const pair = ['openmermaid.org/' + name, 'app.openmermaid.org/' + name];
  const valid = await makePackage(t, undefined, false, pair);
  const receipt = await releaseJob('verify-package', valid.packageId, valid.reports);
  assert.equal(receipt.files, 10);
  for (const paths of [
    pair.slice(0, 1),
    pair.map((path) => path.replace('_assets/', 'images/')),
    pair.map((path) => path.replace(name, '_assets/thumb-' + '0'.repeat(24) + '.webp')),
    pair.map((path) => path.replace(name, '_assets/other.webp')),
  ]) {
    const bad = await makePackage(t, undefined, false, paths);
    await assert.rejects(
      releaseJob('stage-update', bad.packageId, bad.reports),
      /Invalid package record|Mismatched thumbnail pair/u,
    );
  }
  await writeFile(join(valid.base, pair[0]), 'changed');
  await assert.rejects(
    releaseJob('stage-rollback', valid.packageId, valid.reports),
    /File digest mismatch/u,
  );
});

test('never stage mismatched, unsafe or altered package files', async (t) => {
  const legacy = await makePackage(t, undefined, true);
  await assert.rejects(
    releaseJob('stage-update', legacy.packageId, legacy.reports),
    /robots policy/u,
  );
  for (const mutation of [
    (data) => {
      data.profile.PUBLIC_AD_MODE = 'agency';
    },
    (data) => {
      data.files[0].path = '../index.html';
    },
    (data) => {
      data.files[0].host = 'ops.openmermaid.org';
    },
    (data) => data.files.push(data.files[0]),
    (data) => data.files.pop(),
  ]) {
    const { reports, packageId } = await makePackage(t, mutation);
    await assert.rejects(releaseJob('stage-update', packageId, reports));
    assert.deepEqual(await readdir(reports), ['hostinger']);
  }
  const { reports, packageId, base } = await makePackage(t);
  await assert.rejects(releaseJob('stage-update', '../' + packageId, reports));
  await assert.rejects(releaseJob('deploy', packageId, reports));
  await writeFile(join(base, 'extra.php'), 'extra');
  await assert.rejects(releaseJob('stage-update', packageId, reports), /Unexpected package entry/u);
  await rm(join(base, 'extra.php'));
  const path = join(base, 'openmermaid.org', 'index.html');
  await writeFile(path, 'changed');
  await assert.rejects(releaseJob('stage-rollback', packageId, reports), /File digest mismatch/u);
  await rm(path);
  await assert.rejects(releaseJob('stage-rollback', packageId, reports), /Missing package file/u);
  await symlink(join(base, 'package.json'), path);
  await assert.rejects(
    releaseJob('stage-rollback', packageId, reports),
    /Unexpected package entry/u,
  );
  await writeFile(join(base, 'package.json'), '{}');
  await assert.rejects(
    releaseJob('stage-update', packageId, reports),
    /Inventory digest mismatch/u,
  );
  assert.deepEqual(await readdir(reports), ['hostinger']);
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
