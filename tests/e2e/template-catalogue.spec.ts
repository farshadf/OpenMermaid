import { recipeSlugs, templateSlugs } from '../fixtures/catalogue';
import { expect, test } from '@playwright/test';
import { diagramTemplates } from '../../src/data/templates';
import { thumbnailPath } from '../../src/lib/site/editor-examples';

const expectedTiles = diagramTemplates
  .map(({ slug }) => `${slug}:/examples/templates/${slug}.svg`)
  .sort();

function tileUrls(cards: Element[]) {
  return cards
    .map(
      (card) =>
        `${card.getAttribute('data-slug') ?? ''}:${card.querySelector('img')?.getAttribute('src') ?? ''}`,
    )
    .sort();
}

test('catalogue remains complete and hides inert controls without JavaScript', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    ...(baseURL === undefined ? {} : { baseURL }),
  });
  const page = await context.newPage();
  try {
    await page.goto('/');
    await expect(page.locator('#task-search')).toBeHidden();
    await expect(page.locator('.hero-links a[href="/templates/"]')).toBeVisible();
    await page.goto('/templates/');
    const navigation = page.getByRole('navigation', { name: 'Primary navigation' });
    const links = navigation.getByRole('link');
    await expect(links).toHaveCount(6);
    for (const width of [320, 390, 576, 577, 768, 769]) {
      await page.setViewportSize({ width, height: 740 });
      const bounds = await links.evaluateAll((elements) =>
        elements.map((element) => {
          const { left, right, width, height } = element.getBoundingClientRect();
          return { left, right, width, height };
        }),
      );
      for (const box of bounds) {
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(width);
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
      }
    }
    await expect(page.locator('[data-template-card]')).toHaveCount(templateSlugs.length);
    expect(await page.locator('[data-template-card]').evaluateAll(tileUrls)).toEqual(expectedTiles);
    await expect(page.locator('[data-template-controls]')).toBeHidden();
    await expect(page.locator('noscript .callout')).toContainText(
      `The complete ${String(templateSlugs.length)}-template catalogue`,
    );
  } finally {
    await context.close();
  }
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`recipe thumbnails match their own source in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.addInitScript(() => localStorage.setItem('openmermaid:interface-mode', 'system'));
    await page.goto('/templates/?group=maturity&sort=name');
    await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
    await expect(page.getByLabel('Group by')).toHaveValue('maturity');
    expect(await page.locator('[data-template-card]').evaluateAll(tileUrls)).toEqual(expectedTiles);
    await page.goto('/templates/?kind=recipe&sort=name&group=kind');
    await expect(page.locator('[data-template-card]')).toHaveCount(recipeSlugs.length);
    for (const slug of recipeSlugs) {
      await expect(page.locator(`[data-slug="${slug}"] a[href*="?customize="]`)).toHaveAttribute(
        'href',
        new RegExp('/editor/\\?customize=' + slug + '$', 'u'),
      );
      const thumbnail = page.locator(`[data-slug="${slug}"] img`);
      await expect(thumbnail).toHaveAttribute('src', `/examples/templates/${slug}.svg`);
      // Scroll the layout box, not a deferred descendant. WebKit can treat
      // the latter as visible while it is still below the viewport.
      await page
        .locator(`[data-slug="${slug}"]`)
        .evaluate((card) => card.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await expect(thumbnail).toBeInViewport();
      await expect
        .poll(() => thumbnail.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
      await thumbnail.evaluate(async (img: HTMLImageElement) => img.decode());
      await expect
        .poll(() => thumbnail.evaluate((img: HTMLImageElement) => new URL(img.currentSrc).pathname))
        .toBe(thumbnailPath(slug));
      await expect(thumbnail).toBeVisible();
      const review = process.env.OM_STUDIO_REVIEW_DIR;
      if (review || process.env.OPEN_MERMAID_CAPTURE_CATALOGUE === 'true') {
        await page.locator(`[data-slug="${slug}"]`).screenshot({
          path: `${review ?? 'output/playwright'}/${slug}-${colorScheme}.png`,
        });
      }
    }
  });
}

test('catalogue renders every template with a lazy decorative thumbnail', async ({ page }) => {
  await page.goto('/templates/');

  await expect(page.locator('[data-template-card]')).toHaveCount(templateSlugs.length);
  await expect(page.locator('[data-template-group]')).toHaveCount(5);
  await expect(page.locator('[data-template-card] h3')).toHaveCount(templateSlugs.length);
  await expect(page.locator('[data-template-card] img[alt=""][loading="lazy"]')).toHaveCount(
    templateSlugs.length,
  );
  await expect(page.locator('[data-template-card] img').first()).toHaveAttribute(
    'src',
    /\/examples\/templates\/[^/]+\.svg$/u,
  );
  for (const slug of ['state-starter', 'class-starter', 'er-starter']) {
    const card = page.locator(`[data-slug="${slug}"]`);
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator('img')).toBeVisible();
    await expect
      .poll(() => card.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(0);
    const [thumbnailBox, imageBox] = await Promise.all([
      card.locator('.template-card__thumbnail').boundingBox(),
      card.locator('.template-card__thumbnail img').boundingBox(),
    ]);
    expect(thumbnailBox).not.toBeNull();
    expect(imageBox).not.toBeNull();
    expect(imageBox?.height).toBeLessThanOrEqual((thumbnailBox?.height ?? 0) + 1);
    expect(imageBox?.width).toBeLessThanOrEqual((thumbnailBox?.width ?? 0) + 1);
  }
  await expect(page.locator('[name="sort"] option[value="popular"]')).toHaveCount(0);
});

test('catalogue search, facets, sorting, grouping, URL state, and clear action compose', async ({
  page,
}) => {
  await page.goto(
    '/templates/?q=api+retry&category=software-systems&maturity=stable&kind=recipe&sort=name&group=kind',
  );

  await expect(page.locator('[data-template-card]')).toHaveCount(1);
  await expect(page.locator('[data-template-card]')).toHaveAttribute(
    'data-slug',
    'api-retry-recipe',
  );
  await expect(page.getByRole('heading', { level: 2, name: 'Task recipes' })).toBeVisible();
  await expect(page.locator('#template-results')).toHaveText(
    `1 of ${String(templateSlugs.length)} templates match.`,
  );

  await page.getByLabel('Search the catalogue').fill('retry database');
  await expect(page.locator('[data-template-card]')).toHaveCount(0);
  await expect(
    page.getByRole('heading', { level: 2, name: 'No matching templates' }),
  ).toBeVisible();
  await expect.poll(() => new URL(page.url()).searchParams.get('q')).toBeNull();

  await page.getByRole('button', { name: 'Clear all filters' }).click();
  await expect(page.locator('[data-template-card]')).toHaveCount(templateSlugs.length);
  await expect(page.locator('[data-template-group]')).toHaveCount(5);
  expect(new URL(page.url()).search).toBe('');

  await page.locator('.catalogue-filters summary').click();
  await page.getByLabel('Software & systems').check();
  await page.getByLabel('Sort by').selectOption('name');
  await page.getByLabel('Group by').selectOption('none');
  const names = await page
    .locator('[data-template-card]')
    .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-name')));
  expect(names).toEqual(
    [...names].sort((left, right) => String(left).localeCompare(String(right))),
  );
  await expect(page.getByRole('heading', { level: 2, name: 'All templates' })).toBeVisible();
  expect(new URL(page.url()).searchParams.getAll('category')).toEqual(['software-systems']);
  expect(new URL(page.url()).searchParams.get('group')).toBe('none');
});

test('narrowing a search keeps the matching preview attached and restores all tiles on clear', async ({
  page,
}) => {
  await page.goto('/templates/');
  const search = page.getByLabel('Search the catalogue');
  await search.fill('api');
  const grid = page.locator('[data-template-group="all"] .catalogue-grid');
  await expect(grid.locator('[data-template-card]')).toHaveCount(2);
  const retained = await grid.evaluate((element) => {
    const input = document.querySelector('#template-query');
    const card = element.querySelector('[data-slug="api-retry-recipe"]');
    if (!(input instanceof HTMLInputElement) || !card) throw Error('Missing search or API card');
    const observer = new MutationObserver(() => undefined);
    observer.observe(element, { childList: true });
    input.value = 'api retry';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    const removed = observer.takeRecords().flatMap((record) => [...record.removedNodes]);
    observer.disconnect();
    return element.isConnected && card.isConnected && !removed.includes(card);
  });
  expect(retained).toBe(true);
  await expect(grid.locator('[data-template-card]')).toHaveCount(1);
  await expect(search).toBeFocused();
  await search.fill('');
  await expect(page.locator('[data-template-group]')).toHaveCount(5);
  expect(await page.locator('[data-template-card]').evaluateAll(tileUrls)).toEqual(expectedTiles);
});

test('homepage task question finds the guided release without putting the query in a URL', async ({
  page,
}) => {
  const task = 'How do I plan a release?';
  await page.setViewportSize({ width: 1280, height: 720 });
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  // Sample the first frame after the handoff, not after Playwright waits for a stable link.
  await page.addInitScript(() => {
    document.addEventListener('focusin', ({ target }) => {
      if (!(target instanceof HTMLElement) || target.id !== 'template-results') return;
      requestAnimationFrame(() => {
        const controls = document.querySelector('[data-template-controls]');
        target.dataset.firstFrameTop = String(controls?.getBoundingClientRect().top);
      });
    });
  });
  await page.goto('/');
  const search = page.getByRole('searchbox', { name: 'Search templates' });
  await expect(search).toHaveAttribute('placeholder', 'Try “' + task + '”');
  await search.fill(task);
  await search.press('Enter');
  await expect(page.getByLabel('Search the catalogue')).toHaveValue(task);
  const match = page.locator('[data-template-card]').first();
  await expect(match).toHaveAttribute('data-slug', 'release-gantt-recipe');
  await expect(match.locator('img')).toHaveAttribute(
    'src',
    '/examples/templates/release-gantt-recipe.svg',
  );
  await expect(page).toHaveURL(/\/templates\/$/u);
  const status = page.locator('#template-results');
  await expect(status).toHaveAttribute('data-first-frame-top', /.+/u);
  expect(Math.abs(Number(await status.getAttribute('data-first-frame-top')))).toBeLessThan(1);
  expect(await page.evaluate(() => sessionStorage.getItem('openmermaid:task-search'))).toBeNull();
  await match.getByRole('link', { name: 'Customize visually' }).click();
  await expect(page.getByRole('dialog', { name: 'Plan a release' })).toBeVisible({
    timeout: 15000,
  });
  for (const url of requests) {
    expect(decodeURIComponent(url.replaceAll('+', ' '))).not.toContain(task);
  }
});

test('a single desktop result pairs the diagram with its explanation and editing actions', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 720 });
  await page.goto('/templates/');
  const search = page.getByLabel('Search the catalogue');
  const cards = page.locator('[data-template-card]');
  await search.fill('API retry');
  await expect(cards).toHaveCount(1);
  await expect(search).toBeFocused();
  const recipe = diagramTemplates.find((t) => t.slug === 'api-retry-recipe');
  if (!recipe) throw Error('Missing API retry recipe');
  const preview = cards.locator('[data-preview]');
  const open = cards.getByRole('link', { name: 'Open in editor' });
  const customize = cards.getByRole('link', { name: 'Customize visually' });
  await expect(cards.getByText(recipe.sourceDescription)).toBeVisible();
  await expect(open).toHaveAttribute('href', '/editor/?template=' + recipe.slug);
  await expect(customize).toHaveAttribute('href', '/editor/?customize=' + recipe.slug);
  for (const link of [preview, open, customize]) await expect(link).toBeInViewport({ ratio: 1 });
  const box = await preview.boundingBox();
  expect(box?.width).toBeGreaterThan(380);
  expect(box?.height).toBeGreaterThan(240);
  expect((await open.boundingBox())?.x).toBeGreaterThan((box?.x ?? 0) + (box?.width ?? 0));
  await search.press('Enter');
  await expect(preview).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toContainText(recipe.sourceDescription);
  await page.keyboard.press('Escape');
  await expect(preview).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(open).toBeFocused();

  await search.fill('unavailable template');
  await search.press('Enter');
  await expect(search).toBeFocused();
  await search.fill('api');
  await expect(cards).toHaveCount(2);
  await expect(page.locator('.match-description:visible')).toHaveCount(0);
  await search.press('Enter');
  await expect(preview.first()).toBeFocused();
  await search.fill('');
  await expect(cards).toHaveCount(templateSlugs.length);
  await expect(page.locator('.match-description:visible')).toHaveCount(0);
});

test('desktop picker keeps search reachable deep in the grid and restarts at the best match', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/editor/');
  await page.getByRole('button', { name: 'Templates', exact: true }).click();
  const picker = page.locator('.template-picker');
  const search = picker.getByRole('searchbox');
  const finder = picker.getByRole('button', { name: 'Help me choose' });
  const slots = picker.locator('.picker-slot:not([hidden])');
  await expect(search).toBeFocused();
  const original = await search.boundingBox();
  await slots.last().scrollIntoViewIfNeeded();
  await expect(slots.first()).not.toBeInViewport();
  await expect(search).toBeInViewport({ ratio: 1 });
  await expect(finder).toBeInViewport({ ratio: 1 });
  const viewport = picker.locator('.picker-results');
  expect((await viewport.boundingBox())?.y).toBeGreaterThanOrEqual(
    (original?.y ?? 0) + (original?.height ?? 0),
  );
  const lastPreview = slots.last().locator('.picker-thumbnail');
  await lastPreview.click();
  await expect(picker.locator('.picker-preview')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(lastPreview).toBeFocused();
  await expect(lastPreview).toBeInViewport({ ratio: 1 });
  await search.click({ trial: true });
  await finder.click({ trial: true });
  await search.fill('re');
  await expect(slots.first().getByText('Open in editor', { exact: true })).toBeInViewport({
    ratio: 1,
  });
  await expect(search).toBeFocused();
  expect(await search.boundingBox()).toEqual(original);
  await slots.last().scrollIntoViewIfNeeded();
  await search.fill('');
  await expect(slots).toHaveCount(templateSlugs.length);
  await expect(slots.first()).toBeInViewport({ ratio: 1 });
  await search.press('Enter');
  await expect(slots.first().locator('.picker-thumbnail')).toBeFocused();
});

test('desktop picker moves from search to a single preview without opening a document', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 720 });
  await page.goto('/editor/');
  const templates = page.getByRole('button', { name: 'Templates', exact: true });
  const picker = page.locator('.template-picker');
  const search = picker.getByRole('searchbox');
  const cards = picker.getByRole('article');
  await templates.click();
  await expect(search).toBeFocused();
  const initialWidth = (await search.boundingBox())?.width;
  await search.fill('API retry');
  await expect(cards).toHaveCount(1);
  const preview = cards.locator('.picker-thumbnail');
  const action = cards.getByRole('button', { name: 'Open in editor', exact: true });
  await expect(cards.locator('.picker-tradeoff')).toBeVisible();
  await expect(action).toBeInViewport({ ratio: 1 });
  await expect(cards.getByText('Customize visually')).toBeInViewport({ ratio: 1 });
  const thumb = await preview.boundingBox();
  expect(thumb?.width).toBeGreaterThan(350);
  expect(thumb?.height).toBeGreaterThan(240);
  expect((await action.boundingBox())?.x).toBeGreaterThan((thumb?.x ?? 0) + (thumb?.width ?? 0));
  expect((await search.boundingBox())?.width).toBe(initialWidth);
  await search.press('Enter');
  await expect(preview).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(picker.locator('.picker-preview h3')).toHaveText('API retry sequence recipe');
  await page.keyboard.press('Escape');
  await expect(preview).toBeFocused();
  await search.fill('xyz unavailable');
  await search.press('Enter');
  await expect(search).toBeFocused();
  await expect(cards).toHaveCount(0);
  await search.fill('api');
  await expect(cards).toHaveCount(2);
  await expect(picker.locator('.picker-tradeoff:visible')).toHaveCount(0);
  await search.press('Enter');
  await expect(preview.first()).toBeFocused();
  await page.keyboard.press('Escape');
  await templates.click();
  await expect(search).toBeFocused();
  await expect(cards).toHaveCount(templateSlugs.length);
});

test('desktop search reveals the top diagram before deferred observers run', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Desktop discovery');
  // Simulate a delayed observer without disabling native image loading.
  await page.addInitScript(() => {
    IntersectionObserver.prototype.observe = () => undefined;
  });
  for (const editor of [false, true]) {
    await page.goto(editor ? '/editor/' : '/templates/');
    if (editor) await page.getByRole('button', { name: 'Templates', exact: true }).click();
    const search = page.getByLabel(editor ? 'Search templates' : 'Search the catalogue');
    const cards = page.locator(editor ? '.template-picker article' : '[data-template-card]');
    const deferred = cards.locator('img[hidden]');
    await expect.poll(() => deferred.count()).toBeGreaterThan(0);
    const slug = 'order-schema-recipe';
    const image = page.locator('[data-slug="' + slug + '"] img');
    await expect(image).toHaveAttribute('hidden', '');
    await search.fill('order items');
    await expect(image).toBeVisible();
    await expect(image).toBeInViewport();
    const src = await image.evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      return new URL(img.currentSrc).pathname;
    });
    expect(src).toBe(thumbnailPath(slug));
    await search.fill('');
    await expect(cards).toHaveCount(templateSlugs.length);
    expect(await deferred.count()).toBeGreaterThan(templateSlugs.length / 2);
  }
});

test('picker reuses thumbnails and limits keyboard navigation to ranked matches', async ({
  page,
}) => {
  await page.goto('/editor/');
  await page.getByRole('button', { name: 'Templates', exact: true }).click();
  const picker = page.locator('.template-picker');
  const search = picker.getByRole('searchbox');
  const cards = picker.getByRole('article');
  await expect(cards).toHaveCount(templateSlugs.length);
  const photos = await picker.locator('.picker-thumbnail img').elementHandles();
  expect(photos).toHaveLength(templateSlugs.length);
  const deferred = picker.locator('.picker-thumbnail img[hidden]');
  const pending = await deferred.count();
  expect(pending).toBeGreaterThan(templateSlugs.length / 2);
  await search.fill('API retry');
  await expect(cards).toHaveCount(1);
  const excluded = picker.locator('[data-slug="flowchart-starter"] .picker-title');
  await expect(excluded).toBeHidden();
  await excluded.evaluate((button: HTMLButtonElement) => button.focus());
  await expect(search).toBeFocused();
  const card = cards.first();
  await expect(card).toHaveAttribute('data-slug', 'api-retry-recipe');
  await expect(card.locator('img')).toBeVisible();
  await card.locator('img').evaluate(async (img: HTMLImageElement) => img.decode());
  // The other filtered slots must not all become eligible as zero-size intersections.
  expect(await deferred.count()).toBeGreaterThan(templateSlugs.length / 2);
  await picker.getByRole('button', { name: 'Recently used' }).press('Tab');
  await expect(card.locator('.picker-title')).toBeFocused();
  await search.fill('');
  await expect(cards).toHaveCount(templateSlugs.length);
  await expect(excluded).toBeVisible();
  expect(await page.evaluate((imgs) => imgs.every((img) => img.isConnected), photos)).toBe(true);
  // Include a previously deferred card without scrolling the list to it.
  await search.fill('employee onboarding');
  await expect(cards).toHaveCount(1);
  await expect(cards.locator('img')).toBeVisible();
  await cards.locator('img').evaluate(async (img: HTMLImageElement) => img.decode());
  await search.fill('');
  await expect(cards).toHaveCount(templateSlugs.length);
  for (const slug of templateSlugs) {
    const tile = picker.locator('[data-slug="' + slug + '"] .picker-thumbnail');
    // Scroll the reserved slot. A deferred descendant can report stale
    // coordinates in WebKit even though it is outside the dialog viewport.
    await picker
      .locator('.picker-slot')
      .filter({ has: page.locator('[data-slug="' + slug + '"]') })
      .scrollIntoViewIfNeeded();
    const image = tile.locator('img');
    await expect(image).toBeVisible();
    await expect(image).toBeInViewport();
    await image.evaluate(async (img: HTMLImageElement) => img.decode());
    expect(await image.evaluate((img: HTMLImageElement) => new URL(img.currentSrc).pathname)).toBe(
      thumbnailPath(slug),
    );
  }
  await expect(deferred).toHaveCount(0);
});

test('automatic grouping keeps search order identical to the editor picker', async ({ page }) => {
  const picker = await page.context().newPage();
  await page.goto('/templates/');
  await picker.goto('/editor/');
  await picker.getByRole('button', { name: 'Templates', exact: true }).click();
  const search = page.getByLabel('Search the catalogue');
  const query = picker.getByLabel('Search templates');
  const cards = page.locator('[data-template-card]');
  const choices = picker.locator('.template-picker .picker-slot:not([hidden]) article');
  const slugs = (elements: Element[]) => elements.map((el) => el.getAttribute('data-slug'));
  for (const value of [
    'chart',
    'project',
    'project timeline',
    'API retry',
    'Relese schedule',
    'How do I plan a release?',
    'I need a diagram for employee onboarding',
    'Create an org chart',
    'approval workflow',
    'purchase order approval',
    'three login attempts',
    '3 API attempts',
    'release deadline',
    'employee onboarding',
    'customer journey',
    'a purchase request',
    'sign-in sequence',
    'rollback plan',
    'login failure',
    'C4',
    'résumé absent',
  ]) {
    await search.fill(value);
    await query.fill(value);
    const ordered = await cards.evaluateAll(slugs);
    await expect.poll(() => choices.evaluateAll(slugs)).toEqual(ordered);
    if (value === 'chart')
      expect(ordered.slice(0, 3)).toEqual(['gantt-starter', 'pie-starter', 'quadrant-starter']);
    if (value === 'project timeline') expect(ordered.slice(0, 3)).toContain('release-gantt-recipe');
    if (value === 'API retry') expect(ordered[0]).toBe('api-retry-recipe');
    if (value === 'approval workflow') expect(ordered[0]).toBe('purchase-approval');
    if (value === 'purchase order approval') expect(ordered[0]).toBe('purchase-approval');
    if (value === 'release deadline') expect(ordered[0]).toBe('release-gantt-recipe');
    if (value === '3 API attempts') expect(ordered[0]).toBe('api-retry-recipe');
    if (value === 'three login attempts') {
      expect(ordered).toEqual(['sign-in-decisions']);
      await expect(page.locator('[data-correction]')).toBeHidden();
      for (const summary of [page.locator('#template-results'), picker.locator('.picker-count')]) {
        await expect(summary).toContainText('set “Maximum attempts” to 3');
      }
      await expect(choices.locator('img')).toBeVisible();
      await expect(choices.getByText('Open in editor', { exact: true })).toBeInViewport();
    }
    if (value === 'customer journey') expect(ordered[0]).toBe('customer-journey');
    if (value === 'a purchase request') expect(ordered[0]).toBe('purchase-approval');
    if (value === 'sign-in sequence') expect(ordered[0]).toBe('sign-in-sequence');
    if (value === 'rollback plan') expect(ordered[0]).toBe('rollback-decision');
    if (value === 'login failure') expect(ordered[0]).toBe('sign-in-decisions');
    if (value === 'Relese schedule') expect(ordered[0]).toBe('release-gantt-recipe');
    if (value === 'How do I plan a release?') expect(ordered[0]).toBe('release-gantt-recipe');
    if (value === 'I need a diagram for employee onboarding')
      expect(ordered[0]).toBe('employee-onboarding');
    if (value === 'Create an org chart') expect(ordered[0]).toBe('team-structure');
    if (value === 'résumé absent') expect(ordered).toEqual([]);
  }
  await search.fill('archaeological workflow');
  await query.fill('archaeological workflow');
  await expect(cards).toHaveCount(0);
  await expect(page.locator('[data-alternative] a')).toHaveAttribute(
    'href',
    '/templates/flowchart-starter/',
  );
  await expect(choices).toHaveAttribute('data-slug', 'flowchart-starter');
  await search.fill('chart');
  await expect(page.locator('[data-template-group]')).toHaveCount(1);
  await page.locator('.catalogue-filters summary').click();
  await page.getByLabel('Group by').selectOption('category');
  await expect(page.locator('[data-template-group]')).toHaveCount(2);
  expect(new URL(page.url()).search).toBe('?group=category');
  await page.getByLabel('Group by').selectOption('auto');
  await search.fill('');
  await expect(page.locator('[data-template-group]')).toHaveCount(5);
  expect(new URL(page.url()).search).toBe('');
});

test('catalogue search recognizes canonical and legacy Mermaid directives', async ({ page }) => {
  await page.goto('/templates/');

  for (const [query, slug] of [
    ['sequenceDiagram', 'sequence-starter'],
    ['flowchart-elk', 'flowchart-starter'],
    ['stateDiagram-v2', 'state-starter'],
    ['requirementDiagram', 'requirement-starter'],
    ['C4Context', 'c4-starter'],
    ['sankey-beta', 'sankey-starter'],
  ] as const) {
    await page.getByLabel('Search the catalogue').fill(query);
    await expect(page.locator(`[data-slug="${slug}"]`)).toBeVisible();
  }
});

test('desktop catalogue restores every matching thumbnail after Back and a theme change', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.addInitScript(() => localStorage.setItem('openmermaid:interface-mode', 'system'));
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/templates/');
  await page.getByLabel('Sort by').selectOption('name');
  await page.getByLabel('Group by').selectOption('none');
  const cards = page.locator('[data-template-card]');
  const sorted = await cards.evaluateAll((rows) =>
    rows.map((row) => row.getAttribute('data-slug')),
  );
  // Filters replace the current history entry. Keep the sorted entry to return to.
  await page.evaluate(() => history.pushState(null, '', location.href));
  await page.getByLabel('Guided only').check();
  await expect(cards).toHaveCount(recipeSlugs.length);
  await page.getByLabel('Search the catalogue').fill('Employee onboarding');
  await expect(cards).toHaveAttribute('data-slug', 'employee-onboarding');
  await expect(cards.locator('.match-description')).toBeVisible();
  await page.goBack();
  await expect(cards).toHaveCount(templateSlugs.length);
  await expect(page.getByLabel('Search the catalogue')).toHaveValue('');
  await expect(page.getByLabel('Guided only')).not.toBeChecked();
  expect(
    await cards.evaluateAll((rows) => rows.map((row) => row.getAttribute('data-slug'))),
  ).toEqual(sorted);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await cards.evaluateAll(tileUrls)).toEqual(expectedTiles);
  for (const slug of sorted) {
    if (!slug) throw Error('Missing template slug');
    const card = page.locator('[data-slug="' + slug + '"]');
    await card.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const thumbnail = card.locator('img');
    await expect(thumbnail).toBeInViewport();
    await thumbnail.evaluate(async (img: HTMLImageElement) => img.decode());
    expect(
      await thumbnail.evaluate((img: HTMLImageElement) => new URL(img.currentSrc).pathname),
    ).toBe(thumbnailPath(slug));
  }
});

test('catalogue restores URL-backed state on popstate', async ({ page }) => {
  await page.goto('/templates/');
  await page.evaluate(() => {
    window.history.pushState(
      null,
      '',
      '/templates/?category=data-comparison&maturity=beta&group=maturity',
    );
    window.dispatchEvent(new PopStateEvent('popstate'));
  });

  await expect(page.locator('input[name="category"][value="data-comparison"]')).toBeChecked();
  await expect(page.locator('input[name="maturity"][value="beta"]')).toBeChecked();
  await expect(page.getByLabel('Group by')).toHaveValue('maturity');
  await expect(page.getByRole('heading', { level: 2, name: 'Beta' })).toBeVisible();
  await expect(page.locator('[data-template-card]')).toHaveCount(3);
});

test('fresh aggregate lower bounds unlock usage labels and Most reported sorting', async ({
  page,
}) => {
  await page.goto('/templates/');
  const focused = page.locator('[data-slug="sequence-starter"] h3 a');
  await focused.focus();
  const generatedAt = new Date().toISOString();
  await page.evaluate(
    ({ eventName, snapshot }) => {
      window.dispatchEvent(new CustomEvent(eventName, { detail: snapshot }));
    },
    {
      eventName: 'openmermaid:template-usage-counts',
      snapshot: {
        generatedAt,
        counts: {
          'flowchart-starter': 120,
          'sequence-starter': 80,
        },
      },
    },
  );

  await expect(page.locator('[name="sort"] option[value="popular"]')).toHaveCount(1);
  await expect(focused).toBeFocused();
  await expect(page.locator('[data-slug="flowchart-starter"] [data-template-usage]')).toHaveText(
    '120+ reported uses',
  );
  await expect(page.locator('[data-template-usage]:visible')).toHaveCount(2);
  await page.locator('.catalogue-filters summary').click();
  await page.getByLabel('Sort by').selectOption('popular');
  await page.getByLabel('Group by').selectOption('none');
  await expect(page.locator('[data-template-card]').first()).toHaveAttribute(
    'data-slug',
    'flowchart-starter',
  );
  await expect(page.locator('[data-template-usage-note]')).toContainText(
    'rounded lower bounds from opted-in reports',
  );
});

test('keyboard filtering and reset work at 320 CSS pixels with forced colors', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Forced colors are checked once per build');
  await page.setViewportSize({ width: 320, height: 720 });
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.goto('/templates/');
  const query = page.getByLabel('Search the catalogue');
  await query.focus();
  await page.keyboard.type('oauth');
  await expect(page.locator('[data-template-card]')).toHaveCount(1);
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Guided only')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.locator('input[name="category"]').first()).toBeFocused();
  const reset = page.getByRole('button', { name: 'Clear all', exact: true });
  await reset.press('Enter');
  await expect(query).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  expect(await page.locator('[data-template-card]').evaluateAll(tileUrls)).toEqual(expectedTiles);
});

test('a requested popularity sort activates only after a fresh snapshot arrives', async ({
  page,
}) => {
  await page.goto('/templates/?sort=popular');
  await expect(page.getByLabel('Sort by')).toHaveValue('recommended');
  await expect.poll(() => new URL(page.url()).searchParams.has('sort')).toBe(false);

  await page.evaluate(() => {
    window.dispatchEvent(
      new CustomEvent('openmermaid:template-usage-counts', {
        detail: {
          generatedAt: new Date().toISOString(),
          counts: {
            'flowchart-starter': 20,
            'sequence-starter': 100,
          },
        },
      }),
    );
  });

  await expect(page.getByLabel('Sort by')).toHaveValue('popular');
  await expect.poll(() => new URL(page.url()).searchParams.get('sort')).toBe('popular');
  await page.locator('.catalogue-filters summary').click();
  await page.getByLabel('Group by').selectOption('none');
  await expect(page.locator('[data-template-card]').first()).toHaveAttribute(
    'data-slug',
    'sequence-starter',
  );
});

test('an explicit sort choice cancels deferred popularity activation', async ({ page }) => {
  await page.goto('/templates/?sort=popular');
  await expect(page.getByLabel('Sort by')).toHaveValue('recommended');
  await page.locator('.catalogue-filters summary').click();
  await page.getByLabel('Sort by').selectOption('name');

  await page.evaluate(() => {
    window.dispatchEvent(
      new CustomEvent('openmermaid:template-usage-counts', {
        detail: {
          generatedAt: new Date().toISOString(),
          counts: {
            'flowchart-starter': 20,
            'sequence-starter': 100,
          },
        },
      }),
    );
  });

  await expect(page.getByLabel('Sort by')).toHaveValue('name');
  await expect.poll(() => new URL(page.url()).searchParams.get('sort')).toBe('name');
  await page.getByLabel('Group by').selectOption('none');
  await expect(page.locator('[data-template-card]').first()).toHaveAttribute(
    'data-slug',
    'api-retry-recipe',
  );
});

test('stale or below-threshold aggregate data does not expose popularity', async ({ page }) => {
  await page.goto('/templates/?sort=popular');
  await expect(page.getByLabel('Sort by')).toHaveValue('recommended');
  await expect.poll(() => new URL(page.url()).searchParams.has('sort')).toBe(false);
  await page.evaluate(() => {
    window.dispatchEvent(
      new CustomEvent('openmermaid:template-usage-counts', {
        detail: {
          generatedAt: '2020-01-01T00:00:00.000Z',
          counts: { 'flowchart-starter': 19 },
        },
      }),
    );
  });

  await expect(page.locator('[name="sort"] option[value="popular"]')).toHaveCount(0);
  await expect(page.locator('[data-template-usage]:visible')).toHaveCount(0);
});

test('task search, typo correction, and guided preview preserve the original query', async ({
  page,
}) => {
  await page.goto('/templates/');
  const search = page.getByLabel('Search the catalogue');
  await search.fill('Relese schedule');
  const pilot = page.locator('[data-slug="release-gantt-recipe"]');
  await expect(pilot).toBeVisible();
  await expect(page.locator('[data-correction]')).toContainText('release schedule');
  // The first click after typing must survive the search field's blur event.
  await pilot.locator('[data-preview]').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByLabel('Guided only').check();
  await expect(pilot).toBeVisible();
  expect(new URL(page.url()).search).toBe('?guided=yes');
  const preview = pilot.locator('[data-preview]');
  await preview.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('img')).toHaveAttribute(
    'src',
    /\/examples\/templates\/release-gantt-recipe\.svg$/u,
  );
  await expect(dialog.getByRole('link', { name: 'Customize visually' })).toHaveAttribute(
    'href',
    /\?customize=release-gantt-recipe$/u,
  );
  await page.keyboard.press('Escape');
  await expect(preview).toBeFocused();
  await expect(search).toHaveValue('Relese schedule');
  await page.getByRole('button', { name: 'Remove Guided only' }).click();
  await expect(page.getByLabel('Guided only')).not.toBeChecked();
  await expect(search).toBeFocused();
});

test('desktop Finder keeps the selected alternative in view and lets you revise the comparison', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Side-by-side desktop results');
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/templates/#finder');
  const finder = page.getByRole('region', { name: 'Diagram Finder' });
  const press = (name: string) => finder.getByRole('button', { name, exact: true }).press('Enter');
  await press('How systems interact');
  await press('A user signs in');
  await press('What happens if a check fails?');
  const heading = finder.getByRole('heading', { level: 2 });
  await expect(heading).toHaveAccessibleDescription('3 suggestions');
  const cards = finder.getByRole('article');
  await expect(cards.first()).toContainText('Best match · Flowchart');
  const alternative = finder.getByRole('article', { name: 'Sign-in system boundaries' });
  const preview = alternative.getByRole('button', { name: 'Enlarge preview' });
  await preview.press('Enter');
  await expect(cards).toHaveCount(1);
  await expect(heading).toHaveText('Template preview');
  await expect(alternative.locator('img')).toHaveAttribute(
    'src',
    new URL('/examples/templates/sign-in-architecture.svg', page.url()).href,
  );
  await expect(alternative.locator('img')).toBeInViewport({ ratio: 0.99 });
  await expect(alternative.getByRole('button', { name: 'Open in editor' })).toBeInViewport({
    ratio: 0.99,
  });
  await page.keyboard.press('Escape');
  await expect(preview).toBeFocused();
  await expect(cards).toHaveCount(3);
  await alternative.getByRole('button', { name: 'Compare with first' }).press('Enter');
  await expect(heading).toHaveAccessibleDescription('2 suggestions');
  await press('Change answer 3: What happens if a check fails?');
  await expect(heading).toBeFocused();
  await expect(heading).toContainText('Question 3');
  await press('Who sends each message, and when?');
  await expect(cards.first()).toContainText('Best match · Sequence diagram');
  await expect(cards.first()).toContainText('Who sends each message, and when?');
  await press('Change answer 2: A user signs in');
  await expect(heading).toContainText('Question 2');
  await expect(finder.getByRole('group', { name: 'Your answers' }).getByRole('button')).toHaveCount(
    1,
  );
  await press('Skip');
  await press('Change answer 2: Skipped');
  await expect(heading).toContainText('Question 2');
  await expect(page).toHaveURL('/templates/');
});

test('Finder restores the catalogue and keeps answers out of links', async ({ page }) => {
  await page.goto('/templates/?collection=release');
  const search = page.getByLabel('Search the catalogue');
  await search.fill('project timeline');
  const trigger = page.locator('header [data-open-finder]');
  await trigger.click();
  const finder = page.locator('#finder-view');
  await expect(finder).toBeVisible();
  await expect(finder.locator('.finder-options img').first()).toHaveAttribute(
    'srcset',
    /^\/_assets\/thumb-[a-f0-9]+\.webp 1x$/u,
  );
  await finder.getByRole('button', { name: 'Show matches' }).click();
  const image = finder.locator('article img').first();
  await expect(image).toBeVisible();
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.currentSrc))
    .toMatch(/\.webp$/u);
  const preview = finder.locator('.finder-preview').first();
  await preview.click();
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.currentSrc))
    .toMatch(/\.svg$/u);
  await preview.click();
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.currentSrc))
    .toMatch(/\.webp$/u);
  expect(new URL(page.url()).search).toBe('?collection=release');
  await finder.getByRole('button', { name: 'Browse all' }).click();
  await expect(trigger).toBeFocused();
  await expect(search).toHaveValue('project timeline');
  await expect(page.locator('[data-slug="release-gantt-recipe"]')).toBeVisible();
  await search.fill('xyz unavailable');
  const retry = page.locator('[data-no-results] [data-open-finder]');
  await retry.press('Enter');
  await finder.getByRole('button', { name: 'Browse all' }).press('Enter');
  await expect(retry).toBeFocused();
  await expect(search).toHaveValue('xyz unavailable');
});

test('desktop visitors can see the discovery paths and featured diagram names before scrolling', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Desktop landing layout');
  await page.goto('/');
  const guided = diagramTemplates.filter((template) => template.customizerId);
  const shortcut = page.getByRole('link', { name: `${String(guided.length)} guided templates` });
  const headings = page.locator('.template-card h3');
  await expect(headings).toHaveCount(3);
  for (const [width, height] of [
    [1024, 720],
    [1366, 768],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const element of [
      page.getByRole('searchbox'),
      page.getByRole('link', { name: 'Help me choose' }),
      shortcut,
      ...(await headings.all()),
    ]) {
      await expect(element).toBeInViewport({ ratio: 0.99 });
    }
  }
  await shortcut.click();
  await expect(page.getByRole('checkbox', { name: 'Guided only' })).toBeChecked();
  await expect(page.locator('[data-template-card]:visible')).toHaveCount(guided.length);
});

test('home previews work without the Finder chunk', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('search', { exact: true })).toBeVisible();
  await expect(page.locator('.template-card img')).toHaveCount(3);
  await page.route(/diagram-finder\.[^/]+\.js/u, (route) => route.abort());
  await page.getByRole('link', { name: 'Help me choose' }).click();
  await expect(page.locator('#finder-error')).toBeVisible();
  await page.getByLabel('Search the catalogue').fill('API retry');
  await expect(page.locator('[data-slug="api-retry-recipe"]')).toBeVisible();
});
