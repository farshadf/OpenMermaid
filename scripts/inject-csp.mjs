import { isApprovedDetail, simulatedProviderOrigin } from '../src/lib/advertising/contracts.ts';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

const dist = new URL('../dist/', import.meta.url);
const telemetryMode = process.env.PUBLIC_TELEMETRY_MODE ?? 'off';
const adMode = process.env.PUBLIC_AD_MODE ?? 'off';
if (!['off', 'aggregate'].includes(telemetryMode)) {
  throw new Error('PUBLIC_TELEMETRY_MODE must be either "off" or "aggregate".');
}
if (!['off', 'placeholder', 'agency'].includes(adMode)) {
  throw new Error('PUBLIC_AD_MODE must be "off", "placeholder", or "agency".');
}

async function htmlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const resolved = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await htmlFiles(resolved)));
    else if (entry.name.endsWith('.html')) files.push(resolved);
  }
  return files;
}

function scriptHashes(html) {
  const hashes = new Set();
  const inlineScript = /<script\b([^>]*)>([\s\S]*?)<\/script>/giu;
  for (const match of html.matchAll(inlineScript)) {
    const attributes = match[1] ?? '';
    const contents = match[2] ?? '';
    if (/\bsrc\s*=/iu.test(attributes) || contents.length === 0) continue;
    const digest = createHash('sha256').update(contents, 'utf8').digest('base64');
    hashes.add(`'sha256-${digest}'`);
  }
  return [...hashes];
}

function policyFor(html, relative) {
  const hashes = scriptHashes(html);
  if (relative === 'renderer/index.html') {
    return [
      "default-src 'none'",
      `script-src 'strict-dynamic' ${hashes.join(' ')}`.trim(),
      "script-src-attr 'none'",
      "style-src 'unsafe-inline'",
      "style-src-elem 'unsafe-inline'",
      "style-src-attr 'unsafe-inline'",
      'img-src data: blob:',
      "font-src 'none'",
      "connect-src 'none'",
      "frame-src 'none'",
      "worker-src 'none'",
      "media-src 'none'",
      "object-src 'none'",
      "manifest-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
    ].join('; ');
  }
  if (
    adMode === 'agency' &&
    isApprovedDetail('/' + relative.replace(/index\.html$/u, '')) &&
    html.includes('data-ad-provider="google-adsense"') &&
    html.includes('data-ad-placement="content-stripe"')
  ) {
    return [
      "default-src 'none'",
      `script-src ${hashes.join(' ')} ${simulatedProviderOrigin}/consent.js ${simulatedProviderOrigin}/unit.js`,
      "script-src-attr 'none'",
      "style-src 'self' 'unsafe-inline'",
      "style-src-elem 'self' 'unsafe-inline'",
      "style-src-attr 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'none'",
      "connect-src 'none'",
      "frame-src 'none'",
      "worker-src 'none'",
      "media-src 'none'",
      "object-src 'none'",
      "manifest-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
    ].join('; ');
  }
  const telemetryConnectionAllowed =
    telemetryMode === 'aggregate' &&
    (relative === 'editor/index.html' || relative === 'templates/index.html');
  return [
    "default-src 'none'",
    `script-src 'self' ${hashes.join(' ')}`.trim(),
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    "style-src-elem 'self' 'unsafe-inline'",
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'none'",
    telemetryConnectionAllowed ? "connect-src 'self'" : "connect-src 'none'",
    "frame-src 'self'",
    "worker-src 'none'",
    "media-src 'none'",
    "object-src 'none'",
    "manifest-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
}

// Astro serves a stable development endpoint. Only publish content-addressed
// bytes, and resolve the loader's local reference before deriving the policy.
async function fingerprintRuntime(html) {
  const marker = 'data-runtime="/renderer/runtime.js"';
  if (!html.includes(marker)) throw new Error('Renderer bootstrap path missing.');
  const source = new URL('renderer/runtime.js', dist);
  const hash = createHash('sha256')
    .update(await readFile(source))
    .digest('hex');
  const target = 'renderer/assets/runtime.' + hash + '.js';
  await mkdir(new URL('renderer/assets/', dist), { recursive: true });
  await rename(source, new URL(target, dist));
  return html.replace(marker, 'data-runtime="/' + target + '"');
}

let updated = 0;
// Astro adds blocking links even for styles used exclusively by dynamic imports.
// Leave the link alone unless the matching Vite loader owns this exact asset.
async function deferStudioStyles(html, relative) {
  const editor = relative === 'editor/index.html';
  if (!editor && relative !== 'templates/index.html') return html;
  const loaders = new Map([
    ['diagram-finder', editor ? 'TemplateDialog' : 'template-catalogue'],
    ['TemplateDialog', 'EditorApp'],
    ['GuidedSession', 'customizers'],
  ]);
  const assets = new URL('_assets/', dist);
  const names = await readdir(assets);
  const link = /<link rel="stylesheet" href="\/(_assets\/([\w-]+)\.[\w-]+\.css)">/gu;
  for (const [tag, asset, name] of html.matchAll(link)) {
    const owner = loaders.get(name);
    if (!owner || (!editor && name !== 'diagram-finder')) continue;
    const chunk = names.find((file) => file.startsWith(owner + '.') && file.endsWith('.js'));
    if (chunk && (await readFile(new URL(chunk, assets), 'utf8')).includes('"' + asset + '"')) {
      html = html.replace(tag, '');
    }
  }
  return html;
}

for (const file of await htmlFiles(dist.pathname)) {
  let html = await readFile(file, 'utf8');
  if (/http-equiv=["']Content-Security-Policy["']/iu.test(html)) continue;
  const relative = path.relative(dist.pathname, file);
  if (relative === 'renderer/index.html') html = await fingerprintRuntime(html);
  html = await deferStudioStyles(html, relative);
  const headEnd = html.indexOf('</head>');
  if (headEnd < 0) throw new Error(`${relative} has no closing head tag.`);
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policyFor(html, relative)}">`;
  html = `${html.slice(0, headEnd)}${meta}${html.slice(headEnd)}`;
  await writeFile(file, html, 'utf8');
  updated += 1;
}

console.log(`Injected build-derived CSP into ${String(updated)} HTML files.`);
