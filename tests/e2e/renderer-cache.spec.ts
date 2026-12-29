import { expect, test } from '@playwright/test';

const runtime = /\/renderer\/assets\/runtime\.[a-f0-9]{64}\.js$/u;

test('an old frame resolves fresh HTML once and keeps the current edit after a rollout', async ({
  page,
}) => {
  const frames: string[] = [];
  const attempts: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname === '/renderer/') frames.push(url.search);
  });
  await page.route(runtime, async (route) => {
    const path = new URL(route.request().url()).pathname;
    attempts.push(path);
    if (attempts.length === 1) await route.fulfill({ status: 404 });
    else await route.continue();
  });
  await page.goto('/editor/');
  const source = page.getByLabel('Mermaid diagram source');
  const draft = 'flowchart LR\n  Current --> Preserved';
  await source.fill(draft);
  const preview = page.getByRole('tab', { name: 'Preview' });
  if (await preview.isVisible()) await preview.click();
  await expect(page.locator('.render-state')).toHaveAttribute('data-state', 'ready');
  await expect(source).toHaveValue(draft);
  await expect(
    page.frameLocator('iframe.preview-frame').locator('[data-renderer-scene] svg'),
  ).toContainText('Preserved');
  expect(frames).toEqual(['', '?retry=1']);
  expect(attempts).toHaveLength(2);
});

test('a failed rollout preserves the draft and supports retry after rollback', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'One full timeout exercises the retry path.');
  test.setTimeout(60_000);
  await page.goto('/editor/');
  const source = page.getByLabel('Mermaid diagram source');
  const draft = 'flowchart LR\n  Saved --> Rollback';
  let missing = true;
  await page.route(runtime, async (route) => {
    if (missing) await route.fulfill({ status: 404 });
    else await route.continue();
  });
  await source.fill(draft);
  const retry = page.getByRole('button', { name: 'Retry preview' });
  await expect(retry).toBeVisible({ timeout: 35_000 });
  await expect(source).toHaveValue(draft);
  missing = false;
  await retry.click();
  await expect(page.locator('.render-state')).toHaveAttribute('data-state', 'ready', {
    timeout: 15_000,
  });
  await expect(source).toHaveValue(draft);
  await expect(
    page.frameLocator('iframe.preview-frame').locator('[data-renderer-scene] svg'),
  ).toContainText('Rollback');
});
