import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readFile, rename, writeFile, rm, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isThumbnail } from './hostinger-assets.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));
export const staging = process.env.PUBLIC_SITE_URL === 'https://test.openmermaid.org';
export const publicHost = staging ? 'test.openmermaid.org' : 'openmermaid.org';
export const editorHost = staging ? 'app-test.openmermaid.org' : 'app.openmermaid.org';
const profile = {
  PUBLIC_SITE_URL: 'https://' + publicHost,
  PUBLIC_EDITOR_ORIGIN: 'https://' + editorHost,
  PUBLIC_INDEX_SITE: String(!staging),
  PUBLIC_AD_MODE: 'off',
  PUBLIC_TELEMETRY_MODE:
    !staging && process.env.PUBLIC_TELEMETRY_MODE === 'aggregate' ? 'aggregate' : 'off',
};
const aggregate = profile.PUBLIC_TELEMETRY_MODE === 'aggregate';
const digest = (data) => createHash('sha256').update(data).digest('hex');
const config = (name) => readFile(join(project, 'ops/hostinger', name), 'utf8');
// Authenticated previews must not opt into shared caches.
const cacheScope = staging ? 'private' : 'public';
const immutable = `Header always unset Cache-Control\nHeader set Cache-Control "${cacheScope}, max-age=31536000, immutable"\n`;

function verifyProfile(root) {
  for (const [key, value] of Object.entries(profile)) {
    if (process.env[key] !== value) throw new Error('Expected ' + key + '=' + value);
  }
  const verification = process.env.PUBLIC_ADSENSE_VERIFICATION;
  if (verification && (staging || !/^ca-pub-\d{16}$/u.test(verification)))
    throw new Error('Invalid production ownership tag.');
  for (const args of [
    ['dist-manifest.mjs', 'verify', '--root', root],
    ['check-advertising-build.mjs', pathToFileURL(root + '/').href],
  ]) {
    execFileSync(process.execPath, [join(project, 'scripts', args[0]), ...args.slice(1)], {
      stdio: 'inherit',
    });
  }
}

