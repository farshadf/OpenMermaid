// Run after a split .org build: node scripts/test-hostinger.mjs [--apache]
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { prepareTransition, exerciseTransition } from './hostinger-transition.mjs';
import { isThumbnail } from './hostinger-assets.mjs';
import {
  packageHostinger,
  publicHost as pub,
  editorHost as app,
  staging,
} from './package-hostinger.mjs';

const aggregate = !staging && process.env.PUBLIC_TELEMETRY_MODE === 'aggregate';
const previous = process.env.OM_PREVIOUS_PACKAGE;
if (previous !== undefined) {
  assert.match(previous, /^[a-f0-9]{64}$/u);
  assert(process.argv.includes('--apache') && process.argv.includes('--browser'));
}
const scratch = await mkdtemp(join(tmpdir(), 'om-hostinger-'));
const source = join(scratch, 'dist');
const output = join(scratch, 'reports');
const pack = () => packageHostinger(source, output);
const manifest = () =>
  execFileSync(process.execPath, [
    fileURLToPath(new URL('./dist-manifest.mjs', import.meta.url)),
    'write',
    '--root',
    source,
  ]);
try {
  await cp(fileURLToPath(new URL('../dist', import.meta.url)), source, { recursive: true });
  const result = await pack();
  assert.equal(await pack(), result);
  const { files } = JSON.parse(await readFile(join(result, 'package.json'), 'utf8'));
  for (const host of [pub, app]) {
    assert.equal(
      files.some((f) => f.host === host && f.path === 'usage.php'),
      aggregate,
    );
    const robots = await readFile(join(result, host, 'robots.txt'), 'utf8');
    assert.equal(
      robots,
      staging
        ? 'User-agent: *\nDisallow: /\n'
        : 'User-agent: *\nAllow: /\nDisallow: /renderer/\n' +
            (host === pub ? 'Sitemap: https://' + pub + '/sitemap-index.xml\n' : ''),
    );
  }
  assert(
    !files.some(
      (f) => f.host === pub && /^(?:editor|renderer)|EditorApp|CodeEditor|codemirror/u.test(f.path),
    ),
  );
  assert(
    !files.some(
      (f) => f.host === app && /^(?:guides|templates|examples)|template-catalogue/u.test(f.path),
    ),
  );
  assert(files.some((f) => f.host === app && f.path.startsWith('_assets/EditorApp.')));
  if (process.argv.includes('--apache')) await smokeApache(result, files);
  await writeFile(join(result, pub, 'unexpected.php'), '');
  await assert.rejects(pack, /Existing package differs/u);
  // Tamper with a content page. The homepage has a separate ownership guard.
  const index = join(source, 'templates', 'index.html');
  const original = await readFile(index, 'utf8');
  await writeFile(index, original.replaceAll('https://' + pub, 'https://example.invalid'));
  await assert.rejects(pack, /dist-manifest/u);
  manifest();
  await assert.rejects(pack, /Wrong canonical origin/u);
  await writeFile(index, original + '<script>/*openmermaid-documents*/</script>');
  manifest();
  await assert.rejects(pack, /Editor code on public host/u);
  await writeFile(index, original);
  await writeFile(join(source, 'unexpected.php'), '');
  manifest();
  await assert.rejects(pack, /Unreviewed file/u);
  for (const [name, value] of Object.entries({
    PUBLIC_SITE_URL: 'https://example.invalid',
    PUBLIC_EDITOR_ORIGIN: 'https://example.invalid',
    PUBLIC_INDEX_SITE: String(staging),
    PUBLIC_AD_MODE: 'agency',
    PUBLIC_TELEMETRY_MODE: aggregate ? 'off' : 'aggregate',
  })) {
    const initial = process.env[name];
    process.env[name] = value;
    await assert.rejects(pack, new RegExp('Expected ' + name + '=', 'u'));
    process.env[name] = initial;
  }
  console.log('Hostinger packaging and rejection checks passed.');
} finally {
  await rm(scratch, { recursive: true, force: true });
}

