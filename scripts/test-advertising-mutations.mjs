import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

assert.equal(process.env.PUBLIC_AD_MODE, 'agency');
const root = await mkdtemp(join(tmpdir(), 'openmermaid-mutation-'));
const verify = () =>
  spawnSync(
    process.execPath,
    ['scripts/check-advertising-build.mjs', pathToFileURL(root + '/').href],
    { encoding: 'utf8' },
  );
try {
  await cp('dist', root, { recursive: true });
  assert.equal(verify().status, 0);
  const guide = 'guides/flowcharts/index.html';
  const manifest = 'openmermaid-advertising-manifest.json';
  for (const [file, needle, replacement] of [
    [guide, 'data-ad-placement=', 'data-invalid='],
    [guide, 'data-ad-placement=', 'data-ad-placement="content-stripe" data-ad-placement='],
    [guide, 'data-ad-slot="', 'data-ad-slot="0'],
    [guide, 'strict-origin-when-cross-origin', 'no-referrer'],
    ['editor/index.html', '<head>', '<head><meta name="google-adsense-account" content="bad">'],
    ['editor/index.html', '<head>', '<head><div data-ad-placement="content-stripe"></div>'],
    [manifest, '"accountHash": "', '"accountHash": "0'],
    [manifest, 'https://app.openmermaid.test', 'https://openmermaid.test'],
    [manifest, 'guides/flowcharts/index.html', 'unknown.html'],
    ['ads.txt', 'DIRECT', 'RESELLER'],
    ['_headers', 'strict-origin-when-cross-origin', 'no-referrer'],
  ]) {
    const target = join(root, file);
    const original = await readFile(target, 'utf8');
    assert.ok(original.includes(needle), file + ': missing mutation target ' + needle);
    await writeFile(target, original.replace(needle, replacement));
    const result = verify();
    assert.equal(result.status, 1, file + ': mutation accepted ' + needle);
    assert.match(result.stderr, /Advertising build contract failed/u);
    await writeFile(target, original);
  }
  console.log('Advertising mutation checks passed.');
} finally {
  await rm(root, { recursive: true, force: true });
}
