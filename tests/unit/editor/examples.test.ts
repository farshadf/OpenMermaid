import { expect, it } from 'vitest';
import { editorExamples, readExample } from '../../../src/lib/site/editor-examples';
import { resolveExample } from '../../../src/features/editor/launch';
import { diagramTemplates } from '../../../src/data/templates';
import { guides } from '../../../src/data/guides';

it('resolves every maintained example without prose, URL input or source transformations', async () => {
  const index: unknown = JSON.parse(JSON.stringify(editorExamples));
  expect(editorExamples).toHaveLength(diagramTemplates.length + guides.length);
  for (const entry of editorExamples) {
    const item = resolveExample(entry, index);
    expect(item).toEqual(entry);
    const original = (entry.kind === 'guide' ? guides : diagramTemplates).find(
      ({ slug }) => slug === entry.slug,
    );
    expect(item?.source).toBe(original?.source);
    expect(Object.keys(entry).sort()).toEqual(['digest', 'kind', 'slug', 'source', 'title']);
    await expect(readExample(entry)).resolves.toContain('<svg');
  }
});

it('rejects a stale static image at build time', async () => {
  const first = editorExamples[0];
  if (!first) throw new Error('No maintained examples.');
  await expect(readExample({ ...first, digest: '0'.repeat(64) })).rejects.toThrow('Stale diagram');
});
