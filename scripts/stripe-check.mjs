import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdtemp, readFile, writeFile, rm, rename, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { chromium } from '@playwright/test';
import { releaseJob } from './dashboard.mjs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { approvedDetailPaths } from '../src/lib/advertising/contracts.ts';

const dir = process.argv[2],
  text = (p) => readFile(p, 'utf8');
const { files, config, receipt, release } = JSON.parse(await text(join(dir, 'review.json')));
assert.deepEqual(config.routes, approvedDetailPaths);
assert.deepEqual(Object.keys(files).sort(), [
  'candidate.htaccess',
  'rollback.htaccess',
  'stripe.php',
]);
const verified = [];
const reviewDigest = createHash('sha256')
  .update(await readFile(join(dir, 'review.json')))
  .digest('hex');
const record = (passed) =>
  writeFile(
    join(dir, 'verification.json'),
    JSON.stringify({
      passed,
      reviewDigest,
      at: new Date().toISOString(),
      scenarios: verified,
      revision: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    }),
  );
await record(false);
assert.deepEqual(await releaseJob('verify-package', receipt.packageId), receipt);
for (const [name, sha] of Object.entries(files))
  assert.equal(
    createHash('sha256')
      .update(await readFile(join(dir, name)))
      .digest('hex'),
    sha,
  );
const scratch = await mkdtemp(join(tmpdir(), 'om-stripe-'));
const root = join(scratch, 'public_html'),
  permit = join(scratch, '.openmermaid-stripe');
const rules = join(root, '.htaccess'),
  host = 'openmermaid.org',
  origin = 'https://' + host;
const route = '/templates/flowchart-starter/';
let apache, closed, browser;
try {
  await cp(join('reports', receipt.packageId, host), root, { recursive: true });
  await cp(join(dir, 'stripe.php'), join(root, 'stripe.php'));
  assert.equal(await text(rules), await text(join(dir, 'rollback.htaccess')));
  await cp(join(dir, 'candidate.htaccess'), rules);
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
      '/CN=' + host,
      '-keyout',
      'key.pem',
      '-out',
      'cert.pem',
    ],
    { cwd: scratch, stdio: 'ignore' },
  );
  const port = 18769;
  const modules = ['mpm_prefork', 'authz_core', 'mime', 'dir', 'ssl', 'rewrite', 'headers'];
  const php = (await readdir('/usr/lib/apache2/modules'))
    .filter((name) => /^libphp8\.[1-9]\.so$/u.test(name))
    .sort()
    .at(-1);
  assert(php, 'Install Apache mod_php 8.1 or later');
  const conf = [
    'ServerRoot "' + scratch + '"',
    'PidFile apache.pid',
    'ErrorLog error.log',
    'ServerName ' + host,
    ...modules.map((m) => 'LoadModule ' + m + '_module /usr/lib/apache2/modules/mod_' + m + '.so'),
    'LoadModule php_module /usr/lib/apache2/modules/' + php,
    'TypesConfig /etc/mime.types',
    'Listen 127.0.0.1:' + port,
    'KeepAlive Off',
    'LogLevel info',
    'SSLSessionCache none',
    '<Directory "' + root + '">',
    'AllowOverride All',
    'Options FollowSymLinks',
    'Require all granted',
    '</Directory>',
    '<FilesMatch "[.]php$">',
    'SetHandler application/x-httpd-php',
    '</FilesMatch>',
    '<VirtualHost 127.0.0.1:' + port + '>',
    'DocumentRoot "' + root + '"',
    'SSLEngine On',
    'SSLCertificateFile cert.pem',
    'SSLCertificateKeyFile key.pem',
    '</VirtualHost>',
  ].join('\n');
  await writeFile(join(scratch, 'apache.conf'), conf);
  apache = spawn('apache2', ['-f', join(scratch, 'apache.conf'), '-X'], {
    stdio: 'inherit',
    env: { ...process.env, PHP_INI_SCAN_DIR: '' },
  });
  closed = once(apache, 'close');
  await delay(1800);
  assert.equal(apache.exitCode, null);
  const request = (path, ...args) =>
    execFileSync(
      'curl',
      [
        '--disable',
        '--noproxy',
        '*',
        '--max-time',
        '4',
        '-ksS',
        '--connect-to',
        host + '::127.0.0.1:' + port,
        ...args,
        origin + path,
      ],
      { encoding: 'utf8' },
    );
  const original = await text(join(root, route, 'index.html'));
  assert(request(route) === original, 'default off');
  await writeFile(permit, 'wrong\n');
  assert(request(route) === original, 'wrong permit');
  await writeFile(permit, release + '\n');
  assert(request(route, '-H', 'Sec-GPC: 1') === original, 'GPC');
  for (const path of [
    '/',
    '/privacy/',
    '/templates/',
    '/guides/',
    '/guides/troubleshoot-mermaid/',
    route + '?test=1',
    route + 'index.html',
    '/stripe.php',
    '/editor/',
  ]) {
    assert(!request(path).includes('data-om-stripe'), path);
  }
  const headers = request(route, '-I');
  assert.match(headers, /Cache-Control: private, no-store/i);
  assert.doesNotMatch(headers, /ETag:|Last-Modified:|Referrer-Policy: no-referrer/i);
  assert.match(headers, /Referrer-Policy: strict-origin-when-cross-origin/i);
  assert.match(headers, /script-src 'nonce-[^']+' 'strict-dynamic'/i);
  const nonces = new Set();
  for (const path of [...config.routes, route]) {
    const html = request(path);
    assert.equal(html.split('data-ad-placement="content-stripe"').length, 2, path);
    assert(!html.includes('http-equiv="Content-Security-Policy"'));
    const nonce = html.match(/<script nonce="([^"]+)"/u)[1];
    assert(!nonces.has(nonce));
    nonces.add(nonce);
    for (const tag of html.match(/<script[^>]*>/gu)) assert(tag.includes('nonce="' + nonce + '"'));
  }
  const file = join(root, route, 'index.html');
  await writeFile(file, 'changed');
  assert(request(route) === original, 'tamper fallback');
  await writeFile(file, original);
  console.log(
    'Verified routing, fallback and nonce rotation on ' + config.routes.length + ' routes',
  );
  browser = await chromium.launch({
    args: [
      '--host-resolver-rules=MAP openmermaid.org 127.0.0.1:18769, MAP * ~NOTFOUND',
      '--no-proxy-server',
    ],
  });
  await exercise();
  await rename(permit, permit + '.off');
  assert(request(route) === original, 'shutdown');
  await cp(join(dir, 'rollback.htaccess'), rules);
  for (const path of config.routes)
    assert(request(path) === (await text(join(root, path, 'index.html'))), path);
  console.log('Verified shutdown and byte-identical rollback');
  await record(true);
} catch (e) {
  console.error((await text(join(scratch, 'error.log')).catch(() => '')).slice(-500));
  throw e;
} finally {
  await browser?.close();
  if (apache?.exitCode === null) {
    apache.kill();
    await closed;
  }
  await rm(scratch, { recursive: true, force: true });
}

