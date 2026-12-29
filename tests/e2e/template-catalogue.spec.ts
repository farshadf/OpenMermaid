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
    await page.goto('/templates/?group=maturity&sort=name');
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
      if (process.env.OPEN_MERMAID_CAPTURE_CATALOGUE === 'true') {
        await page.locator(`[data-slug="${slug}"]`).screenshot({
          path: `output/playwright/${slug}-${colorScheme}.png`,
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

test('automatic grouping keeps search order identical to the editor picker', async ({ page }) => {
  const picker = await page.context().newPage();
  await page.goto('/templates/');
  await picker.goto('/editor/');
  await picker.getByRole('button', { name: 'Choose a Mermaid template' }).click();
  const search = page.getByLabel('Search the catalogue');
  const query = picker.getByLabel('Search templates');
  const cards = page.locator('[data-template-card]');
  const choices = picker.locator('.template-picker article');
  const slugs = (elements: Element[]) => elements.map((el) => el.getAttribute('data-slug'));
  for (const value of [
    'chart',
    'project',
    'project timeline',
    'API retry',
    'Relese schedule',
    'approval workflow',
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
    if (value === 'customer journey') expect(ordered[0]).toBe('customer-journey');
    if (value === 'a purchase request') expect(ordered[0]).toBe('purchase-approval');
    if (value === 'sign-in sequence') expect(ordered[0]).toBe('sign-in-sequence');
    if (value === 'rollback plan') expect(ordered[0]).toBe('rollback-decision');
    if (value === 'login failure') expect(ordered[0]).toBe('sign-in-decisions');
    if (value === 'Relese schedule') expect(ordered[0]).toBe('release-gantt-recipe');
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
});

test('home previews work without the Finder chunk', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.template-card img')).toHaveCount(3);
  await page.route(/diagram-finder\.[^/]+\.js/u, (route) => route.abort());
  await page.getByRole('link', { name: 'Help me choose' }).click();
  await expect(page.locator('#finder-error')).toBeVisible();
  await page.getByLabel('Search the catalogue').fill('API retry');
  await expect(page.locator('[data-slug="api-retry-recipe"]')).toBeVisible();
});
