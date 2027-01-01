// Local only: node scripts/ops-evidence.mjs [--registry]. Publish only the resulting
// JSON to the protected operator site, never the raw browser, scanner or npm reports.
import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { artifactEnvironment } from './dashboard.mjs';
import {
  approvedDetailPaths,
  ADVERTISING_POLICY_VERSION,
} from '../src/lib/advertising/contracts.ts';

const root = join(import.meta.dirname, '..');
const exec = promisify(execFile);
const digest = (data) => createHash('sha256').update(data).digest('hex');
const hash = (x) => typeof x === 'string' && /^[a-f0-9]{64}$/u.test(x);
const revision = (x) => typeof x === 'string' && /^[a-f0-9]{40}$/u.test(x);
const version = (x) => typeof x === 'string' && /^\d+\.\d+\.\d+(?:-[a-z0-9.-]{1,32})?$/iu.test(x);
const iso = (x) =>
  typeof x === 'string' && Number.isFinite(Date.parse(x)) ? new Date(x).toISOString() : null;
const metric = (x) => (Number.isFinite(x) && x >= 0 ? x : null);
const counts = (data, names) =>
  names.every((name) => Number.isSafeInteger(data?.[name]) && data[name] >= 0)
    ? Object.fromEntries(names.map((name) => [name, data[name]]))
    : null;
const routes = new Set([
  '/',
  '/templates/',
  '/editor/',
  '/guides/',
  '/guides/flowcharts/',
  '/guides/release-dependencies/',
  '/templates/gantt-starter/',
  '/templates/release-gantt-recipe/',
  '/templates/architecture-starter/',
  '/performance/',
  '/privacy/',
  '/security/',
  '/about/',
  '/tools/',
  '/tools/clean/',
]);

function routeOf(input, source) {
  if (typeof input !== 'string' || !URL.canParse(input)) return null;
  const url = new URL(input);
  if (url.username || url.password || url.search || url.hash || !routes.has(url.pathname))
    return null;
  if (source === 'local')
    return ['localhost', '127.0.0.1'].includes(url.hostname) && url.protocol === 'http:'
      ? url.pathname
      : null;
  const host = url.pathname === '/editor/' ? 'app.openmermaid.org' : 'openmermaid.org';
  return url.origin === 'https://' + host ? url.pathname : null;
}

export function labRow(data, source) {
  if (!['local', 'live'].includes(source)) return null;
  const route = routeOf(data?.finalUrl, source);
  const at = iso(data?.fetchTime);
  if (!route || !at || data.runtimeError || routeOf(data.requestedUrl, source) !== route)
    return null;
  const scores = ['performance', 'accessibility', 'best-practices', 'seo'].map((key) => {
    const score = metric(data.categories?.[key]?.score);
    return score !== null && score <= 1 ? Math.round(100 * score) : null;
  });
  if (scores.includes(null)) return null;
  const [performance, accessibility, bestPractices, seo] = scores;
  const device = data.configSettings?.formFactor;
  const value = (name) => metric(data.audits?.[name]?.numericValue);
  return {
    at,
    route,
    source,
    device: device === 'desktop' || device === 'mobile' ? device : 'unknown',
    performance,
    accessibility,
    bestPractices,
    seo,
    lcpMs: value('largest-contentful-paint'),
    cls: value('cumulative-layout-shift'),
    tbtMs: value('total-blocking-time'),
  };
}

export function fieldRows(report) {
  if (report?.status !== 'queried' || !Array.isArray(report.results)) return [];
  const rows = [];
  for (const item of report.results) {
    if (!['available', 'partial'].includes(item?.status) || !Array.isArray(item.metrics)) continue;
    const device = item.formFactor;
    const { year, month, day } = item.latestPeriod?.lastDate ?? {};
    const end = new Date(Date.UTC(year, month - 1, day));
    if (
      end.getUTCFullYear() !== year ||
      end.getUTCMonth() + 1 !== month ||
      end.getUTCDate() !== day
    )
      continue;
    const route = ['https://openmermaid.org', 'https://app.openmermaid.org'].includes(item.origin)
      ? new URL(item.origin).hostname
      : routeOf(item.url, 'live');
    if (!route || !['PHONE', 'DESKTOP'].includes(device)) continue;
    const value = (name) => metric(item.metrics.find((m) => m?.name === name)?.value);
    const [lcpMs, inpMs, cls] = ['LCP', 'INP', 'CLS'].map(value);
    if ([lcpMs, inpMs, cls].some((x) => x !== null))
      rows.push({ at: end.toISOString(), route, device, lcpMs, inpMs, cls });
  }
  return rows;
}

