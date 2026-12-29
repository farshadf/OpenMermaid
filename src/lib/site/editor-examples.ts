import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { guides } from '../../data/guides.ts';
import thumbnails from '../../data/thumbnail-digests.json' with { type: 'json' };
import { diagramTemplates } from '../../data/templates.ts';
import { validateTemplateCatalogue } from '../../data/template-validation.ts';
import { describeTemplate } from '../templates/discovery.ts';
import type { EditorExample } from '../../features/editor/launch';
import { MERMAID_VERSION } from '../documents/constants.ts';

validateTemplateCatalogue(diagramTemplates, guides);

// Build only. Do not ship guide prose or derive a URL from user input.
const templates = diagramTemplates.map((template) => {
  const { slug, source, diagramType, name, kind } = template;
  return {
    template,
    preview: example('template', slug, kind === 'recipe' ? name : diagramType, source),
  };
});

export const editorExamples: EditorExample[] = [
  ...templates.map(({ preview }) => preview),
  ...guides.map(({ slug, source, title }) => example('guide', slug, title, source)),
];

const thumbnailIndex = new Map(Object.entries(thumbnails));
export function thumbnailPath(slug: string) {
  const entry = thumbnailIndex.get(slug);
  // Preview must still start to generate the first thumbnail for a new slug.
  return entry
    ? '/_assets/thumb-' + entry.thumbnail.slice(0, 24) + '.webp'
    : '/examples/templates/' + slug + '.svg';
}

export const pickerItems = templates
  .map(({ template, preview }) => ({
    ...describeTemplate(template),
    thumbnail: thumbnailPath(template.slug),
    image: '/editor-examples/' + preview.digest + '.svg',
  }))
  .sort((a, b) => a.recommendedRank - b.recommendedRank);

function example(
  kind: EditorExample['kind'],
  slug: string,
  title: string,
  source: string,
): EditorExample {
  // Preview loads this config before generating new examples. A missing SVG
  // can bootstrap preview, but readExample requires its bytes at build time.
  const path = `public/examples/${kind}s/${slug}.svg`;
  const digest = existsSync(path)
    ? createHash('sha256').update(readFileSync(path)).digest('hex')
    : '';
  return { kind, slug, title, source, digest };
}

export async function readExample(example: EditorExample): Promise<string> {
  const svg = await readFile(`public/examples/${example.kind}s/${example.slug}.svg`, 'utf8');
  const sourceDigest = createHash('sha256').update(example.source).digest('hex');
  if (
    createHash('sha256').update(svg).digest('hex') !== example.digest ||
    !svg.startsWith(`<!-- OpenMermaid source-sha256:${sourceDigest} mermaid:${MERMAID_VERSION} -->`)
  ) {
    throw new Error(`Stale diagram: ${example.slug}. Run pnpm examples:generate.`);
  }
  if (example.kind === 'template') {
    const entry = thumbnailIndex.get(example.slug);
    if (
      entry?.source !== sourceDigest ||
      entry.svg !== example.digest ||
      entry.thumbnail !==
        createHash('sha256')
          .update(await readFile('public' + thumbnailPath(example.slug)))
          .digest('hex')
    ) {
      throw new Error('Stale thumbnail for ' + example.slug + '. Run pnpm examples:generate.');
    }
  }
  return svg;
}
