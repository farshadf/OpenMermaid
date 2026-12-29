import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

declare global {
  interface Window {
    metrics: { shifts: number; longTasks: number; lcp: number; leak: boolean };
  }
}

const site = 'https://openmermaid.test';
const editor = 'https://app.openmermaid.test';
const provider = 'https://provider.openmermaid.test';
const canary = 'PRIVATEEDITORCANARY';
test.setTimeout(90000);
const mode = process.env.PUBLIC_AD_MODE ?? 'off';
const cmp = `window.simulatedConsent=change=>{
  const choices=document.createElement('button');
  choices.textContent='Privacy choices';
  document.body.append(choices);
  const dialog=document.createElement('dialog');
  document.body.append(dialog);
  choices.onclick=()=>dialog.showModal();
  for(const action of ['accepted','denied','managed','restricted','withdrawn']){
    const button=document.createElement('button');
    button.textContent=action;
    button.onclick=()=>{dialog.close(); choices.focus(); change(action)};
    dialog.append(button);
  }
}`;

// Serve only checked local files, including the two test origins. No fallback to DNS.
async function intercept(page: Page, scenario: string) {
  const seen: string[] = [];
  const errors: string[] = [];
  const { promise: unitGate, resolve: releaseUnit } = Promise.withResolvers<boolean>();
  await page.context().route('**/*', async (route) => {
    const request = route.request();
    const { origin, pathname } = new URL(request.url());
    const headers = await request.allHeaders();
    if (
      JSON.stringify([request.url(), headers, request.postData()]).includes(canary) ||
      request.url().includes('#v1:') ||
      headers.cookie
    )
      errors.push('unexpected request data');
    if (
      origin === provider &&
      request
        .frame()
        .url()
        .startsWith(site + '/') &&
      ['/consent.js', '/unit.js'].includes(pathname)
    ) {
      seen.push(pathname);
      if (headers.referer !== site + '/') errors.push('wrong referrer');
      if (scenario === 'blocked') return route.abort('blockedbyclient');
      if (scenario === 'timeout') return;
      if (scenario === 'withdraw-in-flight' && pathname === '/unit.js') await unitGate;
      const unit =
        scenario === 'outage'
          ? 'throw new Error("unavailable")'
          : scenario === 'no-fill'
            ? 'return null'
            : `const node=document.createElement("div");node.textContent="Synthetic"; node.style.width=w+"px"; node.style.height=h+"px"; return {width:${scenario === 'oversize' ? 'w+100' : 'w'},height:h,node};`;
      return route.fulfill({
        headers: { 'access-control-allow-origin': site, 'timing-allow-origin': site },
        contentType: 'application/javascript',
        body:
          pathname === '/consent.js' ? cmp : `window.simulatedUnit=(client,slot,w,h)=>{${unit}}`,
      });
    }
    if (
      (origin === site || origin === editor) &&
      /^\/[a-zA-Z0-9_./-]*$/u.test(pathname) &&
      !pathname.includes('..')
    ) {
      const file = 'dist' + pathname + (pathname.endsWith('/') ? 'index.html' : '');
      try {
        const body = await readFile(file);
        await route.fulfill({
          path: file,
          status: 200,
          headers: { 'content-length': String(body.byteLength) },
        });
        return;
      } catch {
        errors.push('unknown asset ' + pathname);
      }
    }
    errors.push('unhandled egress ' + origin + pathname);
    return route.abort();
  });
  await page.addInitScript(() => {
    const metrics = { shifts: 0, longTasks: 0, lcp: 0, leak: false };
    Object.assign(window, { metrics });
    if (location.origin === 'https://openmermaid.test')
      addEventListener('message', (e) => {
        if (JSON.stringify([e.data]).includes('PRIVATEEDITORCANARY')) metrics.leak = true;
      });
    for (const type of ['layout-shift', 'longtask', 'largest-contentful-paint']) {
      if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (type === 'longtask') metrics.longTasks++;
          if (type === 'largest-contentful-paint') metrics.lcp = entry.startTime;
          if (type === 'layout-shift')
            metrics.shifts += (entry as PerformanceEntry & { value: number }).value;
        }
      }).observe({ type, buffered: true });
    }
  });
  return { seen, errors, releaseUnit };
}

