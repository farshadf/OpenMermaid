import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import { releaseJob } from './dashboard.mjs';
import { plan } from './ad-review.mjs';

const digest = (data) => createHash('sha256').update(data).digest('hex');
const text = (file) => readFile(file, 'utf8');
export async function prepare(id, slot) {
  const receipt = await releaseJob('verify-package', 'hostinger/' + id);
  const root = join('reports/hostinger', id, 'openmermaid.org');
  const homepage = await text(join(root, 'index.html'));
  assert(slot, 'Supply REVIEW_ADSENSE_SLOT');
  const config = plan(
    homepage.match(/name="google-adsense-account" content="([^"]+)"/u)?.[1],
    slot,
  );
  const css = (await text('src/components/advertising/AgencyAdSlot.astro'))
    .split('const advertisingStyles = `')[1]
    .split('`;')[0];
  const runtime = await text('ops/ads/runtime.js');
  const php = await text('ops/hostinger/stripe.php');
  const rules = await text(join(root, '.htaccess'));
  const inventory = JSON.parse(await text(join(root, '../package.json')));
  assert.equal(digest(await text(join(root, '../package.json'))), id);
  const check = (path, contents) =>
    assert.equal(
      digest(contents),
      inventory.files.find((f) => f.host === 'openmermaid.org' && f.path === path)?.sha256,
      path,
    );
  check('index.html', homepage);
  check('.htaccess', rules);
  const routes = {};
  for (const path of config.routes) {
    const html = await text(join(root, path, 'index.html'));
    check(path.slice(1) + 'index.html', html);
    const anchor = path.startsWith('/templates/')
      ? '<section aria-labelledby="errors-heading"'
      : '<section aria-labelledby="' + path.split('/')[2] + '-section-1"';
    assert.equal(html.split(anchor).length, 2, path);
    assert(!/data-ad-placement|adsbygoogle|@URL@|\bnonce=/iu.test(html));
    routes[path] = {
      anchor,
      hash: digest(html),
      scripts: html.match(/<script\b/giu).length,
      backup: Buffer.from(html).toString('base64'),
    };
  }
  const markup =
    '<style>' +
    css +
    '</style><aside class="agency-ad" aria-label="Advertisement" data-ad-placement="content-stripe"><p class="agency-ad__label">Advertisement</p><div class="agency-ad__surface"><ins data-om-stripe style="display:block;text-decoration:none"></ins></div></aside>';
  const bootstrap =
    '<script data-url="@URL@" data-release="@RELEASE@" data-client="' +
    config.client +
    '" data-slot="' +
    slot +
    '">' +
    runtime +
    '</script>';
  const match = config.routes.map((path) => path.slice(1)).join('|');
  const original = 'Header always set Referrer-Policy "no-referrer"';
  const cache = 'Header always set Cache-Control "public, max-age=0, must-revalidate"';
  assert(rules.includes(original) && rules.includes(cache));
  const active =
    rules
      .replace(
        original,
        '<FilesMatch "^(?!stripe\\.php$)">\n' + original + '\n' + cache + '\n</FilesMatch>',
      )
      .replace('\n' + cache + '\n<Files "404.html">', '\n<Files "404.html">') +
    '\nRewriteCond %{QUERY_STRING} ^$\nRewriteCond %{REQUEST_METHOD} ^(GET|HEAD)$\nRewriteRule ^(?:' +
    match +
    ')$ stripe.php [L]\n';
  assert.equal(active.split(cache).length, 2);
  const release = digest(JSON.stringify([id, config, markup, bootstrap, active, php]));
  const encoded = Buffer.from(JSON.stringify({ routes, markup, bootstrap, release })).toString(
    'base64',
  );
  const handler = php.replace('@CONFIG@', encoded);
  assert(Buffer.byteLength(handler) < 5 * 1024 * 1024);
  await mkdir('reports/stripes', { recursive: true });
  const folder = await mkdtemp('reports/stripes/review-');
  const save = (name, data) => writeFile(join(folder, name), data, { flag: 'wx' });
  await save('stripe.php', handler);
  await save('candidate.htaccess', active);
  await save('rollback.htaccess', rules);
  await save(
    'review.json',
    JSON.stringify(
      {
        release,
        receipt,
        config,
        files: {
          'stripe.php': digest(handler),
          'candidate.htaccess': digest(active),
          'rollback.htaccess': digest(rules),
        },
      },
      null,
      2,
    ),
  );
  return folder;
}
if (import.meta.main) console.log(await prepare(process.argv[2], process.env.REVIEW_ADSENSE_SLOT));
