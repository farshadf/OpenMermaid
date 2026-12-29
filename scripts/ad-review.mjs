import {
  approvedDetailPaths,
  ADVERTISING_POLICY_VERSION,
  sellerRelationship,
} from '../src/lib/advertising/contracts.ts';
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

export function plan(client, slot) {
  assert.match(client, /^ca-pub-\d{16}$/u);
  assert.notEqual(client, 'ca-pub-1234567890123456');
  if (slot !== undefined) {
    assert.match(slot, /^[1-9]\d{0,19}$/u);
    assert.notEqual(slot, '1234567890');
  }
  return {
    policy: ADVERTISING_POLICY_VERSION,
    serving: false,
    client,
    slot: slot ?? null,
    unit: 'Open Mermaid · Content stripe · v1',
    type: 'Display · responsive · horizontal',
    origin: 'https://openmermaid.org',
    placement: 'content-stripe',
    maximumPerPage: 1,
    autoAds: false,
    refresh: false,
    sizes: ['320x100', '468x60', '728x90'],
    routes: approvedDetailPaths,
    cmp: 'Google Privacy & messaging',
    checklist: [
      'Site approved',
      'Manual unit ID confirmed',
      'Seller record matches account',
      'Regional messages and privacy notice reviewed',
      'Revocation and US opt-out verified',
      'Nonce and vendor network review',
      'Live performance and rollback verification',
      'Explicit activation approval',
    ],
  };
}

if (import.meta.main) {
  const html = await readFile('dist/index.html', 'utf8');
  const id = html.match(/name="google-adsense-account" content="([^"]+)"/u)?.[1];
  const config = plan(id, process.env.REVIEW_ADSENSE_SLOT);
  const root = 'reports/ad-review';
  await mkdir(root, { recursive: true });
  const save = (file, value) => writeFile(join(root, file), value);
  await save('inventory.json', JSON.stringify(config, null, 2) + '\n');
  await save(
    'ads.txt.draft',
    'google.com, ' + id.slice(3) + ', ' + sellerRelationship + ', f08c47fec0942fa0\n',
  );
  await save(
    'unit.html.txt',
    '<!-- Inert review fragment. No loader. Never upload directly. -->\n' +
      '<aside aria-label="Advertisement" class="agency-ad"><p class="agency-ad__label">Advertisement</p>' +
      '<div class="agency-ad__surface"><ins class="adsbygoogle" style="display:block" data-ad-client="' +
      id +
      '" data-ad-slot="' +
      (config.slot ?? 'ACCOUNT_UNIT_REQUIRED') +
      '"></ins></div></aside>\n',
  );
  const source = await readFile('src/components/advertising/AgencyAdSlot.astro', 'utf8');
  const css = source.split('const advertisingStyles = `')[1].split('`;')[0];
  await save('stripe.css', css.trim() + '\n');
  await save('adsense-report.csv', 'month,currency,pageViews,impressions,clicks,earnings\n');
  await copyFile('ops/ads/choices.mjs', join(root, 'choices.mjs'));
  await copyFile('docs/ADS_REVIEW.md', join(root, 'README.md'));
  console.log('Private review only:', root, config.routes.length, 'routes');
}