test('withdrawal before a queued unit arrives prevents rendering or a second request', async ({
  page,
}) => {
  test.skip(mode !== 'agency');
  const { seen, errors, releaseUnit } = await intercept(page, 'withdraw-in-flight');
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto(site + '/templates/flowchart-starter/');
  const choices = page.getByRole('button', { name: 'Privacy choices' });
  const slot = page.locator('[data-agency-ad-slot]');
  await choices.click();
  await page.getByRole('button', { name: 'accepted' }).click();
  await slot.scrollIntoViewIfNeeded();
  await expect(slot).toHaveAttribute('data-ad-state', 'queued');
  await choices.click();
  await page.getByRole('button', { name: 'withdrawn' }).click();
  releaseUnit(true);
  await page.waitForFunction(() => 'simulatedUnit' in window);
  await expect(slot).toHaveAttribute('data-ad-state', 'withdrawn');
  await expect(slot).toBeEmpty();
  await choices.click();
  await page.getByRole('button', { name: 'accepted' }).click();
  await slot.scrollIntoViewIfNeeded();
  await expect(slot).toBeEmpty();
  expect(seen).toEqual(['/consent.js', '/unit.js']);
  expect(errors).toEqual([]);
});

test('ownership verification is passive and scoped to the public home', async ({ page }) => {
  const account = process.env.PUBLIC_ADSENSE_VERIFICATION;
  test.skip(mode !== 'off' || !account);
  const { seen, errors } = await intercept(page, 'verification');
  for (const url of [site + '/', site + '/templates/flowchart-starter/', editor + '/editor/']) {
    await page.goto(url);
    const tag = page.locator('meta[name="google-adsense-account"]');
    if (url === site + '/') {
      await expect(tag).toHaveCount(1);
      await expect(tag).toHaveAttribute('content', account ?? '');
    } else {
      await expect(tag).toHaveCount(0);
    }
    await expect(page.locator('[data-ad-placement]')).toHaveCount(0);
    await expect(page.locator('meta[name=referrer]')).toHaveAttribute('content', 'no-referrer');
    const policy = await page
      .locator('meta[http-equiv="Content-Security-Policy"]')
      .getAttribute('content');
    expect(policy).not.toMatch(/provider\.openmermaid\.test|unsafe-eval|https:/u);
    expect(seen).toEqual([]);
    expect(errors).toEqual([]);
  }
});

async function measure(page: Page, scenario: string) {
  const sample = await page.evaluate(() => {
    const unit = document.querySelector('[data-agency-ad-slot]');
    const rect = unit?.getBoundingClientRect();
    const visible =
      rect?.width && rect.height
        ? (Math.max(0, Math.min(innerWidth, rect.right) - Math.max(0, rect.left)) *
            Math.max(0, Math.min(innerHeight, rect.bottom) - Math.max(0, rect.top))) /
          (rect.width * rect.height)
        : 0;
    return {
      ...window.metrics,
      bytes: [
        ...performance.getEntriesByType('resource'),
        ...performance.getEntriesByType('navigation'),
      ].reduce((sum, entry) => sum + entry.decodedBodySize, 0),
      unitVisibleFraction: visible,
    };
  });
  const slot = page.locator('[data-ad-placement]');
  const report = JSON.stringify({
    mode,
    scenario,
    simulated: true,
    sample,
    geometry: (await slot.count()) ? await slot.boundingBox() : null,
  });
  console.log(report);
  await test.info().attach('simulated', { body: report, contentType: 'application/json' });
}