// Optional local Linux integration. All requests use loopback with explicit
// Host and SNI. Never follow redirects or resolve production DNS.
async function smokeApache(result, files) {
  const tls = '127.0.0.1:18765';
  const http = '127.0.0.1:18764';
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-days',
      '1',
      '-subj',
      '/CN=' + pub,
      '-keyout',
      'key.pem',
      '-out',
      'cert.pem',
    ],
    { cwd: scratch, stdio: 'ignore' },
  );
  const config = [
    'ServerRoot "' + scratch + '"',
    'PidFile apache.pid',
    'ErrorLog error.log',
    'ServerName localhost',
    ...['mpm_event', 'authz_core', 'mime', 'dir', 'ssl', 'rewrite', 'headers'].map(
      (mod) => 'LoadModule ' + mod + '_module /usr/lib/apache2/modules/mod_' + mod + '.so',
    ),
    'TypesConfig /etc/mime.types',
    'Listen ' + tls,
    'Listen ' + http,
    '<Directory "' + result + '">',
    'AllowOverride All',
    'Options FollowSymLinks',
    'Require all granted',
    // This loopback server does not run PHP. Fail closed instead of serving source.
    '<Files "usage.php">',
    'Require all denied',
    '</Files>',
    '</Directory>',
    ...[pub, app].flatMap((host) =>
      [tls, http].flatMap((address) => [
        '<VirtualHost ' + address + '>',
        'ServerName ' + host,
        'DocumentRoot "' + join(result, host) + '"',
        ...(address === tls
          ? ['SSLEngine On', 'SSLCertificateFile cert.pem', 'SSLCertificateKeyFile key.pem']
          : []),
        '</VirtualHost>',
      ]),
    ),
  ].join('\n');
  const path = join(scratch, 'apache.conf');
  await writeFile(path, config);
  const server = spawn('apache2', ['-f', path, '-X'], { stdio: 'inherit' });
  const closed = once(server, 'close');
  const request = (host, route, status, secure = true) => {
    const headers = execFileSync(
      'curl',
      [
        '--disable',
        '--noproxy',
        '*',
        '--max-time',
        '3',
        '-ksSI',
        '--connect-to',
        host + '::' + (secure ? tls : http),
        (secure ? 'https://' : 'http://') + host + route,
      ],
      { encoding: 'utf8' },
    );
    assert.equal(Number(headers.split(' ')[1]), status, host + route + ' ' + headers);
    assert.match(headers, /Referrer-Policy: no-referrer/iu);
    assert.match(headers, /Content-Security-Policy: frame-ancestors 'self'/iu);
    if (status === 200) {
      const cache = headers.match(/^Cache-Control: .+$/gimu) ?? [];
      assert.equal(cache.length, 1, host + route + ' cache policy');
      assert.ok(cache[0].startsWith('Cache-Control: ' + (staging ? 'private' : 'public') + ','));
      if (staging) assert.match(headers, /X-Robots-Tag: noindex/iu);
    }
    if (status === 404) {
      assert.doesNotMatch(headers, /immutable/iu);
      assert.match(headers, /X-Robots-Tag: noindex/iu);
    }
    return headers;
  };
  try {
    for (let i = 0; i < 50 && server.exitCode === null; i++) {
      try {
        await readFile(join(scratch, 'apache.pid'));
        break;
      } catch {
        await wait(50);
      }
    }
    assert.equal(server.exitCode, null);
    const location = (headers) => headers.match(/^Location: (.+)$/imu)?.[1].trim();
    assert.equal(
      location(request(pub, '/guides/?a=1', 308, false)),
      'https://' + pub + '/guides/?a=1',
    );
    assert.equal(
      location(request(pub, '/editor/?template=gantt', 307)),
      'https://' + app + '/editor/?template=gantt',
    );
    assert.equal(location(request(app, '/', 307)), 'https://' + app + '/editor/');
    for (const host of [pub, app]) {
      const seller =
        host === pub &&
        aggregate &&
        process.env.PUBLIC_ADSENSE_VERIFICATION === 'ca-pub-5976988274383511';
      const sellerHeaders = request(host, '/ads.txt', seller ? 200 : 404);
      if (seller) assert.match(sellerHeaders, /Content-Type: text\/plain/iu);
      for (const route of ['/missing/', '/_assets/missing.js']) request(host, route, 404);
      request(host, '/api/telemetry/v1/template-uses', aggregate && host === app ? 403 : 404);
      request(host, '/api/telemetry/v1/template-counts', aggregate ? 403 : 404);
      const home = request(host, host === pub ? '/' : '/editor/', 200);
      assert.match(request(host, '/robots.txt', 200), /Content-Type: text\/plain/iu);
      if (staging) assert.match(home, /X-Robots-Tag: noindex, nofollow, noarchive/iu);
      assert.match(home, /Cross-Origin-Resource-Policy: same-origin/iu);
      assert.match(home, /must-revalidate/iu);
      assert.match(home, /Strict-Transport-Security: max-age=31536000/iu);
      const asset = files.find(
        (f) => f.host === host && f.path.endsWith('.js') && f.path.startsWith('_assets/'),
      );
      assert.match(request(host, '/' + asset.path, 200), /max-age=31536000, immutable/iu);
      const thumbnail = files.find((f) => f.host === host && isThumbnail(f.path, f.sha256));
      assert(thumbnail, 'Missing catalogue thumbnails for ' + host);
      const image = request(host, '/' + thumbnail.path, 200);
      assert.match(image, /Content-Type: image\/webp/iu);
      assert.match(image, /max-age=31536000, immutable/iu);
    }
    const runtime = '/' + files.find((f) => f.path.startsWith('renderer/assets/runtime.')).path;
    const example = '/' + files.find((f) => f.path.startsWith('editor-examples/')).path;
    for (const route of ['/renderer/', runtime, example]) {
      request(pub, route, 404);
      const headers = request(app, route, 200);
      if (route !== example)
        assert.doesNotMatch(headers, /Cross-Origin-(Resource|Opener)-Policy|X-Frame-Options/iu);
      if (route === runtime) assert.match(headers, /immutable/iu);
    }
    request(app, '/renderer/assets/missing.js', 404);
    request(pub, '/editor', 307);
    request(pub, '/editor/index.html', 307);
    request(
      pub,
      '/' + files.find((f) => f.host === app && f.path.startsWith('_assets/EditorApp.')).path,
      404,
    );
    request(app, '/templates/', 404);
    request(app, '/examples/templates/gantt-starter.svg', 404);
    request(pub, '/examples/templates/gantt-starter.svg', 200);
    request(pub, '/.well-known/security.txt', 200);
    request(pub, '/guides/', 200);
    request(app, '/guides/', 404);
    if (process.argv.includes('--browser')) await checkBrowser(tls, result);
    console.log('Apache HTTP and HTTPS loopback checks passed.');
  } catch (error) {
    console.error(await readFile(join(scratch, 'error.log'), 'utf8').catch(() => ''));
    throw error;
  } finally {
    server.kill();
    await closed;
  }
}