async function json(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch {
    return null;
  }
}

async function entries(path) {
  try {
    return await readdir(path, { withFileTypes: true });
  } catch {
    return [];
  }
}

export async function measurements(reports) {
  const lighthouse = [],
    crux = fieldRows(await json(join(reports, 'crux-history.json')));
  const folders = [
    [join(reports, 'lighthouse-desktop'), 'local'],
    [join(reports, 'lighthouse-editor'), 'local'],
    [join(reports, 'lighthouse-static'), 'local'],
    [join(reports, 'v2-rc1', 'lighthouse-editor'), 'local'],
    [join(reports, 'v2-rc1', 'lighthouse-static'), 'local'],
  ];
  for (const entry of await entries(reports)) {
    if (entry.isDirectory() && /^live-[a-z0-9_-]+$/iu.test(entry.name))
      folders.push([join(reports, entry.name), 'live']);
    if (entry.isFile() && /^crux-history-[\d-]+\.json$/u.test(entry.name))
      crux.push(...fieldRows(await json(join(reports, entry.name))));
  }
  for (const [folder, source] of folders) {
    for (const entry of await entries(folder)) {
      if (
        !entry.isFile() ||
        !entry.name.endsWith('.json') ||
        /\.(trace|devtoolslog)\.json$/u.test(entry.name)
      )
        continue;
      const row = labRow(await json(join(folder, entry.name)), source);
      if (row) lighthouse.push(row);
    }
  }
  const history = (rows) =>
    [...new Map(rows.map((row) => [JSON.stringify(row), row])).values()]
      .sort((a, b) => a.at.localeCompare(b.at))
      .slice(-500);
  return { lighthouse: history(lighthouse), crux: history(crux) };
}

export function scanRow(data, name) {
  const at = iso(data?.descriptor?.timestamp);
  if (
    !at ||
    data.descriptor.name !== 'grype' ||
    data.descriptor.db?.status?.valid !== true ||
    !Array.isArray(data.matches)
  )
    return null;
  const row = { name, at, critical: 0, high: 0, medium: 0, low: 0, other: 0 };
  for (const match of data.matches) {
    const severity = match?.vulnerability?.severity;
    if (typeof severity !== 'string') return null;
    const level = severity.toLowerCase();
    row[['critical', 'high', 'medium', 'low'].includes(level) ? level : 'other']++;
  }
  return row;
}

export async function registryData(enabled, dependencies, run = exec) {
  const result = { at: null, audit: null, updates: null };
  if (!enabled) return result;
  const request = async (args) => {
    try {
      const { stdout } = await run('pnpm', args, {
        cwd: root,
        timeout: 60000,
        maxBuffer: 4194304,
      }).catch((e) => {
        if (e.code === 1 && e.stdout) return e;
        throw e;
      });
      return JSON.parse(stdout);
    } catch {
      return null;
    }
  };
  const [audit, updates] = await Promise.all([
    request(['audit', '--prod', '--json']),
    request(['outdated', '--format', 'json']),
  ]);
  result.at = new Date().toISOString();
  result.audit = counts(audit?.metadata?.vulnerabilities, ['critical', 'high', 'moderate', 'low']);
  if (
    updates &&
    typeof updates === 'object' &&
    !Array.isArray(updates) &&
    Object.entries(updates).every(
      ([name, row]) =>
        /^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/iu.test(name) &&
        dependencies.has(name) &&
        version(row?.current) &&
        version(row.latest),
    )
  ) {
    result.updates = Object.entries(updates).map(([name, { current, latest }]) => ({
      name,
      current,
      latest,
    }));
  }
  return result;
}

// Traverse actual entries, never follow paths supplied in an inventory.
async function inventory(folder, packageId) {
  if (!(await lstat(join(folder, 'package.json'))).isFile()) throw Error('Invalid inventory');
  const source = await readFile(join(folder, 'package.json'));
  if (digest(source) !== packageId) throw Error('Inventory digest mismatch');
  const { manifestSha256, files, profile } = JSON.parse(source);
  if (
    !hash(manifestSha256) ||
    !Array.isArray(files) ||
    profile?.PUBLIC_SITE_URL !== 'https://openmermaid.org' ||
    profile.PUBLIC_EDITOR_ORIGIN !== 'https://app.openmermaid.org'
  )
    throw Error('Invalid profile');
  const expected = new Map(files.map((f) => [f.host + '/' + f.path, f.sha256]));
  if (
    expected.size !== files.length ||
    !expected.has('openmermaid.org/index.html') ||
    !expected.has('app.openmermaid.org/editor/index.html')
  )
    throw Error('Incomplete package');
  async function verify(prefix) {
    for (const item of await readdir(join(folder, prefix), { withFileTypes: true })) {
      const path = prefix + item.name;
      if (item.isDirectory()) {
        await verify(path + '/');
        continue;
      }
      if (!item.isFile()) throw Error('Unexpected link');
      if (path === 'package.json') continue;
      if (!expected.has(path) || expected.get(path) !== digest(await readFile(join(folder, path))))
        throw Error('File checksum mismatch');
      expected.delete(path);
    }
  }
  await verify('');
  if (expected.size) throw Error('Missing files');
  return {
    kind: 'local',
    at: null,
    version: null,
    commit: null,
    manifest: manifestSha256,
    packageId,
    files: files.length,
  };
}