for (const scenario of [
  'accepted',
  'denied',
  'restricted',
  'managed',
  'withdrawn',
  'blocked',
  'timeout',
  'no-fill',
  'oversize',
  'outage',
  'narrow',
  'compact',
  'medium',
]) {
  test('simulated stripe / ' + scenario, async ({ page, browserName }) => {
    test.skip(mode !== 'agency');
    const { seen, errors } = await intercept(page, scenario);
    const width =
      scenario === 'narrow'
        ? 320
        : scenario === 'compact'
          ? 390
          : scenario === 'medium'
            ? 710
            : 1440;
    await page.setViewportSize({ width, height: 800 });
    await page.goto(site + '/templates/flowchart-starter/', { waitUntil: 'domcontentloaded' });
    const slot = page.locator('[data-agency-ad-slot]');
    const surface = page.locator('.agency-ad__surface');
    // Match the layout dimensions used by the loader. Firefox's viewport
    // bounding box can change by a few millionths of a pixel after scrolling.
    const surfaceHeight = () => surface.evaluate((node: HTMLElement) => node.offsetHeight);
    const reservedHeight = await surfaceHeight();
    const nextSection = page.locator('#errors-heading');
    const contentTop = () =>
      nextSection.evaluate((node) => node.getBoundingClientRect().top + scrollY);
    const originalTop = await contentTop();
    if (scenario === 'blocked' || scenario === 'timeout') {
      await expect(slot).toHaveAttribute('data-ad-state', 'unavailable', { timeout: 10000 });
    } else {
      const choices = page.getByRole('button', { name: 'Privacy choices' });
      await expect(choices).toBeVisible();
      await expect(slot).toHaveAttribute('data-ad-state', 'pending');
      expect(seen).toEqual(['/consent.js']);
      const decision = ['denied', 'managed', 'restricted'].includes(scenario)
        ? scenario
        : 'accepted';
      await choices.click();
      await page.getByRole('button', { name: decision, exact: true }).click();
      await expect(choices).toBeFocused();
      if (scenario !== 'narrow') await slot.scrollIntoViewIfNeeded();
      const expected =
        scenario === 'no-fill'
          ? 'unfilled'
          : scenario === 'oversize'
            ? 'rejected'
            : scenario === 'outage'
              ? 'unavailable'
              : decision === 'accepted' && scenario !== 'narrow'
                ? 'filled'
                : decision;
      await expect(slot).toHaveAttribute('data-ad-state', expected);
      if (expected === 'filled') {
        expect(
          await slot.evaluate((node: HTMLElement) => [node.offsetWidth, node.offsetHeight]),
        ).toEqual(width === 390 ? [320, 100] : width === 710 ? [468, 60] : [728, 90]);
        await expect(slot).toBeInViewport({ ratio: 0.9 });
      }
      if (scenario === 'withdrawn') {
        await choices.click();
        await page.getByRole('button', { name: 'withdrawn' }).click();
        await expect(slot).toBeEmpty();
        await expect(slot).toHaveAttribute('data-ad-state', 'withdrawn');
      }
    }
    expect(await surfaceHeight()).toBe(reservedHeight);
    expect(Math.abs((await contentTop()) - originalTop)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    expect(await page.context().cookies()).toEqual([]);
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
    expect(seen).toEqual(
      ['denied', 'managed', 'restricted', 'blocked', 'timeout', 'narrow'].includes(scenario)
        ? ['/consent.js']
        : ['/consent.js', '/unit.js'],
    );
    expect(errors).toEqual([]);
    await expect(page.locator('main')).toBeVisible();
    if (browserName === 'chromium') await measure(page, scenario);
  });
}

for (const scheduling of ['immediate', 'deferred']) {
  test('below-fold synthetic request / ' + scheduling, async ({ page, browserName }) => {
    test.skip(mode !== 'agency' || browserName !== 'chromium');
    const { errors, seen } = await intercept(page, scheduling);
    await page.setViewportSize({ width: 1440, height: 600 });
    if (scheduling === 'immediate') {
      // Control only: put the entire test article inside the preload margin.
      await page.addInitScript(() => {
        window.IntersectionObserver = class extends IntersectionObserver {
          constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
            super(
              callback,
              options?.rootMargin === '200px' ? { ...options, rootMargin: '10000px' } : options,
            );
          }
        };
      });
    }
    await page.goto(site + '/templates/flowchart-starter/');
    const slot = page.locator('[data-agency-ad-slot]');
    const choices = page.getByRole('button', { name: 'Privacy choices' });
    // Keep the mock consent UI in view so choosing does not scroll the article.
    await choices.evaluate((button) => {
      Object.assign(button.style, { position: 'fixed', bottom: '0', left: '0', zIndex: '100' });
    });
    await expect(slot).toHaveAttribute('data-ad-state', 'pending');
    expect(seen).toEqual(['/consent.js']);
    await choices.click();
    await page.getByRole('button', { name: 'accepted', exact: true }).click();
    const eager = scheduling === 'immediate';
    await expect(slot).toHaveAttribute('data-ad-state', eager ? 'filled' : 'accepted');
    expect((await slot.boundingBox())?.y).toBeGreaterThan(800);
    expect(seen).toEqual(eager ? ['/consent.js', '/unit.js'] : ['/consent.js']);
    await measure(page, scheduling + '-before-scroll');
    await slot.scrollIntoViewIfNeeded();
    await expect(slot).toHaveAttribute('data-ad-state', 'filled');
    await expect(slot).toBeInViewport({ ratio: 0.9 });
    expect(seen).toEqual(['/consent.js', '/unit.js']);
    expect(errors).toEqual([]);
  });
}

