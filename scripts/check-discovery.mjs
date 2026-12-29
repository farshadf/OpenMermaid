import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { diagramTemplates } from '../src/data/templates.ts';

const dist = new URL('../dist/', import.meta.url);
const read = (path) => readFile(new URL(path, dist), 'utf8');
const origin = new URL(process.env.PUBLIC_SITE_URL ?? 'https://openmermaid.example').origin;
const editor = new URL('/editor/', process.env.PUBLIC_EDITOR_ORIGIN ?? origin).href;
const indexed = process.env.PUBLIC_INDEX_SITE === 'true';
const files = await readdir(dist, { recursive: true });
const pages = new Set(
  files
    .filter((path) => path.endsWith('index.html') && path !== 'renderer/index.html')
    .map((path) =>
      path === 'editor/index.html' ? editor : new URL('/' + path.slice(0, -10), origin).href,
    ),
);
const sitemap = [];
for (const file of files.filter((path) => /^sitemap-\d+\.xml$/u.test(path))) {
  const { window } = new JSDOM(await read(file), { contentType: 'application/xml' });
  sitemap.push(...Array.from(window.document.querySelectorAll('loc'), (node) => node.textContent));
  window.close();
}
assert.deepEqual(
  sitemap.sort(),
  [...pages].filter((page) => new URL(page).origin === origin).sort(),
  'Sitemap should list canonical public pages exactly once',
);
const index = [...(await read('llms.txt')).matchAll(/^- \[.+\]\(([^)]+)\):/gm)].map(
  (match) => new URL(match[1], origin).href,
);
assert.deepEqual(index.sort(), [...pages].sort(), 'Machine index should list each page once');
const titles = new Set();
const visited = new Set([origin + '/']);
for (const address of visited) {
  const path = new URL(address).pathname.slice(1);
  const { window } = new JSDOM(await read(path + 'index.html'), { url: address });
  const { document: doc } = window;
  const check = (selector, attribute, expected) =>
    assert.equal(
      doc.querySelector(selector)?.getAttribute(attribute),
      expected,
      address + ' ' + selector,
    );
  check('link[rel="canonical"]', 'href', address);
  check('meta[property="og:url"]', 'content', address);
  check('meta[property="og:title"]', 'content', doc.title);
  assert.equal(
    doc.querySelector('meta[name=robots]')?.content.split(',')[0],
    indexed ? 'index' : 'noindex',
    address,
  );
  assert.ok(doc.title && !titles.has(doc.title), 'Missing or duplicate title: ' + address);
  titles.add(doc.title);
  for (const a of doc.querySelectorAll('a[href]')) {
    const target = new URL(a.href);
    const clean = target.origin + target.pathname;
    if (target.pathname === '/editor/') assert.equal(clean, editor, address);
    if (pages.has(clean)) visited.add(clean);
  }
  if (/^(?:templates|guides|tools)\//u.test(path)) {
    const data = [...doc.querySelectorAll('script[type="application/ld+json"]')].flatMap((script) =>
      JSON.parse(script.textContent),
    );
    if (path === 'templates/') {
      const cards = [...doc.querySelectorAll('[data-template-card]')];
      const list = data.find((item) => item['@type'] === 'CollectionPage').mainEntity
        .itemListElement;
      const names = new Map(diagramTemplates.map(({ slug, name }) => [slug, name]));
      assert.equal(cards.length, names.size);
      for (const [index, card] of cards.entries()) {
        const slug = card.dataset.slug;
        assert.ok(names.has(slug), 'Unknown or duplicate catalogue entry: ' + slug);
        const title = card.querySelector('h3 a');
        assert.equal(title.textContent.trim(), names.get(slug), slug);
        assert.equal(title.href, origin + '/templates/' + slug + '/', slug);
        assert.equal(
          card.querySelector('img')?.getAttribute('src'),
          '/examples/templates/' + slug + '.svg',
          slug,
        );
        assert.equal(list[index].name, names.get(slug), slug);
        assert.equal(list[index].url, title.href, slug);
        assert.equal(list[index].position, index + 1, slug);
        names.delete(slug);
      }
    }
    const crumbs = data.find((item) => item['@type'] === 'BreadcrumbList')?.itemListElement;
    const navigation = [...doc.querySelectorAll('nav.breadcrumbs li')];
    assert.ok(navigation.length >= 2, address);
    assert.deepEqual(
      crumbs?.map((item) => [item.name, item.item]),
      navigation.map((node) => [node.textContent.trim(), node.querySelector('a')?.href ?? address]),
      address,
    );
    const detail = /^(templates|guides|tools)\/([^/]+)\/$/u.exec(path);
    if (detail) {
      const type = detail[1] === 'tools' ? 'WebPage' : 'TechArticle';
      assert.equal(data.find((item) => item['@type'] === type)?.url, address, address);
      const action = editor + '?' + detail[1].slice(0, -1) + '=' + detail[2];
      assert.ok(
        [...doc.querySelectorAll('main a')].some((a) => a.href === action),
        'Missing editor action: ' + address,
      );
    }
  }
  window.close();
}
assert.deepEqual(visited, pages, 'Unreachable pages without JavaScript');
console.log('Verified discovery across ' + pages.size + ' canonical pages.');
