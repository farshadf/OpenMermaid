import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

import { guides } from '../src/data/guides.ts';
import { diagramTemplates } from '../src/data/templates.ts';

const workspace = resolve(import.meta.dirname, '..');
const examples = [
  ...diagramTemplates.map((template) => ({
    relativePath: `public/examples/templates/${template.slug}.svg`,
    source: template.source,
  })),
  ...guides.map((guide) => ({
    relativePath: `public/examples/guides/${guide.slug}.svg`,
    source: guide.source,
  })),
];

function sourceDigest(source) {
  return createHash('sha256').update(source, 'utf8').digest('hex');
}

const editorAssets = new Map();
for (const example of examples) {
  const contents = await readFile(resolve(workspace, example.relativePath), 'utf8');
  const expectedHeader = `<!-- OpenMermaid source-sha256:${sourceDigest(example.source)} mermaid:11.16.0 -->`;
  if (!contents.startsWith(expectedHeader)) {
    throw new Error(`${example.relativePath} is stale; run pnpm examples:generate.`);
  }
  if (process.argv.includes('--built')) {
    const published = await readFile(
      resolve(workspace, 'dist', example.relativePath.slice('public/'.length)),
      'utf8',
    );
    if (published !== contents) throw new Error(`Published asset differs: ${example.relativePath}`);
  }
  const name = `${sourceDigest(example.source)}.svg`;
  if (!editorAssets.has(name)) editorAssets.set(name, contents);
  if (!/<svg\b/iu.test(contents) || !/<\/svg>/iu.test(contents)) {
    throw new Error(`${example.relativePath} is not a complete SVG example.`);
  }
  if (
    /<(?:script|iframe|object|embed|image|foreignObject)\b|\son[a-z]+\s*=|(?:href|src)\s*=\s*["']https?:|url\([^)]*https?:|@import/iu.test(
      contents,
    )
  ) {
    throw new Error(`${example.relativePath} contains executable or external-resource markup.`);
  }
}

if (process.argv.includes('--built')) {
  const dir = resolve(workspace, 'dist/editor-examples');
  const entries = await readdir(dir);
  if (entries.length !== editorAssets.size) throw new Error('Unexpected editor example count.');
  for (const name of entries) {
    if ((await readFile(resolve(dir, name), 'utf8')) !== editorAssets.get(name)) {
      throw new Error(`Unreviewed or mismatched editor example: ${name}`);
    }
  }
}

console.log(`Static Mermaid examples are current (${String(examples.length)} files).`);
