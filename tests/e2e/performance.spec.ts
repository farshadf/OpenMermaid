import { expect, test } from '@playwright/test';

async function storedVitalSamples(page: import('@playwright/test').Page): Promise<unknown[]> {
  return page.evaluate(
    () =>
      new Promise<unknown[]>((resolve, reject) => {
        const request = indexedDB.open('openmermaid-performance', 1);
        request.onerror = () =>
          reject(request.error ?? new Error('Could not open vitals storage.'));
        request.onupgradeneeded = () => {
          const database = request.result;
          if (!database.objectStoreNames.contains('vital-samples')) {
            database.createObjectStore('vital-samples', { keyPath: 'id' });
          }
        };
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction('vital-samples', 'readonly');
          const getAll = transaction.objectStore('vital-samples').getAll();
          getAll.onerror = () => reject(getAll.error ?? new Error('Could not read stored vitals.'));
          getAll.onsuccess = () => resolve(getAll.result as unknown[]);
          transaction.oncomplete = () => database.close();
        };
      }),
  );
}

test('performance diagnostics are local-only and history defaults off', async ({ page }) => {
  const externalRequests: string[] = [];
  page.on('request', (request) => {
    const hostname = new URL(request.url()).hostname;
    if (!['127.0.0.1', 'localhost'].includes(hostname)) externalRequests.push(request.url());
  });

  await page.goto('/performance/#private-fragment-must-not-be-recorded');
  await expect(page.getByRole('heading', { name: 'Performance and Web Vitals' })).toBeVisible();
  await expect(page.getByLabel('Save 30-day history in this browser')).not.toBeChecked();
  await expect(page.locator('#vitals-live-status')).not.toContainText('Starting');
  await expect
    .poll(() =>
      page.evaluate(async () => {
        if (!('databases' in indexedDB)) return true;
        const databases = await indexedDB.databases();
        return !databases.some(({ name }) => name === 'openmermaid-performance');
      }),
    )
    .toBe(true);
  expect(externalRequests).toEqual([]);
});

test('opt-in history persists minimized samples and can be cleared', async ({ page }) => {
  await page.goto('/performance/#secret-fragment-marker');
  const toggle = page.getByLabel('Save 30-day history in this browser');
  await expect(page.locator("[data-current-vital='TTFB'] [data-vital-value]")).not.toHaveText(
    'Waiting',
  );
  await toggle.check();
  await expect(toggle).toBeChecked();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('open-mermaid:vitals-history:v1')))
    .toBe('enabled');
  await expect.poll(async () => (await storedVitalSamples(page)).length).toBeGreaterThan(0);

  const serialized = JSON.stringify(await storedVitalSamples(page));
  expect(serialized).not.toContain('secret-fragment-marker');
  expect(serialized).not.toContain('source');
  expect(serialized).not.toContain('userAgent');
  expect(serialized).not.toContain('entries');

  await page.reload();
  await expect(toggle).toBeChecked();
  await expect(page.locator('#vitals-history-summary')).toContainText('retained samples');
  await page.getByRole('button', { name: 'Clear performance history' }).click();
  await expect(toggle).not.toBeChecked();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('open-mermaid:vitals-history:v1')))
    .toBeNull();
  await expect.poll(async () => (await storedVitalSamples(page)).length).toBe(0);
});

test('history can be erased after opt-out and updates across tabs', async ({ page, context }) => {
  await page.goto('/performance/');
  const toggle = page.locator('#vitals-history-toggle');
  await expect(page.locator("[data-current-vital='TTFB'] [data-vital-value]")).not.toHaveText(
    'Waiting',
  );
  await toggle.check();
  await expect(page.locator('#vitals-download')).toBeEnabled();
  const other = await context.newPage();
  await other.goto('/performance/');
  await expect(other.locator('#vitals-history-toggle')).toBeChecked();
  await other.locator('#vitals-history-toggle').uncheck();
  await expect(toggle).not.toBeChecked();
  await expect(page.locator('#vitals-download')).toBeDisabled();
  expect((await storedVitalSamples(page)).length).toBeGreaterThan(0);
  await page.reload();
  await expect(toggle).not.toBeChecked();
  await page.getByRole('button', { name: 'Clear performance history' }).click();
  await expect.poll(() => storedVitalSamples(page)).toEqual([]);
  await expect(toggle).not.toBeChecked();
});

