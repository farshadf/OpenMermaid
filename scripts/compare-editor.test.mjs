import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

test('release comparison only replaces an interrupted slow profile on the same artifact', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'editor-replay-'));
  t.after(() => rm(root, { recursive: true }));
  const settings = {
    repetitions: 5,
    manifestSha256: 'a'.repeat(64),
    gzip: true,
    hideSvg: false,
    rendererDelay: 0,
  };
  const samples = [];
  for (const profile of ['phone', 'desktop', 'slow']) {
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
      for (let run = 1; run <= 5; run++) {
        for (const cache of ['cold', 'warm']) {
          samples.push({
            profile,
            id,
            run,
            cache,
            outcome: 'ok',
            errors: [],
            requests: [{ asset: '/editor/' }],
            ms: {
              shell: 1,
              source: 1,
              visible: 1,
              live: 2,
              list: 1,
              edit: 1,
              burst: 1,
              recovery: 1,
              import: 1,
              export: 1,
            },
          });
        }
      }
    }
  }
  const save = (name, data) =>
    writeFile(join(root, name), JSON.stringify({ ...settings, ...data }));
  await save('reference', { samples });
  const candidate = { samples: samples.slice(0, 262) };
  const replay = { samples: samples.slice(240) };
  async function compare(base, slow, failure) {
    await save('candidate', base);
    await save('slow', slow);
    const result = spawnSync(
      process.execPath,
      [
        'scripts/compare-editor.mjs',
        join(root, 'reference'),
        join(root, 'candidate'),
        '--release',
        '--candidate-slow=' + join(root, 'slow'),
      ],
      { encoding: 'utf8' },
    );
    if (failure) {
      assert.equal(result.status, 1);
      assert.match(result.stderr, failure);
    } else {
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /samples 360 non-successes 0/);
    }
  }
  await compare(candidate, replay);
  await compare(candidate, { ...replay, manifestSha256: 'b'.repeat(64) }, /artifact changed/);
  await compare(candidate, { samples: replay.samples.slice(2) }, /AssertionError/);
  await compare({ samples }, replay, /AssertionError/);
  await compare(candidate, { samples: replay.samples.toReversed() }, /AssertionError/);
  candidate.samples.at(-1).outcome = 'timeout';
  await compare(candidate, replay, /recorded failures/);
});
