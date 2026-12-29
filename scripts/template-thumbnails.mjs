import { chromium } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { diagramTemplates } from '../src/data/templates.ts';
import { MERMAID_VERSION } from '../src/lib/documents/constants.ts';

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const folder = 'public/_assets';
await mkdir(folder, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const index = {};
  for (const { slug, source } of diagramTemplates) {
    const svg = await readFile('public/examples/templates/' + slug + '.svg', 'utf8');
    const id = digest(source);
    if (
      !svg.startsWith(
        '<!-- OpenMermaid source-sha256:' + id + ' mermaid:' + MERMAID_VERSION + ' -->',
      )
    )
      throw Error('Stale SVG: ' + slug);
    const url = await page.evaluate(async (svg) => {
      const image = new Image();
      const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      try {
        image.src = url;
        await image.decode();
        const canvas = document.createElement('canvas');
        const view = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement.viewBox
          .baseVal;
        const width = view.width || image.naturalWidth;
        const height = view.height || image.naturalHeight;
        const scale = Math.min(480 / width, 270 / height);
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/webp', 0.84);
      } finally {
        URL.revokeObjectURL(url);
      }
    }, svg);
    if (!url.startsWith('data:image/webp;base64,')) throw Error('Cannot encode ' + slug);
    const bytes = Buffer.from(url.split(',')[1], 'base64');
    index[slug] = { source: id, svg: digest(svg), thumbnail: digest(bytes) };
    await writeFile(folder + '/thumb-' + digest(bytes).slice(0, 24) + '.webp', bytes);
  }
  await writeFile('src/data/thumbnail-digests.json', JSON.stringify(index, null, 2) + '\n');
} finally {
  await browser.close();
}
