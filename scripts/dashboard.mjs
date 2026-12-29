import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { promisify } from 'node:util';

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
const labels = {
  verify: 'Verify local artifact',
  tests: 'Run unit tests',
  staging: 'Prepare private test package',
  build: 'Prepare indexed release package',
  health: 'Check live endpoints',
  updates: 'Check dependency updates',
  audit: 'Audit production dependencies',
  snapshot: 'Export private snapshot',
};

export function packageEnvironment(action, source = process.env) {
  if (!['staging', 'build'].includes(action)) throw Error('Unknown package profile');
  const test = action === 'staging';
  const env = {
    ...source,
    PUBLIC_SITE_URL: test ? 'https://test.openmermaid.org' : site,
    PUBLIC_EDITOR_ORIGIN: test ? 'https://app-test.openmermaid.org' : app,
    PUBLIC_INDEX_SITE: String(!test),
    PUBLIC_TELEMETRY_MODE: 'off',
    PUBLIC_AD_MODE: 'off',
  };
  for (const key of Object.keys(env))
    if (key.startsWith('PUBLIC_ADSENSE_') || key === 'PUBLIC_AD_PROVIDER')
      Reflect.deleteProperty(env, key);
  return env;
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

export function dashboard() {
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
      const entries = await readdir(file('reports/' + directory), { withFileTypes: true }).catch(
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
  async function execute(check) {
    running = check.id;
    Object.assign(check, { status: 'running', detail: '', at: null });
    try {
      switch (check.id) {
        case 'verify':
          await command('pnpm', ['test:artifact']);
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
        case 'build': {
          if ((await status()).dirty) {
            check.detail = 'Commit or isolate local changes before staging.';
            throw Error();
          }
          const env = packageEnvironment(check.id);
          const verification = checks.find((c) => c.id === 'verify');
          Object.assign(verification, { status: 'unknown', at: null });
          const build = check.id === 'staging' ? 'build' : 'build:release';
          for (const task of [build, 'test:metadata', 'test:independence'])
            await command('pnpm', [task], env);
          await command(process.execPath, ['scripts/test-hostinger.mjs'], env);
          await command(process.execPath, ['scripts/package-hostinger.mjs'], env);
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
        const { id } = JSON.parse(body);
        const check = checks.find((c) => c.id === id);
        if (!check) return send(400, { error: 'Unknown task' });
        if (running) return send(409, { error: 'Task in progress' });
        void execute(check);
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
