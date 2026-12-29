import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { guides } from '../../data/guides.ts';
import { diagramTemplates } from '../../data/templates.ts';
import type { EditorExample } from '../../features/editor/launch';
import { MERMAID_VERSION } from '../documents/constants.ts';

// Build only. Do not ship guide prose or derive a URL from user input.
export const editorExamples: EditorExample[] = [
  ...diagramTemplates.map(({ slug, source, diagramType }) =>
    example('template', slug, diagramType, source),
  ),
  ...guides.map(({ slug, source, title }) => example('guide', slug, title, source)),
];

function example(
  kind: EditorExample['kind'],
  slug: string,
  title: string,
  source: string,
): EditorExample {
  const digest = createHash('sha256').update(source, 'utf8').digest('hex');
  return { kind, slug, title, source, digest };
}

export async function readExample(example: EditorExample): Promise<string> {
  const svg = await readFile(`public/examples/${example.kind}s/${example.slug}.svg`, 'utf8');
  if (
    !svg.startsWith(
      `<!-- OpenMermaid source-sha256:${example.digest} mermaid:${MERMAID_VERSION} -->`,
    )
  ) {
    throw new Error(`Stale diagram: ${example.slug}. Run pnpm examples:generate.`);
  }
  return svg;
}