export async function releasesFrom(reports, alerts) {
  const packages = [];
  for (const entry of await entries(join(reports, 'hostinger'))) {
    if (!entry.isDirectory() || !hash(entry.name)) continue;
    try {
      packages.push(await inventory(join(reports, 'hostinger', entry.name), entry.name));
    } catch {
      alerts.push('A local release failed inventory verification.');
    }
  }
  // Only explicit operator receipts backed by the matching package count as deployments.
  const receipts = await json(join(reports, 'ops-deployments.json'));
  const deployed = [];
  for (const item of Array.isArray(receipts) ? receipts : []) {
    const pkg = packages.find(
      (p) => p.packageId === item?.packageId && p.manifest === item.manifest,
    );
    if (
      item?.status !== 'succeeded' ||
      !pkg ||
      !iso(item.at) ||
      !version(item.version) ||
      !revision(item.commit)
    ) {
      alerts.push('Deployment receipt was not verified.');
      continue;
    }
    deployed.push({
      ...pkg,
      kind: 'deployed',
      at: iso(item.at),
      version: item.version,
      commit: item.commit,
    });
  }
  if (!deployed.length)
    alerts.push('No verified deployment receipts. Local packages do not prove deployment.');
  return [...deployed.sort((a, b) => b.at.localeCompare(a.at)), ...packages];
}

export function adEvidence(raw, manifest, candidate) {
  if (
    !manifest ||
    raw?.control !== manifest ||
    (candidate !== undefined && raw.candidate !== candidate) ||
    !hash(raw.candidate) ||
    !Number.isFinite(Date.parse(raw.at)) ||
    !Array.isArray(raw.rows) ||
    raw.rows.length !== 6
  )
    return null;
  const rows = [];
  for (const path of ['/guides/flowcharts/', '/templates/flowchart-starter/']) {
    for (const width of [390, 710, 1440]) {
      const row = raw.rows.find((r) => r?.path === path && r.width === width);
      if (
        !row ||
        ![row.off, row.simulated].every(
          (x) => Number.isFinite(x?.lcp) && x.lcp > 0 && Number.isFinite(x.shifts) && x.shifts >= 0,
        )
      )
        return null;
      const { off, simulated } = row;
      rows.push({
        path,
        width,
        baseMs: off.lcp,
        testMs: simulated.lcp,
        baseShift: off.shifts,
        testShift: simulated.shifts,
      });
    }
  }
  return {
    at: new Date(raw.at).toISOString(),
    rows,
    passed: rows.every(
      (r) =>
        Math.max(r.baseMs, r.testMs) <= 2500 &&
        Math.max(r.baseShift, r.testShift) <= 0.1 &&
        r.testShift - r.baseShift <= 0.01,
    ),
  };
}

export async function stripeEvidence(folder, deployment, manifest) {
  try {
    const raw = await readFile(join(folder, 'review.json'));
    const { config, receipt, files, release } = JSON.parse(raw);
    const proof = await json(join(folder, 'verification.json'));
    const scenarios = [
      'accept',
      'mobile',
      'tablet',
      'narrow',
      'eu-withdraw',
      'decline',
      'pending',
      'us-optout',
      'us-change',
      'blocked',
      'fragment',
      'gpc',
      'withdraw',
      'shutdown',
      'no-fill',
      'provider-error',
      'missing-us',
      'unknown-eu',
      'late-withdraw',
    ];
    if (
      !manifest ||
      deployment?.kind !== 'deployed' ||
      deployment.manifest !== manifest ||
      receipt.manifestSha256 !== manifest ||
      receipt.packageId !== 'hostinger/' + deployment.packageId ||
      !hash(release) ||
      config.policy !== ADVERTISING_POLICY_VERSION ||
      config.serving !== false ||
      JSON.stringify(config.routes) !== JSON.stringify(approvedDetailPaths) ||
      !proof ||
      proof.passed !== true ||
      proof.reviewDigest !== digest(raw) ||
      !revision(proof.revision) ||
      !iso(proof.at) ||
      Date.parse(proof.at) > Date.now() ||
      !Array.isArray(proof.scenarios) ||
      !scenarios.every((s) => proof.scenarios.includes(s))
    )
      return null;
    for (const name of ['stripe.php', 'candidate.htaccess', 'rollback.htaccess']) {
      if (digest(await readFile(join(folder, name))) !== files[name]) return null;
    }
    const baseline = await readFile(join(folder, 'baseline.json'));
    if (proof.baselineDigest !== digest(baseline)) return null;
    const advertising = adEvidence(JSON.parse(baseline), manifest, release);
    if (!advertising || Date.parse(advertising.at) > Date.parse(proof.at)) return null;
    return {
      advertising,
      release,
      at: iso(proof.at),
      revision: proof.revision,
      policy: config.policy,
      scenarios: scenarios.length,
      routes: approvedDetailPaths.length,
    };
  } catch {
    return null;
  }
}

