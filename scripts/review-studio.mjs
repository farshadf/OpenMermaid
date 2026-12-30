// Build a private, portable review from one verified Chromium run. Never publish to dist.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { diagramTemplates } from '../src/data/templates.ts';
import { guides } from '../src/data/guides.ts';

const verify = async () => {
  execFileSync(process.execPath, ['scripts/dist-manifest.mjs', 'verify'], { stdio: 'inherit' });
  const bytes = await readFile('dist/openmermaid-artifact-manifest.json');
  const { buildProfile } = JSON.parse(bytes);
  assert.equal(buildProfile.adMode, 'off');
  assert.equal(buildProfile.telemetryMode, 'off');
  return createHash('sha256').update(bytes).digest('hex');
};

const manifest = await verify();
// Include the independent review questions, not just the generator's own claims.
const register = await readFile('docs/V3_TASK_REGISTER.md', 'utf8');
const tasks = new Map();
let batch;
for (const line of register.split('\n')) {
  if (line.startsWith('## ')) batch = /^## ([A-Z]\. .+)$/u.exec(line)?.[1];
  if (!batch || !line.startsWith('| `')) continue;
  const cells = line.split('|').map((cell) => cell.trim());
  assert.equal(cells.length, 6, 'Expected four task columns: ' + line);
  const [, id, distinction, , check] = cells;
  const slug = /^`([a-z0-9-]+)`$/u.exec(id)?.[1];
  assert(slug && distinction && check && !tasks.has(slug), 'Invalid or repeated task: ' + line);
  tasks.set(slug, { batch, distinction, check });
}
const guided = diagramTemplates.filter((item) => item.customizerId);
assert(guided.length > 0);
assert.deepEqual(
  new Set(tasks.keys()),
  new Set(guided.map((item) => item.slug)),
  'Update the guided task register',
);
await mkdir('output/playwright', { recursive: true });
const captures = await mkdtemp('output/playwright/studio-');
execFileSync(
  'pnpm',
  [
    'exec',
    'playwright',
    'test',
    '--project=chromium',
    '--workers=2',
    '--reporter=list',
    '--output=' + captures + '/results',
    'template-catalogue.spec.ts',
    'studio-operations.spec.ts',
    'studio-identity.spec.ts',
    'studio-business.spec.ts',
    'studio-delivery.spec.ts',
    '--grep',
    'recipe thumbnails match|renders, downloads, and saves the same customized example',
  ],
  {
    stdio: 'inherit',
    env: { ...process.env, OM_STUDIO_REVIEW_DIR: captures },
  },
);
assert.equal(await verify(), manifest, 'Build changed while capturing examples');

const escape = (text) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
async function image(slug, variant, alt) {
  const png = await readFile(captures + '/' + slug + '-' + variant + '.png');
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  return `<img alt="${escape(alt)}" src="data:image/png;base64,${png.toString('base64')}">`;
}

const links = [],
  sections = [];
for (const [id, task] of tasks) {
  const recipe = guided.find((item) => item.slug === id);
  const { slug, name, question, source, sourceDescription, relatedGuide } = recipe;
  assert.match(slug, /^[a-z0-9-]+$/u);
  const guide = guides.find((item) => item.slug === relatedGuide);
  assert(guide, 'Missing guide for ' + slug);
  const edit = JSON.parse(await readFile(captures + '/' + slug + '.json', 'utf8'));
  assert(edit.source && edit.source !== source && edit.outcome);
  if (links.at(-1)?.batch !== task.batch) links.push({ batch: task.batch, items: [] });
  links.at(-1).items.push(`<li><a href="#${slug}">${escape(name)}</a></li>`);
  sections.push(`<article id="${slug}">
    <a class="back" href="#index">All examples ↑</a>
    <small>${escape(task.batch)} · <code>${slug}</code> · ${escape(guide.title)}</small>
    <h2>${escape(question)}</h2>
    <p>${escape(task.distinction)}</p>
    <p class="check"><strong>Check separately:</strong> ${escape(task.check)}</p>
    <div class="pair">
      <section><h3>Starting diagram</h3>
      ${await image(slug, 'before', sourceDescription)}
      <p>${escape(sourceDescription)}</p><pre>${escape(source)}</pre></section>
      <section><h3>After the test edit</h3>
      ${await image(slug, 'after', edit.outcome)}
      <p>${escape(edit.outcome)}</p><pre>${escape(edit.source)}</pre></section>
    </div>
    <details><summary>Catalogue cards · light and dark</summary>
      <div class="pair">${await image(slug, 'light', name + ' in light mode')}${await image(slug, 'dark', name + ' in dark mode')}</div>
    </details>
  </article>`);
}
const output =
  'reports/v3-review/studio-' + manifest.slice(0, 16) + '-' + captures.slice(-6) + '.html';
await mkdir('reports/v3-review', { recursive: true });
await writeFile(
  output,
  `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Open Mermaid · Guided template review</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:92rem;padding:2rem;background:#f4f6fb;color:#0b1538;font:1rem/1.5 system-ui}
article,nav{background:white;padding:2rem;margin-bottom:1.5rem;border-radius:1rem}
h1,h2,h3,p{margin:.5rem 0 1rem}a,summary{color:#1742bf}summary{cursor:pointer;font-weight:600;padding:1rem 0}
.batches{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:1rem}
ol{padding-left:1.5rem}li{padding:.35rem}.check{background:#fff6de;padding:.75rem 1rem;border-inline-start:4px solid #986214}
section{min-width:0;display:grid;grid-row:span 4;grid-template-rows:subgrid}
.pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,26rem),1fr));column-gap:1.5rem}
img{max-width:100%;height:auto;margin:auto;border:1px solid #d4dbef}
pre{white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.6 monospace;padding:1rem;background:#eff3ff}
small,code{overflow-wrap:anywhere}.back{float:right}article:target{outline:2px solid #1742bf}
@media print{article{break-before:page}.back{display:none}}
</style></head><body><main>
<nav id="index"><h1>Guided template review</h1>
<p>${tasks.size} desktop comparisons · Chromium · Local checks, pending human review</p>
<p>Check the arrows, labels and source. Expand the cards to compare thumbnails. The test edit may not cover the separate check. Record your decision by slug and build in the V3 task register.</p>
<small>Build manifest SHA-256: <code>${manifest}</code></small>
<div class="batches">${links.map(({ batch, items }) => `<div><h2>${escape(batch)}</h2><ol>${items.join('')}</ol></div>`).join('')}</div></nav>
${sections.join('\n')}</main></body></html>`,
  { flag: 'wx' },
);
console.log(output);
