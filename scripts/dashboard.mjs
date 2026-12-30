import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import {
  copyFile,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { createServer } from 'node:http';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { promisify } from 'node:util';
import { isThumbnail } from './hostinger-assets.mjs';

const root = new URL('../', import.meta.url);
const run = promisify(execFile);
const file = (path) => new URL(path, root);
const read = (path) => readFile(file(path), 'utf8');
const assets = new Map([
  ['/', ['ops/dashboard/index.html', 'text/html']],
  ['/panel.css', ['ops/dashboard/panel.css', 'text/css']],
  ['/panel.js', ['ops/dashboard/panel.js', 'text/javascript']],
  ['/guide', ['docs/OPERATIONS.md', 'text/plain']],
]);
const site = 'https://openmermaid.org';
const app = 'https://app.openmermaid.org';
const releaseJobs = new Set(['verify-package', 'stage-update', 'stage-rollback']);
const packagePattern = /^(hostinger|staging)\/[a-f0-9]{64}$/u;
const reportsPath = fileURLToPath(file('reports/'));
const labels = {
  verify: 'Verify local artifact',
  tests: 'Run unit tests',
  staging: 'Prepare private test package',
  build: 'Production with opt-in counts',
  fallback: 'Static rollback without counts',
  'verify-package': 'Verify selected package',
  'stage-update': 'Stage local update',
  'stage-rollback': 'Stage local rollback',
  health: 'Check live endpoints',
  updates: 'Check dependency updates',
  audit: 'Audit production dependencies',
  snapshot: 'Export private snapshot',
};

export function packageEnvironment(action, source = process.env) {
  if (!['staging', 'build', 'fallback'].includes(action)) throw Error('Unknown package profile');
  const test = action === 'staging';
  const production = action === 'build';
  const env = {
    ...source,
    PUBLIC_SITE_URL: test ? 'https://test.openmermaid.org' : site,
    PUBLIC_EDITOR_ORIGIN: test ? 'https://app-test.openmermaid.org' : app,
    PUBLIC_INDEX_SITE: String(!test),
    PUBLIC_TELEMETRY_MODE: production ? 'aggregate' : 'off',
    PUBLIC_AD_MODE: 'off',
  };
  for (const key of Object.keys(env))
    if (key.startsWith('PUBLIC_ADSENSE_') || key === 'PUBLIC_AD_PROVIDER')
      Reflect.deleteProperty(env, key);
  if (production) {
    const ownership = source.PUBLIC_ADSENSE_VERIFICATION;
    if (!/^ca-pub-\d{16}$/u.test(ownership ?? ''))
      throw Error(
        'Start the dashboard with PUBLIC_ADSENSE_VERIFICATION set to the approved public publisher ID.',
      );
    env.PUBLIC_ADSENSE_VERIFICATION = ownership;
  }
  return env;
}

// Inspect a local artifact independently of the shell used to start the console.
// Only the reporting mode can vary. Keep the release checks in dist-manifest strict.
export function artifactEnvironment(profile, source = process.env) {
  if (profile?.adMode !== 'off' || !['off', 'aggregate'].includes(profile.telemetryMode))
    throw Error('Expected a local artifact with advertising off.');
  return { ...source, PUBLIC_TELEMETRY_MODE: profile.telemetryMode, PUBLIC_AD_MODE: 'off' };
}

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');

async function requireDirectory(path) {
  if (!(await lstat(path)).isDirectory()) throw Error('Expected a local directory');
}

// Integrity is not provenance. Require a separately reviewed inventory digest;
// never infer deployment history or an approved rollback from timestamps.
export async function verifyPackage(path, profile, expectedDigest) {
  await requireDirectory(path);
  const inventory = join(path, 'package.json');
  if (!(await lstat(inventory)).isFile()) throw Error('Invalid inventory file');
  const raw = await readFile(inventory);
  if (digest(raw) !== expectedDigest) throw Error('Inventory digest mismatch');
  const data = JSON.parse(raw);
  const aggregate =
    profile.PUBLIC_INDEX_SITE === 'true' && data.profile?.PUBLIC_TELEMETRY_MODE === 'aggregate';
  if (
    !isDeepStrictEqual(
      data.profile,
      aggregate ? { ...profile, PUBLIC_TELEMETRY_MODE: 'aggregate' } : profile,
    ) ||
    typeof data.manifestSha256 !== 'string' ||
    !/^[a-f0-9]{64}$/u.test(data.manifestSha256) ||
    !Array.isArray(data.files)
  )
    throw Error('Unexpected release profile');
  const pub = new URL(profile.PUBLIC_SITE_URL).hostname;
  const editor = new URL(profile.PUBLIC_EDITOR_ORIGIN).hostname;
  const records = new Map([['package.json', expectedDigest]]);
  const directories = new Set();
  for (const { host, path: name, sha256 } of data.files) {
    const key = host + '/' + name;
    if (
      ![pub, editor].includes(host) ||
      typeof name !== 'string' ||
      !name.split('/').every((part) => /^[\w.-]+$/u.test(part) && part !== '.' && part !== '..') ||
      records.has(key) ||
      typeof sha256 !== 'string' ||
      !/^[a-f0-9]{64}$/u.test(sha256) ||
      (!(aggregate && name === 'usage.php') &&
        !isThumbnail(name, sha256) &&
        !/(?:\.(?:html|txt|js|css|png|svg|xml)|(?:^|\/)\.htaccess)$/u.test(name))
    )
      throw Error('Invalid package record');
    records.set(key, sha256);
    for (let i = key.indexOf('/'); i !== -1; i = key.indexOf('/', i + 1))
      directories.add(key.slice(0, i));
  }
  for (const { host, path: name, sha256 } of data.files) {
    if (
      isThumbnail(name, sha256) &&
      records.get((host === pub ? editor : pub) + '/' + name) !== sha256
    )
      throw Error('Mismatched thumbnail pair');
  }
  for (const required of [
    ...(aggregate ? [pub + '/usage.php', editor + '/usage.php'] : []),
    pub + '/index.html',
    pub + '/.htaccess',
    editor + '/.htaccess',
    editor + '/editor/index.html',
    editor + '/renderer/index.html',
    editor + '/renderer/.htaccess',
  ])
    if (!records.has(required)) throw Error('Incomplete release pair');

  // Only retain the exact bytes checked, never copy the source tree recursively.
  const verified = new Map();
  async function visit(prefix) {
    for (const entry of await readdir(join(path, prefix), { withFileTypes: true })) {
      const key = prefix + entry.name;
      if (entry.isDirectory() && directories.has(key)) {
        await visit(key + '/');
      } else {
        if (!entry.isFile() || !records.has(key)) throw Error('Unexpected package entry');
        const bytes = await readFile(join(path, key));
        if (digest(bytes) !== records.get(key)) throw Error('File digest mismatch');
        verified.set(key, bytes);
      }
    }
  }
  await visit('');
  if (verified.size !== records.size) throw Error('Missing package file');
  const isProduction = profile.PUBLIC_INDEX_SITE === 'true';
  const policy = isProduction
    ? 'User-agent: *\nAllow: /\nDisallow: /renderer/\n'
    : 'User-agent: *\nDisallow: /\n';
  const sitemap = isProduction ? 'Sitemap: https://' + pub + '/sitemap-index.xml\n' : '';
  if (
    verified.get(pub + '/robots.txt')?.toString() !== policy + sitemap ||
    verified.get(editor + '/robots.txt')?.toString() !== policy
  )
    throw Error('Missing or stale robots policy');
  return { verified, manifestSha256: data.manifestSha256, profile: data.profile };
}

export async function releaseJob(action, packageId, reports = reportsPath) {
  if (!releaseJobs.has(action) || typeof packageId !== 'string' || !packagePattern.test(packageId))
    throw Error('Invalid package selection');
  const [kind, id] = packageId.split('/');
  const profile = packageEnvironment(kind === 'hostinger' ? 'fallback' : 'staging', {});
  await requireDirectory(reports);
  await requireDirectory(join(reports, kind));
  const {
    verified,
    manifestSha256,
    profile: actual,
  } = await verifyPackage(join(reports, packageId), profile, id);
  const files = verified.size - 1;
  if (action === 'verify-package') return { packageId, files, manifestSha256, profile: actual };
  const parent = join(reports, 'handoffs');
  await mkdir(parent, { recursive: true });
  await requireDirectory(parent);
  const stage = await mkdtemp(join(parent, '.pending-'));
  const name = action.slice('stage-'.length) + '-' + randomUUID();
  try {
    const pair = join(stage, 'package');
    for (const [key, bytes] of verified) {
      const target = join(pair, key);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, bytes, { flag: 'wx' });
    }
    await verifyPackage(pair, profile, id);
    const receipt = {
      action,
      packageId,
      profile: actual,
      manifestSha256,
      files,
      preparedAt: new Date().toISOString(),
    };
    await writeFile(join(stage, 'receipt.json'), JSON.stringify(receipt, null, 2), { flag: 'wx' });
    await rename(stage, join(parent, name));
    return { ...receipt, directory: 'reports/handoffs/' + name };
  } catch (error) {
    await rm(stage, { recursive: true, force: true });
    throw error;
  }
}