// Walk the fingerprinted references emitted by Astro, including dynamic imports
// and Vite preload lists. Never publish the whole _assets directory on either host.
function collectAssets(site, assets, isPublic) {
  for (const [name, bytes] of site) {
    if (!/\.(html|js|css)$/u.test(name)) continue;
    const source = bytes.toString();
    if (
      isPublic &&
      /openmermaid-documents|openmermaid:pending-draft|EditorApp\.|CodeEditor\.|codemirror\.|data-performance-page-kind="editor"/iu.test(
        source,
      )
    ) {
      throw new Error('Editor code on public host: ' + name);
    }
    for (const [, file] of source.matchAll(
      /(?:\/_assets\/|["'`](?:_assets\/|\.\/))([\w.-]+\.(?:js|css))\b/gu,
    )) {
      const path = '_assets/' + file;
      const data = assets.get(path);
      if (!data) throw new Error('Missing fingerprinted asset: ' + path);
      site.set(path, data);
    }
  }
}

function checkPage(name, source) {
  if (
    !source.includes(
      aggregate && ['templates/index.html', 'editor/index.html'].includes(name)
        ? "connect-src 'self'"
        : "connect-src 'none'",
    ) ||
    !source.includes('http-equiv="Content-Security-Policy"')
  ) {
    throw new Error('Unexpected CSP: ' + name);
  }
  if (name === 'renderer/index.html') return;
  const expected =
    (name === 'editor/index.html' ? profile.PUBLIC_EDITOR_ORIGIN : profile.PUBLIC_SITE_URL) +
    '/' +
    name.replace(/index\.html$/u, '').replace(/^404\.html$/u, '404/');
  if (!source.includes('<link rel="canonical" href="' + expected + '"'))
    throw new Error('Wrong canonical origin: ' + name);
  if (
    name === 'index.html' &&
    !source.includes('href="' + profile.PUBLIC_EDITOR_ORIGIN + '/editor/"')
  )
    throw new Error('Editor link is not isolated.');
  if (
    (name === 'index.html' || name === 'editor/index.html') &&
    !source.includes(staging ? 'name="robots" content="noindex,' : 'name="robots" content="index,')
  )
    throw new Error('Indexing policy does not match the target.');
}

const publicFiles = new Set([
  '.well-known/security.txt',
  '404.html',
  'index.html',
  'og-default.svg',
  'robots.txt',
  'llms.txt',
]);
function publicRoute(name) {
  return (
    publicFiles.has(name) ||
    /^sitemap-(index|\d+)\.xml$/u.test(name) ||
    /^examples\/(guides|templates)\/[\w-]+\.svg$/u.test(name) ||
    /^(about|privacy|security|performance)\/index\.html$/u.test(name) ||
    /^(guides|templates|tools)(\/[\w-]+)?\/index\.html$/u.test(name)
  );
}

async function split(root, records) {
  const content = new Map();
  const editor = new Map();
  const assets = new Map();
  for (const { path: name, sha256 } of records) {
    const data = await readFile(join(root, name));
    if (digest(data) !== sha256) throw new Error('Artifact changed while packaging: ' + name);
    if (name.endsWith('.html')) checkPage(name, data.toString());
    if (name === '_headers') continue;
    if (/^_assets\/[\w.-]+\.[\w-]{8}\.(js|css)$/u.test(name)) {
      assets.set(name, data);
    } else if (
      /^(?:editor\/index\.html|renderer\/(?:index\.html|assets\/runtime\.[0-9a-f]{64}\.js)|editor-examples\/[a-f0-9]{64}\.svg)$/u.test(
        name,
      )
    ) {
      editor.set(name, data);
    } else if (name === 'favicon.svg' || name === 'og-default.png' || isThumbnail(name, sha256)) {
      editor.set(name, data);
      content.set(name, data);
    } else if (publicRoute(name)) {
      content.set(name, data);
    } else {
      throw new Error('Unreviewed file in release: ' + name);
    }
  }
  if (
    !content.has('index.html') ||
    !content.has('404.html') ||
    !editor.has('editor/index.html') ||
    !editor.has('renderer/index.html')
  )
    throw new Error('Incomplete split release.');
  collectAssets(content, assets, true);
  collectAssets(editor, assets, false);
  const robots = staging
    ? 'User-agent: *\nDisallow: /\n'
    : 'User-agent: *\nAllow: /\nDisallow: /renderer/\n';
  content.set(
    'robots.txt',
    staging ? robots : robots + 'Sitemap: https://' + publicHost + '/sitemap-index.xml\n',
  );
  editor.set('robots.txt', robots);
  for (const name of assets.keys()) {
    if (!content.has(name) && !editor.has(name)) throw new Error('Unassigned asset: ' + name);
  }
  const template = await config('root.htaccess');
  const rules = (host, entry) =>
    template
      .replace('@HOST@', host.replaceAll('.', '\\.'))
      .replace('@ORIGIN@', host)
      .replace('@CACHE_SCOPE@', cacheScope)
      .replace(
        '@ENTRY@',
        entry + (staging ? '\nHeader always set X-Robots-Tag "noindex, nofollow, noarchive"' : ''),
      );
  content.set(
    '.htaccess',
    rules(publicHost, 'RewriteRule ^(editor(?:/.*)?)$ https://' + editorHost + '/$1 [R=307,L]'),
  );
  editor.set(
    '.htaccess',
    rules(editorHost, 'RewriteRule ^$ https://' + editorHost + '/editor/ [R=307,L]'),
  );
  if (aggregate) {
    // Seller authorization is separate from enabling ad serving. Public origin only.
    const seller = await config('ads.txt');
    const verification = process.env.PUBLIC_ADSENSE_VERIFICATION;
    if (
      verification &&
      seller === 'google.com, ' + verification.slice(3) + ', DIRECT, f08c47fec0942fa0\n'
    )
      content.set('ads.txt', Buffer.from(seller));
    const catalog = JSON.parse(
      await readFile(join(project, 'services/telemetry/catalog.json'), 'utf8'),
    );
    const json = JSON.stringify(catalog);
    if (!/^[a-zA-Z0-9.,:{}"[\]-]+$/u.test(json)) throw Error('Invalid catalogue');
    const php = (await config('usage.php')).replace('@CATALOG@', json);
    for (const site of [editor, content]) {
      site.set('usage.php', php);
      const path = site === editor ? '(counts|uses)' : 'counts';
      site.set(
        '.htaccess',
        site.get('.htaccess').replace('# No PHP, SPA fallback', '# No SPA fallback') +
          '\n<Files "usage.php">\nHeader always set Cache-Control "private, no-store"\n</Files>\n' +
          'RewriteRule ^api/telemetry/v1/template-' +
          path +
          '$ usage.php [L]\n',
      );
    }
  }
  for (const site of [content, editor]) site.set('_assets/.htaccess', immutable);
  editor.set('renderer/.htaccess', await config('renderer.htaccess'));
  editor.set('renderer/assets/.htaccess', immutable);
  editor.set(
    '404.html',
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; base-uri \'none\'"><title>Page not found | Open Mermaid</title><h1>Page not found</h1><a href="/editor/">Open the editor</a> · <a href="https://' +
      publicHost +
      '/">Open Mermaid home</a></html>\n',
  );
  return new Map([
    [publicHost, content],
    [editorHost, editor],
  ]);
}

export async function packageHostinger(root, reports) {
  const manifestFile = join(root, 'openmermaid-artifact-manifest.json');
  if (!(await lstat(manifestFile)).isFile())
    throw new Error('Expected a regular release manifest.');
  const manifest = await readFile(manifestFile);
  verifyProfile(root);
  if (!(await readFile(manifestFile)).equals(manifest))
    throw new Error('Manifest changed during verification.');
  const sites = await split(root, JSON.parse(manifest).files);
  const inventory = { manifestSha256: digest(manifest), profile, files: [] };
  await mkdir(reports, { recursive: true });
  if (!(await lstat(reports)).isDirectory()) throw new Error('Expected a local reports directory.');
  for (const [host, files] of sites) {
    for (const [name, bytes] of files) {
      inventory.files.push({ host, path: name, sha256: digest(bytes) });
    }
  }
  const serialized = JSON.stringify(inventory, null, 2) + '\n';
  const target = join(reports, digest(serialized));
  const expected = new Map([['package.json', serialized]]);
  for (const [host, files] of sites) {
    for (const [name, bytes] of files) expected.set(join(host, name), bytes);
  }
  if ((await readdir(reports)).includes(digest(serialized))) {
    // Never replace a previous package or reuse a directory with extra files.
    if (!(await lstat(target)).isDirectory()) throw new Error('Unsafe existing package root.');
    const entries = await readdir(target, { recursive: true, withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) continue;
      const file = join(entry.parentPath, entry.name);
      const key = file.slice(target.length + 1);
      if (
        !entry.isFile() ||
        !expected.has(key) ||
        !(await readFile(file)).equals(Buffer.from(expected.get(key)))
      )
        throw new Error('Existing package differs: ' + key);
      expected.delete(key);
    }
    if (expected.size) throw new Error('Existing package is incomplete.');
    return target;
  }
  const stage = await mkdtemp(join(reports, '.staging-'));
  try {
    for (const [name, bytes] of expected) {
      const file = join(stage, name);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, bytes, { flag: 'wx' });
    }
    await rename(stage, target);
  } catch (error) {
    await rm(stage, { recursive: true, force: true });
    throw error;
  }
  return target;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 2) throw new Error('Usage: node scripts/package-hostinger.mjs');
  console.log(
    await packageHostinger(
      join(project, 'dist'),
      join(project, staging ? 'reports/staging' : 'reports/hostinger'),
    ),
  );
}
