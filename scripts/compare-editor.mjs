import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const release = process.argv.includes('--release');
const repair = process.argv.find((arg) => arg.startsWith('--reference-share='));
const [referencePath, candidatePath] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
assert(referencePath, 'Usage: node scripts/compare-editor.mjs reference.json [candidate.json]');
const read = async (path) => JSON.parse(await readFile(path, 'utf8'));
const reference = await read(referencePath);
const candidate = candidatePath ? await read(candidatePath) : undefined;
function checkSettings(other) {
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
    assert.deepEqual(other[key], reference[key], 'Incomparable ' + key);
  }
}
if (candidate) checkSettings(candidate);
const slowReplay = process.argv.find((arg) => arg.startsWith('--candidate-slow='));
if (slowReplay) {
  assert(candidate, 'A slow replay requires a candidate');
  const replay = await read(slowReplay.slice('--candidate-slow='.length));
  checkSettings(replay);
  assert.match(candidate.manifestSha256, /^[0-9a-f]{64}$/);
  assert.equal(replay.manifestSha256, candidate.manifestSha256, 'Candidate artifact changed');
  const fast = candidate.samples.filter((s) => s.profile !== 'slow');
  assert(release && fast.length === 240 && candidate.samples.length < 360);
  assert(
    candidate.samples.every((s) => !s.errors.length && s.outcome === 'ok'),
    'Do not replay over recorded failures',
  );
  assert.deepEqual(candidate.samples.slice(0, 240), fast);
  assert(replay.samples.length === 120 && replay.samples.every((s) => s.profile === 'slow'));
  const identity = ({ id, cache, run }) => [id, cache, run];
  const interrupted = candidate.samples.slice(240);
  assert.deepEqual(
    interrupted.map(identity),
    replay.samples.slice(0, interrupted.length).map(identity),
  );
  candidate.samples = [...fast, ...replay.samples];
  console.log('Candidate slow profile replayed:', replay.commit, replay.startedAt);
}
if (repair) {
  const replay = await read(repair.slice('--reference-share='.length));
  checkSettings(replay);
  assert.equal(replay.commit, reference.commit);
  assert.equal(replay.manifestSha256, reference.manifestSha256);
  const shares = reference.samples.filter((sample) => sample.id === 'share');
  const key = ({ profile, id, cache, run }) => [profile, id, cache, run].join('/');
  assert.deepEqual(replay.samples.map(key), shares.map(key), 'Replay must replace all share pairs');
  assert(
    shares.length > 0 && shares.every((s) => s.cache !== 'warm' || !s.requests.length),
    'Only replace legacy share samples without a warm document navigation',
  );
  assert(replay.samples.every((s) => s.requests.some((r) => r.asset === '/editor/')));
  const pairs = new Map(replay.samples.map((s) => [key(s), s]));
  reference.samples = reference.samples.map((s) => pairs.get(key(s)) ?? s);
  console.log('Reference share pairs replayed:', replay.startedAt, replay.samples.length);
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
if (release) {
  assert(next, 'Release comparison requires two reports');
  assert.equal(reference.repetitions, 5);
  assert.equal(reference.hideSvg, false);
  assert.equal(reference.rendererDelay, 0);
  assert.equal(reference.gzip, true);
  const expected = [];
  for (const profile of ['desktop', 'phone', 'slow']) {
    for (const id of [
      'flowchart',
      'sequence',
      'gantt',
      'guide',
      'new',
      'share',
      'complex',
      'recovery',
      'import',
      'library1',
      'library100',
      'library1000',
    ]) {
      for (const cache of ['cold', 'warm']) expected.push(groupKey({ profile, id, cache }));
    }
  }
  assert.deepEqual(Object.keys(base).sort(), expected.sort(), 'Missing release scenarios');
  for (const report of [reference, candidate]) {
    for (const { id, ms, outcome, requests } of report.samples) {
      assert(
        requests.some(({ asset }) => asset === '/editor/'),
        id + ': missing document navigation',
      );
      if (outcome !== 'ok') continue;
      const metrics = [
        'shell',
        'source',
        ...(id.startsWith('library') ? ['list'] : ['visible', 'live']),
      ];
      if (['flowchart', 'sequence', 'gantt'].includes(id)) metrics.push('edit', 'burst');
      if (id === 'import') metrics.push('import', 'export');
      if (id === 'recovery') metrics.push('recovery');
      for (const metric of metrics) {
        assert(Number.isFinite(ms[metric]) && ms[metric] >= 0, id + ': missing ' + metric);
      }
    }
  }
}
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
