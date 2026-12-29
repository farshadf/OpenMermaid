import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect } from '@playwright/test';

// Independent of the build's URL projection: a correct source alone cannot
// distinguish two reviewed renderings of the same example.
export async function previewUrl(kind: 'template' | 'guide', slug: string, source: string) {
  const svg = await readFile(`public/examples/${kind}s/${slug}.svg`);
  const sourceDigest = createHash('sha256').update(source).digest('hex');
  expect(svg.toString()).toContain('source-sha256:' + sourceDigest);
  return '/editor-examples/' + createHash('sha256').update(svg).digest('hex') + '.svg';
}
