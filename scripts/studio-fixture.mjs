import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const size = (bytes) => ({ raw: Buffer.byteLength(bytes), gzip: gzipSync(bytes).length });

// Give repeated examples different URLs so caching cannot hide initial image work.
// The fixtures and picker override exist only in the benchmark server's memory.
export async function studioFixture(manifest, requestedEntries) {
  const htmlPath = 'templates/index.html';
  const chunks = manifest.files.filter(({ path }) =>
    /^_assets\/template-catalog\.[\w-]+\.js$/u.test(path),
  );
  assert.equal(chunks.length, 1);
  const chunk = chunks[0];
  const module = await import(new URL('../dist/' + chunk.path, import.meta.url));
  const exports = Object.entries(module);
  assert.equal(exports.length, 1);
  const [[binding, { pickerItems }]] = exports;
  assert.match(binding, /^[a-zA-Z_$][\w$]*$/u);
  const items = [...pickerItems];
  const originals = items.length;
  const entries = requestedEntries ?? originals;
  const source = await readFile('dist/' + htmlPath, 'utf8');
  const dom = new JSDOM(source);
  const cards = [...dom.window.document.querySelectorAll('[data-template-card]')];
  assert.equal(cards.length, originals);
  assert(originals > 0 && entries >= originals);
  const experiments = new Map();
  const illustrations = new Map();
  let imageBytes = 0;
  for (let i = originals; i < entries; i++) {
    const original = cards[i % originals];
    const row = pickerItems.find((item) => item.slug === original.dataset.slug);
    assert(row);
    const slug = row.slug + '-sample-' + i;
    const card = original.cloneNode(true);
    card.dataset.slug = slug;
    card.dataset.rank = String(i + 1);
    const src = '/examples/templates/' + slug + '.svg';
    const image = '/editor-examples/' + digest(slug) + '.svg';
    const thumb = '/_assets/thumb-' + digest(slug).slice(0, 24) + '.webp';
    const thumbnail = await readFile('dist' + row.thumbnail);
    experiments.set(thumb, thumbnail);
    card.querySelector('img').setAttribute('srcset', thumb + ' 1x');
    imageBytes += thumbnail.length;
    if (!illustrations.has(row.slug)) {
      illustrations.set(row.slug, await readFile('dist' + row.image));
    }
    const svg = illustrations.get(row.slug);
    experiments.set(src, svg);
    experiments.set(image, svg);
    imageBytes += svg.length * 2;
    card.querySelector('img').setAttribute('src', src);
    original.parentElement.append(card);
    items.push({ ...row, slug, image, thumbnail: thumb, recommendedRank: i + 1 });
  }
  const html = entries === originals ? source : dom.serialize();
  dom.window.close();
  const picker =
    entries === originals
      ? await readFile('dist/' + chunk.path)
      : 'export const ' + binding + '={pickerItems:' + JSON.stringify(items) + '};';
  if (entries !== originals) {
    experiments.set('/templates/', html);
    experiments.set('/' + chunk.path, picker);
  }

  const counts = Object.fromEntries(items.map(({ slug }) => [slug, 1_000_000_000]));
  assert.equal(Object.keys(counts).length, entries);
  const snapshot = JSON.stringify({
    schemaVersion: 1,
    catalogVersion: manifest.buildProfile.telemetryCatalogVersion,
    generatedAt: '9999-12-31T23:59:59.999Z',
    counts,
  });
  const maxCountsBytes = Buffer.byteLength(snapshot);
  assert(maxCountsBytes <= 16_384, 'Synthetic counts exceed the collector budget');
  const catalogue = size(html);
  const pickerIndex = size(picker);
  const simulatedBytes =
    manifest.totalBytes -
    Buffer.byteLength(source) -
    chunk.bytes +
    catalogue.raw +
    pickerIndex.raw +
    imageBytes;
  return {
    entries,
    originals,
    thumbnails: new Map(items.map((item) => [item.slug, item.thumbnail])),
    experiments,
    sizes: {
      actualArtifactBytes: manifest.totalBytes,
      simulatedBytes,
      catalogue,
      pickerIndex,
      maxCountsBytes,
    },
  };
}
