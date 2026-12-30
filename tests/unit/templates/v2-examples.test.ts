import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

import { diagramTemplates } from '../../../src/data/templates';
import { guides } from '../../../src/data/guides';
import { parseLaunch, resolveExample } from '../../../src/features/editor/launch';
import { editorExamples } from '../../../src/lib/site/editor-examples';
import inventory from '../../fixtures/v2-examples.json';

// Frozen at b6f212f. Review changes to old URLs and source separately from new additions.
it('retains every V2 template, guide, and legacy starter link in the reference set', () => {
  expect(new Set(inventory.map(({ launch }) => launch)).size).toBe(48);
  expect(inventory.filter(({ kind }) => kind === 'starter')).toHaveLength(34);
  expect(inventory.filter(({ kind }) => kind === 'recipe')).toHaveLength(6);
  expect(inventory.filter(({ kind }) => kind === 'guide')).toHaveLength(8);
});

it.each(inventory)('keeps the V2 example and launch contract for $slug', (row) => {
  const kind = row.kind === 'guide' ? 'guide' : 'template';
  const original = (kind === 'guide' ? guides : diagramTemplates).find(
    ({ slug }) => slug === row.slug,
  );
  if (!original) throw new Error('Missing V2 example: ' + row.slug);
  if ('kind' in original) {
    expect(original.kind).toBe(row.kind);
    expect(original.maturity).toBe(row.maturity);
  }
  expect(original.source.trimStart().split(/\s/u)[0]).toBe(row.directive);
  // V3 illustrates early success and exhaustion explicitly. Keep the V2 fixture frozen.
  const sourceDigest =
    row.slug === 'api-retry-recipe'
      ? '1040e91458380d7dae5aadb8607a1bcf4730ea3256da407e31da6de2162b2262'
      : row.digest;
  const svg = readFileSync(`public/examples/${kind}s/${row.slug}.svg`);
  // Only the daily tick interval may differ from the frozen Gantt source.
  // Automatic half-day ticks repeated each date and overlapped in the preview.
  let baselineSource = original.source;
  if (row.slug === 'gantt-starter') {
    expect(original.source).toContain('  axisFormat %b %d\n  tickInterval 1day\n');
    baselineSource = original.source.replace('  tickInterval 1day\n', '');
    expect(svg.toString().match(/Jul \d{2}/gu)).toEqual([
      'Jul 01',
      'Jul 02',
      'Jul 03',
      'Jul 04',
      'Jul 05',
      'Jul 06',
    ]);
  }
  expect(createHash('sha256').update(baselineSource).digest('hex')).toBe(sourceDigest);
  const imageDigest = createHash('sha256').update(svg).digest('hex');
  expect(row.launch).toBe('/editor/?' + kind + '=' + row.slug);
  if (row.kind === 'starter') expect(row.legacy).toBe(row.launch.replace(/-starter$/u, ''));
  for (const link of row.legacy ? [row.launch, row.legacy] : [row.launch]) {
    const request = parseLaunch(new URL(link, 'https://example.test'));
    if (request.kind !== kind) throw new Error('Broken launch: ' + link);
    expect(resolveExample(request, editorExamples)).toMatchObject({
      kind,
      slug: row.slug,
      digest: imageDigest,
      source: original.source,
    });
  }
});