async function checkBrowser(tls, result) {
  const { chromium, expect } = await import('@playwright/test');
  const site = 'https://' + pub;
  const editor = 'https://' + app;
  const browser = await chromium.launch({
    args: [
      '--no-proxy-server',
      '--host-resolver-rules=MAP ' +
        pub +
        ' ' +
        tls +
        ', MAP ' +
        app +
        ' ' +
        tls +
        ', MAP * ~NOTFOUND',
    ],
  });
  try {
    const errors = [];
    const isolatedPage = async () => {
      const context = await browser.newContext({ ignoreHTTPSErrors: true });
      // Injecting a serviceWorker blocker reads a forbidden property in the opaque renderer.
      context.on('serviceworker', () => errors.push('Unexpected service worker'));
      await context.route('**/*', (route) => {
        const url = new URL(route.request().url());
        if (
          aggregate &&
          [site, editor].includes(url.origin) &&
          url.pathname === '/api/telemetry/v1/template-counts' &&
          route.request().method() === 'GET'
        )
          return route.abort();
        if ([site, editor].includes(url.origin)) return route.continue();
        errors.push(url.origin);
        return route.abort();
      });
      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(error.name));
      page.on('response', (res) => {
        if (res.status() >= 400) errors.push(new URL(res.url()).pathname);
      });
      return page;
    };
    const page = await isolatedPage();
    await page.goto(site + '/templates/gantt-starter/');
    const target = editor + '/editor/?template=gantt-starter';
    await expect(
      page.locator('main header').getByRole('link', { name: 'Open in editor' }),
    ).toHaveAttribute('href', target);
    const enlarge = page.getByRole('button', { name: 'Enlarge diagram' });
    await enlarge.press('Enter');
    const preview = page.getByRole('dialog', { name: 'Gantt chart' });
    await preview.getByRole('img').evaluate((img) => img.decode());
    const direct = preview.getByRole('link', { name: 'Open in editor' });
    await expect(direct).toHaveAttribute('href', target);
    await page.keyboard.press('Escape');
    await expect(enlarge).toBeFocused();
    await enlarge.click();
    await direct.click();
    await expect(page).toHaveURL(editor + '/editor/');
    await expect(page.locator('.render-state')).toHaveAttribute('data-state', 'ready', {
      timeout: 20000,
    });
    await expect(
      page.frameLocator('iframe.preview-frame').locator('[data-renderer-scene] svg'),
    ).toContainText('Draft content');
    const source = page.getByLabel('Mermaid diagram source');
    const edited = (await source.inputValue()).replace('Draft content', 'Review on loopback');
    await source.fill(edited);
    await expect(page.locator('.save-state')).toContainText('Saved locally');
    await page.reload();
    await expect(source).toHaveValue(edited);
    // The launch intent is consumed. A plain editor reload is source-first.
    await page.getByRole('button', { name: 'Render preview' }).click();
    await expect(
      page.frameLocator('iframe.preview-frame').locator('[data-renderer-scene] svg'),
    ).toContainText('Review on loopback', { timeout: 20000 });
    await page.getByRole('button', { name: /Export/ }).click();
    for (const [name, extension] of [
      [/Sanitized SVG/, '.svg'],
      [/Download PNG at 2×/, '.png'],
    ]) {
      const pending = page.waitForEvent('download');
      await page.getByRole('button', { name }).click();
      const download = await pending;
      assert.ok(download.suggestedFilename().endsWith(extension));
      const bytes = await readFile(await download.path());
      if (extension === '.svg') {
        assert.match(bytes.toString(), /<svg\b[^>]*>.*Review on loopback/su);
      } else {
        assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      }
    }
    await page.getByRole('button', { name: 'Close dialog' }).click();
    await page.getByRole('button', { name: 'Share snapshot' }).click();
    const share = await page.getByLabel('Share URL').inputValue();
    assert.ok(share.startsWith(editor + '/editor/#v1:'));
    const recipient = await isolatedPage();
    await recipient.setViewportSize({ width: 320, height: 720 });
    await recipient.goto(site + '/editor/' + new URL(share).hash);
    await expect(recipient).toHaveURL(editor + '/editor/');
    await expect(recipient.getByLabel('Mermaid diagram source')).toHaveValue(edited);
    await recipient.getByRole('tab', { name: 'Preview' }).click();
    await expect(recipient.locator('.preview-pane')).toBeVisible();
    await expect(
      recipient.frameLocator('iframe.preview-frame').locator('[data-renderer-scene] svg'),
    ).toContainText('Review on loopback', { timeout: 20000 });
    const pilot = await isolatedPage();
    await pilot.goto(site + '/');
    await pilot.getByRole('link', { name: /guided templates/iu }).click();
    await expect(pilot.getByRole('checkbox', { name: 'Guided only' })).toBeChecked();
    await pilot.getByLabel('Search the catalogue').fill('relese schedule');
    await expect(pilot.locator('[data-correction]')).toContainText('release schedule');
    await pilot.locator('[data-slug="release-gantt-recipe"] [data-preview]').click();
    await expect(pilot.getByRole('dialog')).toBeVisible();
    await pilot.getByRole('dialog').getByRole('link', { name: 'Customize visually' }).click();
    await expect(pilot).toHaveURL(editor + '/editor/?customize=release-gantt-recipe');
    const form = pilot.getByRole('dialog', { name: 'Plan a release' });
    await form.getByLabel('Release notes (days)').fill('6');
    await expect(form).toContainText('March 8, 2027', { timeout: 20000 });
    await form.getByRole('button', { name: 'Open in full editor' }).click();
    await expect(pilot).toHaveURL(editor + '/editor/');
    await expect(pilot.getByLabel('Mermaid diagram source')).toHaveValue(/after tests notes, 0d/u);
    if (previous) {
      const transition = await prepareTransition(scratch, result, previous, staging);
      await exerciseTransition(transition, isolatedPage, expect, site, editor);
    }
    assert.deepEqual(errors, []);
    console.log('Split-root render, reload, SVG/PNG and fresh legacy share passed on loopback.');
  } finally {
    await browser.close();
  }
}
