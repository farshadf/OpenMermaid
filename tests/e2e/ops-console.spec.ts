import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('isolated operations console: navigation, failures, reports and narrow layout', async ({
  page,
}) => {
  const origin = 'https://ops.openmermaid.org';
  const unknown: string[] = [];
  let offline = false;
  let candidate = true;
  page.on('pageerror', (error) => unknown.push(error.message));
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    if (url.origin !== origin || request.method() !== 'GET') {
      unknown.push(url.origin);
      return route.abort();
    }
    if (path === '/health.php') {
      expect(request.headers()['x-openmermaid-ops']).toBe('health');
      if (offline) return route.fulfill({ status: 503 });
      return route.fulfill({
        json: {
          checkedAt: new Date().toISOString(),
          adPages: {
            home: { ownership: true, loader: false, stripes: 0 },
            editor: { ownership: false, loader: true, stripes: 0 },
          },
          ok: true,
          alerts: [],
          usage: {
            schemaVersion: 1,
            catalogVersion: '11.16.1-v6',
            generatedAt: new Date().toISOString(),
            counts: { 'flowchart-starter': 20 },
          },
          checks: Array.from({ length: 4 }, () => ({
            url: 'https://openmermaid.org/',
            status: 200,
            expected: 200,
            ok: true,
            ms: 100,
            headers: {},
          })),
        },
      });
    }
    if (path === '/evidence.json')
      return route.fulfill({
        json: {
          schemaVersion: 1,
          version: '2.0.0-rc.1',
          stripe: candidate
            ? {
                release: 'a'.repeat(64),
                policy: '2026-12-28',
                at: new Date().toISOString(),
                routes: 44,
                scenarios: 14,
              }
            : null,
          lighthouse: [
            {
              route: '/templates/',
              device: 'desktop',
              source: 'local',
              at: '2026-12-29T00:00:00Z',
              performance: 99,
            },
            { route: '/templates/', source: 'local', at: '2026-12-28T00:00:00Z', performance: 98 },
          ],
          crux: [],
          registry: {},
          images: [],
          releases: [],
          alerts: [],
        },
      });
    if (!['/', '/console.js', '/insights.js', '/console.css'].includes(path)) {
      unknown.push(path);
      return route.abort();
    }
    return route.fulfill({
      contentType:
        path === '/' ? 'text/html' : path.endsWith('.css') ? 'text/css' : 'text/javascript',
      headers: {
        'Content-Security-Policy':
          "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'",
      },
      body: await readFile('ops/live' + (path === '/' ? '/index.html' : path)),
    });
  });
  await page.goto(origin);
  await expect(page.locator('#notice')).toContainText('Review alerts');
  await page.getByRole('link', { name: 'Performance', exact: true }).click();
  await expect(page.getByRole('columnheader', { name: 'Device' })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'desktop', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'unknown', exact: true })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 720 });
  for (const name of ['Performance', 'Usage', 'Advertising', 'Releases', 'Security', 'Overview']) {
    await page.getByRole('link', { name, exact: true }).click();
    await expect(page.locator('h1')).toHaveText(name);
    if (name === 'Usage') await expect(page.locator('#usage')).toContainText('20+');
    await expect(page.locator('#' + name.toLowerCase() + ' h2').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  }
  await page.getByRole('link', { name: 'Advertising' }).click();
  await expect(page.locator('#advertising')).toContainText('Investigate');
  await expect(page.locator('#advertising')).toContainText('No matched baseline');
  const approval = page.getByLabel('AdSense site status');
  await expect(approval).toHaveValue('Getting ready');
  await expect(page.getByLabel('European regulations')).toHaveValue('Draft saved');
  await expect(page.locator('#advertising')).toContainText('44 routes restored');
  await approval.selectOption('Ready');
  await page.reload();
  await expect(approval).toHaveValue('Ready');
  await expect(page.locator('#advertising')).toContainText('Activation blocked');
  candidate = false;
  await page.locator('#refresh').click();
  await expect(approval).toBeDisabled();
  await expect(page.locator('#advertising')).toContainText('No verified candidate');
  await page
    .locator('#advertising textarea')
    .fill('month,currency,pageViews,impressions,clicks,earnings\n2025-01,USD,100,80,1,10');
  await page.getByRole('button', { name: 'Import report' }).click();
  await expect(page.locator('#advertising')).toContainText('Saved in this browser');
  offline = true;
  await page.locator('#refresh').click();
  await expect(page.locator('#error')).toContainText('unavailable');
  await expect(page.locator('#advertising')).toContainText('Ad-free state not confirmed');
  expect(unknown).toEqual([]);
});