test('matched simulated public performance sample', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium');
  const { errors } = await intercept(page, 'sample');
  await page.goto(site + '/templates/flowchart-starter/');
  await page.waitForFunction(() => window.metrics.lcp > 0);
  if (mode === 'agency') {
    await page.getByRole('button', { name: 'Privacy choices' }).click();
    await page.getByRole('button', { name: 'accepted' }).click();
  }
  await page.locator('.source-block').first().scrollIntoViewIfNeeded();
  const slot = page.locator('[data-ad-placement]');
  if (mode !== 'off') await slot.scrollIntoViewIfNeeded();
  if (mode === 'agency')
    await expect(page.locator('[data-agency-ad-slot]')).toHaveAttribute('data-ad-state', 'filled');
  await measure(page, 'matched');
  expect(errors).toEqual([]);
});

test('no provider access to editor canary or share and export', async ({ page, browserName }) => {
  test.skip(mode !== 'agency' || browserName !== 'chromium');
  const { seen, errors } = await intercept(page, 'canary');
  await page.goto(editor + '/editor/');
  await page.locator('#document-title').fill(canary);
  await page.getByLabel('Mermaid diagram source').fill('flowchart LR\n  ' + canary + ' --> B');
  await expect(page.locator('.render-state')).toHaveAttribute('data-state', 'ready', {
    timeout: 20000,
  });
  await page.getByRole('button', { name: 'Share snapshot' }).click();
  const share = await page.getByLabel('Share URL').inputValue();
  expect(share.startsWith(editor + '/editor/#v1:')).toBe(true);
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: /Export/ }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Sanitized SVG/ }).click(),
  ]);
  expect(await download.failure()).toBeNull();
  expect(seen).toEqual([]);
  await page.goto(site + '/guides/flowcharts/');
  await expect(page.getByRole('button', { name: 'Privacy choices' })).toBeVisible();
  expect(await page.evaluate(() => window.metrics.leak)).toBe(false);
  expect(await page.evaluate(async () => indexedDB.databases())).toEqual([]);
  await page.goto(share);
  await expect(page.getByLabel('Mermaid diagram source')).toHaveValue(
    'flowchart LR\n  ' + canary + ' --> B',
  );
  expect(seen).toEqual(['/consent.js']);
  expect(errors).toEqual([]);
});
