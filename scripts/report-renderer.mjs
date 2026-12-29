import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const reports = await Promise.all(
  ['chromium', 'chromium-slow'].map(async (suffix) =>
    JSON.parse(await readFile('reports/renderer-' + suffix + '.json', 'utf8')),
  ),
);
const [local, slow] = reports;
for (const report of reports) assert.equal(report.fallback.variant, 'missing');
assert.equal(local.manifestSha256, slow.manifestSha256);
assert.equal(local.version, slow.version);
assert.equal(local.commit, slow.commit);
assert.deepEqual(local.profile, { latencyMs: 0, mbps: 0 });
assert.deepEqual(slow.profile, { latencyMs: 100, mbps: 4 });
const summary = (samples, key) => {
  const values = samples.map((s) => s[key]).sort((a, b) => a - b);
  assert.equal(values.length, 5);
  assert(values.every(Number.isFinite));
  return values[2] + ' / ' + values[4];
};
console.log('Commit', local.commit, 'manifest', local.manifestSha256, 'Chromium', local.version);
console.log('Median / worst, milliseconds. JS bytes are gzip.');
for (const report of reports) {
  console.log(report.profile, 'Simulated unavailable family', report.fallback);
  for (const variant of ['full', 'split']) {
    const rows = report.results.filter((r) => r.variant === variant);
    console.log(
      variant,
      'warm flow/sequence/Gantt',
      ...['flowchart', 'sequence', 'gantt'].map((f) =>
        summary(
          rows.filter((s) => s.family === f),
          'warm',
        ),
      ),
    );
    const edits = rows.filter((r) => r.family === 'flowchart');
    console.log('complex', summary(edits, 'complex'), 'unknown', summary(edits, 'unknown'));
  }
}
console.log(
  '| Variant | Family | Bytes | Requests | Local live | Local task | Slow live | Slow task |',
);
console.log('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |');
for (const variant of ['full', 'split']) {
  for (const family of ['flowchart', 'sequence', 'gantt']) {
    const [normal, throttled] = reports.map((r) =>
      r.results.filter((s) => s.variant === variant && s.family === family),
    );
    const { gzip, requests } = normal[0];
    assert(
      [...normal, ...throttled].every((row) => row.gzip === gzip && row.requests === requests),
    );
    console.log(
      '| ' +
        [
          variant,
          family,
          gzip,
          requests,
          summary(normal, 'live'),
          summary(normal, 'taskMs'),
          summary(throttled, 'live'),
          summary(throttled, 'taskMs'),
        ].join(' | ') +
        ' |',
    );
  }
}
console.log('\n| Variant | Profile | To sequence | To Gantt | To flowchart | Total bytes |');
console.log('| --- | --- | ---: | ---: | ---: | ---: |');
for (const variant of ['full', 'split']) {
  for (const report of reports) {
    const rows = report.results.filter((r) => r.variant === variant && r.family === 'flowchart');
    assert(rows.every((r) => r.totalBytes === rows[0].totalBytes));
    console.log(
      '| ' +
        [
          variant,
          report === local ? 'local' : 'slow',
          ...['sequence', 'gantt', 'flowchart'].map((k) => summary(rows, 'switch_' + k)),
          rows[0].totalBytes,
        ].join(' | ') +
        ' |',
    );
  }
}
