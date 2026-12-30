import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const staticRoutes = [
  '/',
  '/templates/',
  '/guides/',
  '/guides/troubleshoot-mermaid/',
  '/guides/release-dependencies/',
  '/guides/sign-in-messages-or-decisions/',
  '/guides/approval-thresholds/',
  '/guides/milestones-or-dependencies/',
  '/templates/purchase-approval/',
  '/templates/project-milestones/',
  '/templates/release-gantt-recipe/',
  '/templates/oauth-code-recipe/',
  '/templates/order-schema-recipe/',
  '/about/',
  '/privacy/',
  '/security/',
  '/performance/',
  '/tools/',
  '/tools/validate/',
  '/tools/clean/',
  '/tools/svg/',
  '/tools/png/',
];

test('desktop discovery and workspace controls have 44 px targets without shrinking the canvas', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Desktop pointer targets');
  const checkTargets = async (selector: string) => {
    const targets = page.locator(selector).filter({ visible: true });
    const small = await targets.evaluateAll((elements) =>
      elements.flatMap((element) => {
        const { width, height } = element.getBoundingClientRect();
        return Math.min(width, height) < 44
          ? [
              {
                name: element.getAttribute('aria-label') ?? element.getAttribute('class'),
                width,
                height,
              },
            ]
          : [];
      }),
    );
    expect(await targets.count()).toBeGreaterThan(0);
    expect(small).toEqual([]);
  };

  await page.goto('/');
  await checkTargets('.site-header a, main :is(a, button, input), .site-footer a');
  await page.goto('/editor/');
  const settings = page.getByLabel('Editor settings');
  await settings.click();
  await checkTargets('.header-menu__popover :is(button, a, .mode-picker label)');
  await page.keyboard.press('Escape');
  await page.locator('.item-menu summary').first().click();
  await checkTargets('.item-menu[open] button');
  await page.keyboard.press('Escape');

  const divider = page.getByRole('separator');
  for (const width of [1366, 1121, 1073, 1024, 993, 992, 881, 769]) {
    await page.setViewportSize({ width, height: 768 });
    await expect(divider).toBeVisible();
    await expect(page.locator('.mobile-tabs')).toBeHidden();
    await checkTargets(
      '.app-header :is(.app-brand, .button, .icon-button, #document-title), .library-pane :is(summary, button, .text-input), .pane-actions button',
    );
    const header = page.locator('.app-header');
    expect(await header.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(width);
    expect(
      await page.locator('#document-title').evaluate((el) => el.clientWidth),
      'Title at ' + String(width) + 'px',
    ).toBeGreaterThanOrEqual(100);
    if (width >= 1024) {
      expect(await header.evaluate((el) => el.clientHeight)).toBeLessThanOrEqual(56);
      expect(
        await page
          .locator('.library-item')
          .first()
          .evaluate((el) => el.clientHeight),
      ).toBeLessThanOrEqual(54);
    }
    for (const key of ['Home', 'End']) {
      await divider.press(key);
      await expect(divider).toBeFocused();
      for (const pane of ['.source-pane', '.preview-pane']) {
        const toolbar = page.locator(pane + ' .pane-header');
        expect(await toolbar.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
        expect(await toolbar.evaluate((el) => el.clientHeight)).toBeLessThanOrEqual(46);
        await expect(toolbar.getByRole('button').last()).toBeInViewport({ ratio: 0.99 });
      }
    }
  }
});

test('desktop template preview keeps the editor action with the diagram', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Desktop template layout');
  await page.setViewportSize({ width: 1280, height: 720 });
  const slug = 'release-gantt-recipe';
  await page.goto('/templates/' + slug + '/');
  const heading = page.locator('main header');
  const action = heading.getByRole('link', { name: 'Open in editor' });
  const image = heading.getByRole('img');
  const enlarge = heading.getByRole('button', { name: 'Enlarge diagram' });
  for (const control of [action, image, enlarge]) {
    await expect(control).toBeInViewport({ ratio: 0.99 });
  }
  await expect(action).toHaveAttribute('href', '/editor/?template=' + slug);
  await enlarge.press('Enter');
  const preview = page.getByRole('dialog');
  await expect(preview.getByRole('img')).toHaveAttribute(
    'src',
    '/examples/templates/' + slug + '.svg',
  );
  const open = preview.getByRole('link', { name: 'Open in editor' });
  await expect(open).toHaveAttribute('href', '/editor/?template=' + slug);
  const close = preview.getByRole('button', { name: 'Close preview' });
  await expect(close).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(open).toBeFocused();
  await page.keyboard.press('Tab');
  // Browsers may move through browser chrome but never into the covered page.
  await expect(page.locator('main :focus:not(dialog, dialog *)')).toHaveCount(0);
  await close.focus();
  await page.keyboard.press('Escape');
  await expect(preview).toBeHidden();
  await expect(enlarge).toBeFocused();
  await enlarge.press('Enter');
  await close.press('Enter');
  await expect(enlarge).toBeFocused();
  await enlarge.click();
  await open.click();
  await expect(page.locator('#document-title')).toHaveValue('Release Gantt with parallel checks');
});