test('editor and public origins keep independent opt-in history', async ({
  page,
  browserName,
  baseURL,
}) => {
  test.skip(browserName !== 'chromium', 'Check both local hostnames once.');
  const publicURL = new URL('/performance/', baseURL);
  const editorURL = new URL('/editor/', publicURL);
  editorURL.hostname = 'localhost';
  expect(editorURL.origin).not.toBe(publicURL.origin);
  const unexpected: string[] = [];
  page.on('request', (request) => {
    if (
      ![publicURL.origin, editorURL.origin].includes(new URL(request.url()).origin) ||
      request.method() !== 'GET'
    )
      unexpected.push(request.resourceType());
  });
  await page.goto(publicURL.href);
  const toggle = page.getByLabel('Save 30-day history in this browser');
  await expect(page.locator("[data-current-vital='TTFB'] [data-vital-value]")).not.toHaveText(
    'Waiting',
  );
  await toggle.check();
  for (const path of ['/guides/flowcharts/', '/templates/gantt-starter/']) {
    await page.goto(path);
    await expect
      .poll(async () =>
        (await storedVitalSamples(page)).some(
          (sample) =>
            (sample as { pageKind: string }).pageKind ===
            (path.startsWith('/guides/') ? 'guide' : 'template'),
        ),
      )
      .toBe(true);
  }
  await page.goto(editorURL.href);
  const source = page.getByLabel('Mermaid diagram source');
  const before = await source.inputValue();
  await page.getByLabel('Editor settings').click();
  await page.getByRole('button', { name: 'Web Vitals' }).click();
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await expect(page.getByRole('dialog')).toContainText('TTFB:');
  await page.getByRole('button', { name: 'Clear performance history' }).click();
  await expect(toggle).not.toBeChecked();
  expect(await storedVitalSamples(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(source).toHaveValue(before);
  await page.goto(publicURL.href);
  await expect(toggle).toBeChecked();
  await expect(page.locator('#vitals-history-summary')).toContainText('retained samples');
  await page.getByRole('button', { name: 'Clear performance history' }).click();
  await expect(toggle).not.toBeChecked();
  expect(await storedVitalSamples(page)).toEqual([]);
  expect(unexpected).toEqual([]);
});

for (const [slug, group] of [
  ['release-gantt-recipe', 'OperationSessions'],
  ['sign-in-sequence', 'IdentitySessions'],
  ['purchase-approval', 'BusinessSessions'],
  ['deployment-pipeline', 'DeliverySessions'],
] as const) {
  test('customization loads only ' + group + ' and the common form', async ({ page }) => {
    const scripts = new Set<string>();
    page.on('request', (request) => {
      const match = /\/(GuidedSession|\w+Sessions)\.[\w-]+\.js$/u.exec(
        new URL(request.url()).pathname,
      );
      if (match?.[1]) scripts.add(match[1]);
    });
    await page.goto('/editor/?customize=' + slug);
    await expect(page.locator('dialog.guided')).toBeVisible();
    expect(scripts).toEqual(new Set(['GuidedSession', group]));
  });
}

test('Studio styles load only when each view opens', async ({ page }) => {
  const styles: string[] = [];
  page.on('request', (request) => {
    const match = /\/(diagram-finder|TemplateDialog|GuidedSession)\.[\w-]+\.css$/u.exec(
      new URL(request.url()).pathname,
    );
    if (match?.[1]) styles.push(match[1]);
  });
  await page.goto('/editor/');
  await expect(page.getByLabel('Mermaid diagram source')).toBeVisible();
  expect(styles).toEqual([]);
  await page.getByRole('button', { name: 'Choose a Mermaid template' }).click();
  const picker = page.locator('.template-picker');
  await expect(picker).toHaveCSS('container-type', 'inline-size');
  expect(styles).toEqual(['TemplateDialog']);
  await picker.getByRole('button', { name: 'Help me choose' }).click();
  await expect(picker.locator('.diagram-finder')).toHaveCSS('container-type', 'inline-size');
  expect(styles).toEqual(['TemplateDialog', 'diagram-finder']);
  await picker.getByRole('button', { name: 'Browse all' }).click();
  // Scroll the card first: its descendants have no stable layout while
  // content-visibility is deferring this part of the list on mobile.
  const release = picker.locator('[data-slug="release-gantt-recipe"]');
  await release.evaluate((card) => card.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const customize = release.getByRole('button', { name: 'Customize visually' });
  await expect(customize).toBeInViewport();
  await customize.click();
  await expect(page.getByRole('dialog', { name: 'Plan a release' })).toHaveCSS('display', 'grid');
  expect(styles).toEqual(['TemplateDialog', 'diagram-finder', 'GuidedSession']);
});

test('the catalogue loads Finder styles on demand', async ({ page }) => {
  await page.goto('/templates/');
  const stylesheet = page.locator('link[href*="/diagram-finder."][rel="stylesheet"]');
  await expect(stylesheet).toHaveCount(0);
  await page.locator('header [data-open-finder]').click();
  await expect(page.locator('.diagram-finder')).toHaveCSS('container-type', 'inline-size');
  await expect(stylesheet).toHaveCount(1);
});

test('editor startup stays within its interactive JavaScript budget', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Decoded resource sizes are gated once in Chromium.');
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/editor/');
  await expect(page.getByLabel('Mermaid diagram source')).toBeVisible();

  const startupScripts = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map((resource) => {
        const url = new URL(resource.name);
        return {
          sameOrigin: url.origin === location.origin,
          path: url.pathname,
          decodedBytes: resource.decodedBodySize,
        };
      })
      .filter(({ sameOrigin, path }) => sameOrigin && path.endsWith('.js')),
  );
  const decodedBytes = startupScripts.reduce((total, resource) => total + resource.decodedBytes, 0);

  const startupPaths = startupScripts.map(({ path }) => path);
  expect(decodedBytes).toBeLessThanOrEqual(145_000);
  expect(
    startupPaths.filter((path) =>
      /\/_assets\/(?:CodeEditor|codemirror|codec|export|repository|sanitize|template-catalog(?:ue)?|template-search|customizers|GuidedSession|\w+Sessions|TemplateDialog|diagram-finder|example-index|EditorVitals|measure|web-vitals)\.[^/]+\.js$/u.test(
        path,
      ),
    ),
  ).toEqual([]);
  expect(startupPaths.filter((path) => path.startsWith('/renderer/'))).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test('a failed deferred template load is recoverable without an unhandled rejection', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'The optional-chunk recovery contract is gated once.');
  const pageErrors: string[] = [];
  let catalogRequests = 0;
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.route(/\/_assets\/template-catalog\.[^/]+\.js$/u, async (route) => {
    catalogRequests += 1;
    if (catalogRequests === 1) {
      await route.abort('failed');
      return;
    }
    await route.continue();
  });

  await page.goto('/editor/');
  await expect(page.getByLabel('Mermaid diagram source')).toBeVisible();
  await page.getByRole('button', { name: 'Choose a Mermaid template' }).click();
  await expect(page.getByRole('alert')).toContainText('Templates could not be loaded');

  const pendingSource = 'flowchart LR\n  Retry --> PreservesRecentEdits';
  await page.getByLabel('Mermaid diagram source').evaluate((element, source) => {
    const textarea = element as HTMLTextAreaElement;
    textarea.value = source;
    textarea.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
  }, pendingSource);
  await expect(page.locator('.save-state')).toHaveAttribute('data-state', 'pending');

  await page.getByRole('button', { name: 'Retry loading templates' }).click();
  await expect(page.getByRole('button', { name: /Sequence diagram/u }).first()).toBeVisible();
  await expect(page.getByLabel('Mermaid diagram source')).toHaveValue(pendingSource);
  expect(catalogRequests).toBe(2);
  expect(pageErrors).toEqual([]);
});