export async function collectEvidence(registryEnabled = false) {
  const reports = join(root, 'reports');
  const pkg = await json(join(root, 'package.json'));
  const git = async (...args) => (await exec('git', args, { cwd: root })).stdout.trim();
  const commit = await git('rev-parse', 'HEAD');
  if (!version(pkg?.version) || !revision(commit)) throw Error('Invalid project metadata');
  const dirty = Boolean(await git('status', '--porcelain'));
  const alerts = [];
  let manifest = null;
  try {
    const path = join(root, 'dist/openmermaid-artifact-manifest.json');
    const raw = await readFile(path);
    const env = artifactEnvironment(JSON.parse(raw).buildProfile);
    await exec(process.execPath, ['scripts/dist-manifest.mjs', 'verify'], { cwd: root, env });
    if (!raw.equals(await readFile(path))) throw Error('Artifact changed during verification');
    manifest = digest(raw);
  } catch {
    alerts.push('Local build missing or failed manifest verification.');
  }
  const releases = await releasesFrom(reports, alerts);
  const review = process.env.OPS_STRIPE_REVIEW
    ? await stripeEvidence(process.env.OPS_STRIPE_REVIEW, releases[0], manifest)
    : null;
  const { advertising: matched, ...candidate } = review ?? {};
  const stripe = review ? candidate : null;
  if (process.env.OPS_STRIPE_REVIEW && !stripe)
    alerts.push('Stripe rehearsal is missing or not bound to the latest deployed package.');
  const advertising = process.env.OPS_STRIPE_REVIEW
    ? (matched ?? null)
    : adEvidence(await json(join(reports, 'ad-review', 'baseline.json')), manifest);
  if (advertising && !advertising.passed) alerts.push('Simulated ad performance exceeded budget.');
  const images = [];
  for (const name of ['static', 'collector']) {
    const row = scanRow(await json(join(reports, 'v2-rc1', name, 'grype.json')), name);
    if (!row) {
      alerts.push('Missing or invalid ' + name + ' image scan.');
      continue;
    }
    images.push(row);
    if (row.high || row.critical) alerts.push('High or critical findings in ' + name + ' image.');
  }
  const registry = await registryData(
    registryEnabled,
    new Set(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })),
  );
  if (registryEnabled && (!registry.audit || !registry.updates))
    alerts.push('Registry checks incomplete.');
  if (registry.audit?.critical || registry.audit?.high)
    alerts.push('High or critical production dependency findings.');
  const { lighthouse, crux } = await measurements(reports);
  if (!lighthouse.length) alerts.push('No valid Lighthouse samples.');
  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    version: pkg.version,
    commit,
    dirty,
    manifest,
    advertising,
    stripe,
    releases,
    lighthouse,
    crux,
    registry,
    images,
    alerts,
  };
}

if (import.meta.main) {
  if (process.argv.length > 3 || (process.argv[2] && process.argv[2] !== '--registry'))
    throw Error('Usage: node scripts/ops-evidence.mjs [--registry]');
  const result = await collectEvidence(process.argv.includes('--registry'));
  const dir = join(root, 'reports');
  await mkdir(dir, { recursive: true });
  const tmp = join(dir, '.ops-' + randomUUID());
  try {
    await writeFile(tmp, JSON.stringify(result) + '\n', { mode: 0o600, flag: 'wx' });
    await rename(tmp, join(dir, 'ops-evidence.json'));
  } finally {
    await rm(tmp, { force: true });
  }
  console.log('Private operations evidence written to reports/ops-evidence.json');
}
