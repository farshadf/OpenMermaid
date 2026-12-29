import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  catalogVersion,
  templateIds,
  parseCounts,
  parseMonths,
  csv,
  totals,
  proposal,
  validateDraft,
} from '../ops/live/insights.js';
const now = Date.parse('2026-12-01T00:00:00.000Z');
const counts = {
  schemaVersion: 1,
  catalogVersion,
  generatedAt: new Date(now).toISOString(),
  counts: { 'flowchart-starter': 20 },
};
test('catalogue guard follows the published collector schema', async () => {
  const catalog = JSON.parse(
    await readFile(new URL('../services/telemetry/catalog.json', import.meta.url), 'utf8'),
  );
  assert.equal(catalog.catalogVersion, catalogVersion);
  assert.deepEqual([...templateIds].sort(), catalog.templateIds.sort());
  assert.deepEqual(parseCounts(JSON.stringify(counts), now), counts);
  const invalid = [
    { eventId: 'not-aggregate' },
    { source: 'not-aggregate' },
    { catalogVersion: 'old' },
    { schemaVersion: 2 },
    { generatedAt: new Date(now + 1).toISOString() },
    { generatedAt: new Date(now - 48 * 3600000 - 1).toISOString() },
    { counts: { 'flowchart-starter': 19 } },
    { counts: { 'flowchart-starter': 21 } },
    { counts: { 'flowchart-starter': '20' } },
    { counts: { 'not-listed': 100 } },
    { counts: [] },
    { counts: null },
  ];
  for (const patch of invalid)
    assert.throws(() => parseCounts(JSON.stringify({ ...counts, ...patch }), now));
  assert.throws(() => parseCounts(' '.repeat(16400) + JSON.stringify(counts), now));
  assert.throws(() => parseCounts('corrupt', now));
});

const heading = 'month,currency,pageViews,impressions,clicks,earnings';
const parse = (lines) => parseMonths(heading + '\n' + lines, now);
test('monthly rows round trip, sort and weight RPM and CTR from totals', () => {
  const rows = parse('2026-08,USD,900,800,0,1.20\r\n2026-01,USD,100,200,10,1.10');
  assert.equal(rows[0].month, '2026-01');
  assert.deepEqual(parseMonths(csv(rows), now), rows);
  assert.deepEqual(totals(rows), {
    views: 1000,
    impressions: 1000,
    clicks: 10,
    revenue: 2.3,
    rpm: 2.3,
    ctr: 1,
  });
  const empty = totals(parse('2026-08,USD,0,0,0,0'));
  assert.equal(empty.rpm, null);
  assert.equal(empty.ctr, null);
});

test('reject malformed months, formula injection, user data, duplicates and mixed currencies', () => {
  const valid = '2026-08,USD,1,2,1,0';
  for (const line of [
    valid + ',user',
    valid + '\n' + valid,
    valid + '\n2026-09,CAD,1,2,1,0',
    '2026-08,USD,1,2,3,0',
    '2026-13,USD,1,2,1,0',
    '2027-01,USD,1,2,1,0',
    '2026-08,USD,=1,2,1,0',
    '2026-08,USD,1,2,1,0.001',
    '2026-08,USD,1,2,1,-3',
    '2026-08,USD,1,2,1,1e32',
  ])
    assert.throws(() => parse(line));
  assert.throws(() => parseMonths(valid, now));
});

test('proposals cannot enable serving or specify non-reviewed inventory', () => {
  const draft = { publisher: 'ca-pub-1234567890123456', slot: '1234567890', policy: 'both' };
  const result = proposal(draft);
  assert.equal(result.mode, 'off');
  assert.equal(result.requiresReview, true);
  assert.equal(result.proposedPlacement, 'content-stripe');
  assert.deepEqual(result.proposedRouteKinds, ['guide-detail', 'template-detail']);
  assert.equal(proposal({ ...draft, policy: 'off', slot: '' }).proposedPlacement, null);
  for (const patch of [
    { policy: 'editor' },
    { mode: 'agency' },
    { token: 'secret' },
    { slot: '' },
    { slot: '0' },
    { slot: 1234 },
    { publisher: 'ca-pub-0000000000000000' },
    { publisher: 'secret' },
    { slot: '123456789012345678901' },
  ]) {
    assert.throws(() => validateDraft({ ...draft, ...patch }));
  }
});