async function exercise() {
  for (const scenario of [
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
  ]) {
    const page = await browser.newPage({
      ignoreHTTPSErrors: true,
      serviceWorkers: 'block',
      viewport: { width: { mobile: 390, tablet: 710, narrow: 320 }[scenario] ?? 1440, height: 700 },
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    let loads = 0;
    await page.route('**/*', (r) => {
      const url = new URL(r.request().url());
      if (url.origin === origin) return r.continue();
      if (
        url.href !==
        'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + config.client
      ) {
        errors.push(url.origin);
        return r.abort();
      }
      loads++;
      if (scenario === 'blocked') return r.abort();
      return r.fulfill({
        contentType: 'application/javascript',
        headers: { 'Access-Control-Allow-Origin': origin },
        body: `
       const fc=window.googlefc;
       window.adsbygoogle={push(){window.requests++;}};
       fc.showRevocationMessage=()=>window.revoked=true;
       fc.usstatesoptout={getInitialUsStatesOptOutStatus:()=>${scenario === 'us-optout' ? 3 : scenario === 'us-change' ? 2 : 1}};
       window.__gpp=(name,cb)=>{window.change=cb;cb({eventName:'listenerRegistered',pingData:{signalStatus:'ready'}},true)};
       window.__tcfapi=(name,version,cb)=>{
         window.respond=accepted=>cb({eventStatus:'useractioncomplete',cmpStatus:'loaded',gdprApplies:${scenario !== 'us-change'},
           vendor:{consents:{755:accepted}},purpose:{consents:{1:true,2:true,3:true,4:true,7:true,9:true,10:true}}},true);
       };
       const list=fc.callbackQueue;
       fc.callbackQueue={push(entry){Object.values(entry)[0]()}};
       list.forEach(e=>fc.callbackQueue.push(e));
     `,
      });
    });
    await page.addInitScript((gpc) => {
      window.requests = 0;
      Object.defineProperty(navigator, 'globalPrivacyControl', { value: gpc });
    }, scenario === 'gpc');
    await page.goto(origin + route + (scenario === 'fragment' ? '#private' : ''));
    const surface = page.locator('.agency-ad__surface');
    const height = await surface.evaluate((node) => node.offsetHeight);
    if (scenario !== 'narrow') await surface.scrollIntoViewIfNeeded();
    assert.equal(loads, ['gpc', 'fragment'].includes(scenario) ? 0 : 1, scenario);
    if (scenario === 'shutdown') await rename(permit, permit + '.hold');
    if (!['blocked', 'gpc', 'fragment', 'pending'].includes(scenario))
      await page.evaluate((allow) => window.respond(allow), scenario !== 'decline');
    if (['accept', 'mobile', 'tablet', 'withdraw', 'us-change', 'eu-withdraw'].includes(scenario)) {
      await page.waitForFunction(() => window.requests === 1);
      const ins = page.locator('ins.adsbygoogle');
      assert.equal(await ins.getAttribute('data-ad-slot'), config.slot);
      assert.equal(
        await ins.evaluate((n) => n.offsetWidth),
        { mobile: 320, tablet: 468 }[scenario] ?? 728,
      );
      if (scenario === 'withdraw') {
        await page.locator('[data-om-choices]').click();
        assert(await page.evaluate(() => window.revoked));
      }
      if (scenario === 'us-change')
        await page.evaluate(() => window.change({ eventName: 'sectionChange' }, true));
      if (scenario === 'eu-withdraw') await page.evaluate(() => window.respond(false));
      if (['withdraw', 'us-change', 'eu-withdraw'].includes(scenario))
        assert.equal(await ins.count(), 0);
      await page.evaluate(() => window.respond(true));
      assert.equal(await page.evaluate(() => window.requests), 1);
    } else {
      if (['shutdown', 'blocked', 'us-optout', 'decline'].includes(scenario))
        await page.waitForSelector('[data-om-state="stopped"]');
      assert.equal(await page.evaluate(() => window.requests), 0, scenario);
    }
    if (scenario === 'shutdown') await rename(permit + '.hold', permit);
    assert.equal(await surface.evaluate((node) => node.offsetHeight), height);
    assert.deepEqual(errors, []);
    await page.close();
    verified.push(scenario);
    console.log('Verified', scenario);
  }
}