async function command(program, args, env = process.env) {
  return (
    await run(program, args, { cwd: root, env, timeout: 300000, maxBuffer: 4194304 })
  ).stdout.trim();
}

async function artifact() {
  try {
    const raw = await read('dist/openmermaid-artifact-manifest.json');
    const { buildProfile, files } = JSON.parse(raw);
    const home = await read('dist/index.html');
    const canonical = (html) =>
      new URL(html.match(/<link rel="canonical" href="([^"]+)"/u)[1]).origin;
    return {
      profile: {
        siteUrl: canonical(home),
        editorOrigin: canonical(await read('dist/editor/index.html')),
        indexSite: home.includes('name="robots" content="index,'),
        adMode: buildProfile.adMode,
        telemetryMode: buildProfile.telemetryMode,
      },
      files: files.length,
      manifest: createHash('sha256').update(raw).digest('hex'),
    };
  } catch {
    return { profile: null, manifest: null, files: 0 };
  }
}

export async function probe(request = fetch) {
  return Promise.all(
    [
      [site + '/', 200],
      [app + '/editor/', 200],
      [site + '/renderer/', 404],
      [app + '/templates/', 404],
    ].map(async ([url, expected]) => {
      const start = performance.now();
      let status = 0;
      try {
        const response = await request(url, {
          method: 'HEAD',
          redirect: 'manual',
          signal: AbortSignal.timeout(8000),
        });
        status = response.status;
      } catch {
        /* Network unavailable; never follow a redirect or retry. */
      }
      return { url, status, expected, ms: Math.round(performance.now() - start) };
    }),
  );
}

