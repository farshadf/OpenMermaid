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
