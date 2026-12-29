import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const [referencePath, candidatePath] = process.argv.slice(2);
assert(referencePath, 'Usage: node scripts/compare-editor.mjs reference.json [candidate.json]');
const read = async (path) => JSON.parse(await readFile(path, 'utf8'));
const reference = await read(referencePath);
const candidate = candidatePath ? await read(candidatePath) : undefined;
if (candidate) {
  for (const key of [
    'browser',
    'availableCpus',
    'profiles',
    'fixtures',
    'gzip',
    'rendererDelay',
    'hideSvg',
    'repetitions',
  ]) {
    assert.deepEqual(candidate[key], reference[key], 'Incomparable ' + key);
  }
}
const metricNames = [
  'shell',
  'source',
  'image',
  'visible',
  'live',
  'manualAt',
  'explicit',
  'edit',
  'burst',
  'list',
  'recovery',
  'import',
  'export',
  'rendererGzip',
  'rendererNetworkMs',
  'load1',
];
const groupKey = (sample) => [sample.profile, sample.id, sample.cache].join(' / ');
const stats = (samples, name) => {
  const values = samples
    .filter((s) => s.outcome === 'ok' && !s.errors.length)
    .map((s) => {
      const runtime = s.requests.filter((r) => r.frame === 'renderer' && r.asset.endsWith('.js'));
      if (name === 'rendererGzip' || name === 'rendererNetworkMs') {
        if (!s.ms.live) return;
        return runtime.reduce(
          (sum, r) => sum + (name === 'rendererGzip' ? r.encodedBytes : r.durationMs),
          0,
        );
      }
      return name === 'load1' ? s.load1 : s.ms[name];
    })
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  if (!values.length) return;
  return {
    median: (values[Math.floor(values.length / 2)] + values[Math.ceil(values.length / 2) - 1]) / 2,
    worst: values.at(-1),
    n: values.length,
  };
};
const show = (value) => (value ? [value.median, value.worst, value.n].join(' / ') : '—');
const groups = (report) => Object.groupBy(report.samples, groupKey);
const base = groups(reference);
const next = candidate && groups(candidate);
if (next) {
  assert(reference.samples.length && candidate.samples.length, 'Empty benchmark report');
  assert(reference.repetitions > 0, 'Empty repeat set');
  for (const [report, label] of [
    [reference, 'reference'],
    [candidate, 'candidate'],
  ]) {
    if (
      report.samples.some(
        (s) =>
          s.errors.length ||
          (s.outcome !== 'ok' &&
            !(label === 'reference' && s.id === 'guide' && s.outcome === 'wrong-example')),
      )
    ) {
      process.exitCode = 1;
    }
  }
  assert.deepEqual(Object.keys(base).sort(), Object.keys(next).sort(), 'Scenario matrix mismatch');
  for (const [key, group] of Object.entries(base)) {
    const runs = Array.from({ length: reference.repetitions }, (_, index) => index + 1);
    for (const batch of [group, next[key]]) {
      assert.deepEqual(
        batch.map((sample) => sample.run),
        runs,
        'Incomplete repeat set: ' + key,
      );
    }
  }
}
for (const report of [reference, candidate].filter(Boolean)) {
  const problems = report.samples.filter((s) => s.errors.length || s.outcome !== 'ok');
  console.log(
    'Commit',
    report.commit,
    'manifest',
    report.manifestSha256,
    'Chromium',
    report.browser,
    'samples',
    report.samples.length,
    'non-successes',
    problems.length,
  );
  for (const [name, items] of Object.entries(
    Object.groupBy(problems, (s) => [groupKey(s), s.outcome, s.stage].filter(Boolean).join(' / ')),
  ))
    console.log('-', name, items.length);
}
console.log(
  '\n| Profile / case / cache | Metric | Reference median / worst / n | Candidate median / worst / n | Median delta |',
);
console.log('|---|---|---:|---:|---:|');
for (const [key, group] of Object.entries(base)) {
  for (const metric of metricNames) {
    const before = stats(group, metric);
    const after = next && stats(next[key], metric);
    if (!before && !after) continue;
    const delta = before && after ? Number((after.median - before.median).toFixed(2)) : '—';
    console.log('| ' + [key, metric, show(before), show(after), delta].join(' | ') + ' |');
  }
}