export async function snapshot(state, directory = file('reports/dashboard/')) {
  await mkdir(directory, { recursive: true });
  const out = await mkdtemp(new URL('ops-', directory));
  for (const [path] of assets.values()) {
    if (path.startsWith('ops/')) await copyFile(file(path), out + '/' + path.split('/').at(-1));
  }
  const { version, commit, dirty, profile, files, manifest, packages, checks, health, updates } =
    state;
  const data = {
    version,
    commit,
    dirty,
    profile,
    files,
    manifest,
    packages,
    health,
    updates,
    generatedAt: new Date().toISOString(),
    running: null,
    checks: checks.filter((c) => c.id !== 'snapshot').map((c) => ({ ...c, detail: '' })),
  };
  await writeFile(out + '/status.json', JSON.stringify(data, null, 2));
  return out;
}

export function dashboard(reports = reportsPath) {
  const token = randomUUID();
  const checks = Object.entries(labels).map(([id, label]) => ({
    id,
    label,
    status: 'unknown',
    at: null,
    detail: '',
  }));
  let running = null,
    health = [],
    updates = [];
  async function status() {
    const packages = [];
    for (const directory of ['staging', 'hostinger']) {
      const entries = await readdir(join(reports, directory), { withFileTypes: true }).catch(
        () => [],
      );
      for (const entry of entries)
        if (entry.isDirectory() && /^[a-f0-9]{64}$/u.test(entry.name))
          packages.push(directory + '/' + entry.name);
    }
    const commit = await command('git', ['rev-parse', 'HEAD']);
    const dirty = Boolean(await command('git', ['status', '--porcelain']));
    return {
      version: JSON.parse(await read('package.json')).version,
      commit,
      dirty,
      packages,
      ...(await artifact()),
      checks,
      running,
      health,
      updates,
    };
  }
  async function execute(check, packageId) {
    running = check.id;
    Object.assign(check, { status: 'running', detail: '', at: null });
    try {
      switch (check.id) {
        case 'verify-package':
        case 'stage-update':
        case 'stage-rollback': {
          check.detail =
            'Could not verify or stage ' +
            packageId +
            '. Check the profile, inventory, files and robots policies. Rebuild older packages.';
          const result = await releaseJob(check.id, packageId, reports);
          check.detail = JSON.stringify(result, null, 2);
          break;
        }
        case 'verify':
          await command('pnpm', ['test:artifact'], artifactEnvironment((await artifact()).profile));
          break;
        case 'tests':
          await command('pnpm', ['test:unit', '--maxWorkers=2']);
          break;
        case 'audit':
          await command('pnpm', ['audit', '--prod']);
          break;
        case 'health':
          health = await probe();
          if (health.some((x) => x.status !== x.expected)) throw Error();
          break;
        case 'updates': {
          updates = [];
          const raw = await command('pnpm', ['outdated', '--format', 'json']).catch((e) => {
            if (e.code === 1 && e.stdout) return e.stdout;
            throw e;
          });
          const data = JSON.parse(raw);
          if (!data || Array.isArray(data) || typeof data !== 'object') throw Error();
          updates = Object.entries(data).map(([name, { current, latest }]) => {
            if (typeof current !== 'string' || typeof latest !== 'string') throw Error();
            return { name, current, latest };
          });
          break;
        }
        case 'snapshot':
          check.detail = await snapshot(await status());
          break;
        case 'staging':
        case 'fallback':
        case 'build': {
          if ((await status()).dirty) {
            check.detail = 'Commit or isolate local changes before staging.';
            throw Error();
          }
          let env;
          try {
            env = packageEnvironment(check.id);
          } catch (error) {
            check.detail = error.message;
            throw error;
          }
          const verification = checks.find((c) => c.id === 'verify');
          Object.assign(verification, { status: 'unknown', at: null });
          const build = check.id === 'staging' ? 'build' : 'build:release';
          for (const task of [build, 'test:metadata', 'test:independence'])
            await command('pnpm', [task], env);
          await command(process.execPath, ['scripts/test-hostinger.mjs'], env);
          const output = await command(process.execPath, ['scripts/package-hostinger.mjs'], env);
          const kind = check.id === 'staging' ? 'staging' : 'hostinger';
          const id = basename(output.split('\n').at(-1));
          const result = await releaseJob('verify-package', kind + '/' + id, reports);
          if (
            result.profile.PUBLIC_TELEMETRY_MODE !== env.PUBLIC_TELEMETRY_MODE ||
            result.manifestSha256 !== (await artifact()).manifest
          )
            throw Error('Build mismatch');
          check.detail = JSON.stringify(result, null, 2);
          break;
        }
      }
      check.status = 'passed';
    } catch {
      check.status = 'failed';
      check.detail ||=
        'Check failed. See the operations guide for the corresponding terminal command.';
    } finally {
      check.at = new Date().toISOString();
      running = null;
    }
  }
  const server = createServer(async (req, res) => {
    const send = (code, body, type = 'application/json') => {
      res.writeHead(code, {
        'Content-Type': type + '; charset=utf-8',
        'Cache-Control': 'no-store',
        'Content-Security-Policy':
          "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'Cross-Origin-Resource-Policy': 'same-origin',
      });
      res.end(type === 'application/json' ? JSON.stringify(body) : body);
    };
    try {
      const host = '127.0.0.1:' + server.address().port;
      const origin = 'http://' + host;
      if (
        req.headers.host !== host ||
        (req.headers.origin && req.headers.origin !== origin) ||
        req.headers['sec-fetch-site'] === 'cross-site'
      )
        return send(403, { error: 'Local access only' });
      const path = req.url.split('?')[0];
      if (req.method === 'GET') {
        if (path === '/api/status') return send(200, { ...(await status()), token });
        const asset = assets.get(path);
        if (asset) return send(200, await read(asset[0]), asset[1]);
      }
      if (req.method === 'POST' && path === '/api/run') {
        if (
          req.headers.origin !== origin ||
          req.headers['x-operator-token'] !== token ||
          req.headers['content-type'] !== 'application/json'
        )
          return send(403, { error: 'Reload dashboard' });
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 256) return send(413, { error: 'Too large' });
        }
        const { id, packageId } = JSON.parse(body);
        const check = checks.find((c) => c.id === id);
        if (!check) return send(400, { error: 'Unknown task' });
        if (
          releaseJobs.has(id) &&
          (typeof packageId !== 'string' || !packagePattern.test(packageId))
        )
          return send(400, { error: 'Select a package' });
        if (running) return send(409, { error: 'Task in progress' });
        void execute(check, packageId);
        return send(202, { id });
      }
      send(404, { error: 'Not found' });
    } catch {
      send(400, { error: 'Request failed' });
    }
  });
  return { server, status };
}

if (import.meta.main) {
  const { server, status } = dashboard();
  if (process.argv.includes('--snapshot')) console.log(await snapshot(await status()));
  else
    server.listen(4380, '127.0.0.1', () =>
      console.log('Operator dashboard: http://127.0.0.1:4380'),
    );
}