for (const width of [320, 390, 1440]) {
  test(`detail actions and source stay usable at ${String(width)} CSS pixels`, async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName !== 'chromium',
      'Cross-browser coverage runs at the configured viewports',
    );
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
    for (const route of staticRoutes.filter((route) =>
      /^\/(?:templates|tools|guides)\/.+/u.test(route),
    )) {
      await page.goto(route);
      const action = page.locator('main header a.button');
      await expect(action).toBeVisible();
      const bounds = await action.boundingBox();
      expect(bounds, route).not.toBeNull();
      if (!bounds) continue;
      expect(bounds.y + bounds.height, route).toBeLessThanOrEqual(844);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBe(width);
      const source = page.locator('.source-block pre').first();
      await source.focus();
      await expect(source).toBeFocused();
      if (route.startsWith('/tools/')) continue;
      const image = page.locator('.static-diagram img').first();
      await expect(image).toHaveAttribute('loading', 'eager');
      await expect(image).toHaveAttribute('alt', /\S/u);
      await expect(image).toHaveCSS('background-color', 'rgb(255, 255, 255)');
      await image.evaluate(async (node: HTMLImageElement) => node.decode());
      if (route === '/guides/troubleshoot-mermaid/') {
        const links = page.getByRole('region', { name: 'Try it with your own diagram' });
        await expect(links.getByRole('link', { name: 'Mermaid syntax validator' })).toHaveAttribute(
          'href',
          '/tools/validate/',
        );
        await expect(links.getByRole('link', { name: 'Mermaid source cleaner' })).toHaveAttribute(
          'href',
          '/tools/clean/',
        );
        if (process.env.OPEN_MERMAID_CAPTURE_CATALOGUE === 'true') {
          await page.locator('.static-diagram').screenshot({
            path: `output/playwright/troubleshoot-${String(width)}.png`,
          });
        }
      }
    }
  });
}

for (const route of staticRoutes) {
  test(`${route} is substantive, local-only, and has no editor runtime`, async ({ page }) => {
    const externalRequests: string[] = [];
    const editorScripts: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (!['127.0.0.1', 'localhost'].includes(url.hostname)) externalRequests.push(request.url());
      if (
        request.resourceType() === 'script' &&
        /(?:mermaid|codemirror|renderer)/iu.test(request.url())
      ) {
        editorScripts.push(request.url());
      }
    });

    const response = await page.goto(route);
    expect(response?.ok()).toBe(true);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /^https?:\/\//u);
    expect(externalRequests).toEqual([]);
    expect(editorScripts).toEqual([]);

    const results = await new AxeBuilder({ page }).analyze();
    const blocking = results.violations.filter(
      ({ impact }) => impact === 'serious' || impact === 'critical',
    );
    expect(blocking).toEqual([]);
  });
}

test('editor shell has no serious or critical automated accessibility findings', async ({
  page,
}) => {
  await page.goto('/editor/');
  await expect(page.getByLabel('Mermaid diagram source')).toBeVisible();
  const results = await new AxeBuilder({ page }).exclude('iframe').analyze();
  const blocking = results.violations.filter(
    ({ impact }) => impact === 'serious' || impact === 'critical',
  );
  expect(blocking).toEqual([]);
});

test('desktop picker exposes only the single match in light and dark mode', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Run the picker axe scan once per build');
  await page.addInitScript(() => localStorage.setItem('openmermaid:interface-mode', 'system'));
  await page.goto('/editor/');
  await page.getByRole('button', { name: 'Templates', exact: true }).click();
  const picker = page.locator('.template-picker');
  await picker.getByRole('searchbox').fill('API retry');
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
    await expect(picker.getByRole('article')).toHaveCount(1);
    await expect(
      picker.getByRole('button', { name: 'Enlarge preview: API retry sequence recipe' }),
    ).toBeVisible();
    const result = await new AxeBuilder({ page }).include('.dialog--wide').analyze();
    expect(
      result.violations.filter(({ impact }) => impact === 'serious' || impact === 'critical'),
    ).toEqual([]);
  }
});

test('interface defaults to light, follows explicit system changes and keeps menus legible', async ({
  page,
  browserName,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/editor/');
  const root = page.locator('html');
  const settings = page.getByLabel('Editor settings');
  const modes = page.getByRole('group', { name: 'Interface theme' });
  await settings.click();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(modes.getByRole('radio', { name: 'Light' })).toBeChecked();
  for (const mode of ['light', 'dark']) {
    await modes.getByTitle(mode, { exact: false }).click();
    await expect(root).toHaveAttribute('data-theme', mode);
    if (browserName === 'chromium') {
      const result = await new AxeBuilder({ page }).include('.header-menu').analyze();
      expect(
        result.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
      ).toEqual([]);
    }
  }
  await modes.getByTitle('System').click();
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(root).toHaveAttribute('data-theme', 'light');
  await page.keyboard.press('Escape');
  await expect(modes).toBeHidden();
  await page.reload();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await page.setViewportSize({ width: 320, height: 640 });
  await page.getByRole('button', { name: 'Diagram theme' }).click();
  const dialog = page.getByRole('dialog', { name: 'Diagram theme' });
  await expect(dialog.locator('.palette')).toHaveCount(10);
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('crawler-facing text resources are served from the static artifact', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.ok()).toBe(true);
  await expect(robots.text()).resolves.toContain('Disallow: /renderer/');

  const machineIndex = await request.get('/llms.txt');
  expect(machineIndex.ok()).toBe(true);
  await expect(machineIndex.text()).resolves.toContain('# Open Mermaid');

  const sitemap = await request.get('/sitemap-index.xml');
  expect(sitemap.ok()).toBe(true);
  await expect(sitemap.text()).resolves.toContain('<sitemapindex');
});

test('unknown routes render the real 404 page', async ({ page }) => {
  const response = await page.goto('/this-route-does-not-exist/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/does not lead/i);
});
