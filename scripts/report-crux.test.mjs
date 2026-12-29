import assert from 'node:assert/strict';
import { test } from 'node:test';
import { collectFieldReport } from './report-crux.mjs';

const config = { PUBLIC_SITE_URL: 'https://public.example', CRUX_API_KEY: 'test-only-key' };

test('field reports distinguish hostnames, route-level data and missing observations', async (t) => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (_, { body }) => {
    const query = JSON.parse(body);
    requests.push(query);
    if (query.url?.includes('/templates/')) return new Response(null, { status: 404 });
    const latest = query.formFactor === 'DESKTOP' ? null : '0.02';
    return Response.json({
      record: {
        collectionPeriods: [
          { lastDate: { year: 2026, month: 3, day: 25 } },
          { lastDate: { year: 2026, month: 4, day: 1 } },
        ],
        metrics: { cumulative_layout_shift: { percentilesTimeseries: { p75s: [0.3, latest] } } },
      },
    });
  });
  const report = await collectFieldReport({
    ...config,
    PUBLIC_EDITOR_ORIGIN: 'https://edit.example',
  });
  assert.equal(requests.length, 12);
  for (const formFactor of ['PHONE', 'DESKTOP']) {
    for (const identifier of [
      { origin: 'https://public.example' },
      { origin: 'https://edit.example' },
      { url: 'https://edit.example/editor/' },
      { url: 'https://public.example/guides/flowcharts/' },
      { url: 'https://public.example/templates/gantt-starter/' },
      { url: 'https://public.example/templates/architecture-starter/' },
    ]) {
      assert.deepEqual(
        requests.find(
          (q) =>
            q.formFactor === formFactor &&
            (q.url ?? q.origin) === (identifier.url ?? identifier.origin),
        ),
        { ...identifier, formFactor, collectionPeriodCount: 40 },
      );
    }
  }
  assert.ok(!JSON.stringify(report).includes(config.CRUX_API_KEY));
  for (const row of report.results) {
    if (row.formFactor === 'DESKTOP' || row.url?.includes('/templates/')) {
      assert.equal(row.status, 'unavailable');
    } else {
      assert.equal(row.status, 'partial');
      assert.deepEqual(row.metrics, [{ name: 'CLS', value: 0.02, passes: true }]);
    }
  }
  requests.length = 0;
  await collectFieldReport(config);
  assert.equal(requests.length, 10);
  assert.equal(requests.filter((q) => q.url === 'https://public.example/editor/').length, 2);
  requests.length = 0;
  await assert.rejects(
    collectFieldReport({ ...config, PUBLIC_EDITOR_ORIGIN: 'https://edit.example/#v1:secret' }),
    /PUBLIC_EDITOR_ORIGIN/u,
  );
  assert.equal((await collectFieldReport({})).status, 'not-configured');
  assert.equal(requests.length, 0);
});

test('field reports reject misaligned series and invalid measurements instead of reusing earlier values', async (t) => {
  const periods = [
    { lastDate: { year: 2026, month: 3, day: 25 } },
    { lastDate: { year: 2026, month: 4, day: 1 } },
  ];
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      record: {
        collectionPeriods: periods,
        metrics: {
          largest_contentful_paint: { percentilesTimeseries: { p75s: [1200] } },
          cumulative_layout_shift: { percentilesTimeseries: { p75s: ['0.1', '-1'] } },
          interaction_to_next_paint: { percentilesTimeseries: { p75s: [150, 201] } },
        },
      },
    }),
  );
  const { results } = await collectFieldReport(config);
  assert.equal(results.length, 10);
  for (const row of results) {
    assert.equal(row.status, 'partial');
    assert.deepEqual(row.latestPeriod, periods[1]);
    assert.deepEqual(row.metrics, [{ name: 'INP', value: 201, passes: false }]);
  }
});
