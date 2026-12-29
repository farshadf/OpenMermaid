import { expect, test, type Page } from '@playwright/test';
import { blockLocalWrites, readLibrary, studioSource } from './fixtures/studio-library';
import { isTemplateUsageBatchV1 } from '../../src/lib/telemetry/contracts';

const aggregateBuild = process.env.PUBLIC_TELEMETRY_MODE === 'aggregate';

const queueLength = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const open = indexedDB.open('openmermaid-telemetry');
        open.onerror = () => reject(open.error ?? new Error('Queue unavailable'));
        open.onsuccess = () => {
          const db = open.result;
          const count = db
            .transaction('template-use-queue')
            .objectStore('template-use-queue')
            .count();
          count.onsuccess = () => resolve(count.result);
          count.onerror = () => reject(count.error ?? new Error('Queue read failed'));
          db.close();
        };
      }),
  );

test.describe('optional aggregate template telemetry', () => {
  test.skip(!aggregateBuild, 'Runs only against the separately built aggregate artifact.');

  test('guided use counts only the saved copy and retries with the same event ID', async ({
    page,
  }) => {
    const reports: unknown[] = [];
    const leaks: string[] = [];
    const endpoint = '**/api/telemetry/v1/template-uses';
    const release = '/editor/?customize=release-gantt-recipe';
    page.on('request', (request) => {
      const payload = JSON.stringify([request.url(), request.postData(), request.headers()]);
      if (/studioCanary|after(?:%20| )freeze/iu.test(payload)) leaks.push(request.resourceType());
    });
    await page.route(endpoint, async (route) => {
      const req = route.request();
      expect(req.method()).toBe('POST');
      const headers = await req.allHeaders();
      expect(headers.referer).toBeUndefined();
      expect(headers.cookie).toBeUndefined();
      reports.push(req.postDataJSON());
      await route.fulfill({ status: reports.length === 1 ? 503 : 204, body: '' });
    });
    await page.goto('/editor/?settings=telemetry');
    await page.getByLabel('Share privacy-minimized template usage').check();
    await page.goto('/templates/#finder');
    const finder = page.getByRole('region', { name: 'Diagram Finder' });
    await finder.getByRole('button', { name: 'A project timeline', exact: true }).click();
    await finder.getByRole('button', { name: 'Browse all' }).click();
    await page.getByLabel('Search the catalogue').fill('studioCanarySearch');
    await page.goto(release);
    const form = page.getByRole('dialog', { name: 'Plan a release' });
    const title = form.getByLabel('Release title');
    const create = form.getByRole('button', { name: 'Open in full editor' });
    await title.fill('studioCanaryCancel');
    page.once('dialog', (dialog) => dialog.accept());
    await form.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(form).toBeHidden();
    await page.goto(release);
    await title.fill('studioCanaryRejected');
    await page.evaluate(blockLocalWrites);
    await create.click();
    await expect(form.getByRole('alert')).toContainText('Could not create');
    page.once('dialog', (dialog) => dialog.accept());
    await form.getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.goto(release);
    await title.fill('studioCanarySaved');
    const pending = page.waitForEvent('download');
    await form.getByRole('button', { name: 'Download .mmd' }).click();
    await pending;
    const before = await readLibrary(page);
    expect(reports).toEqual([]);
    const failed = page.waitForResponse(endpoint);
    await create.click();
    expect((await failed).status()).toBe(503);
    await expect(studioSource(page)).toHaveValue(/studioCanarySaved/u);
    const retry = page.waitForResponse(endpoint);
    await page.reload();
    expect((await retry).status()).toBe(204);
    await expect.poll(() => queueLength(page)).toBe(0);
    await page.reload({ waitUntil: 'networkidle' });
    expect(await readLibrary(page)).toHaveLength(before.length + 1);
    const [first] = reports;
    if (!isTemplateUsageBatchV1(first)) throw Error('Unexpected reporting payload');
    expect(first.events).toHaveLength(1);
    expect(first.events[0]?.templateId).toBe('release-gantt-recipe');
    expect(reports).toEqual([first, first]);
    expect(leaks).toEqual([]);
  });

  test('requires opt-in, sends the exact minimal event, and honors Global Privacy Control', async ({
    page,
  }) => {
    const reportedBodies: unknown[] = [];
    await page.route('**/api/telemetry/v1/template-uses', async (route) => {
      reportedBodies.push(route.request().postDataJSON());
      await route.fulfill({ status: 204, body: '' });
    });

    await page.goto('/editor/?template=gantt-starter');
    await expect(page.locator('#document-title')).toHaveValue('Gantt chart');
    await expect.poll(() => new URL(page.url()).search).toBe('');
    await page.waitForTimeout(200);
    expect(reportedBodies).toEqual([]);

    await page.goto('/privacy/');
    await expect(page.getByLabel('Share privacy-minimized template usage')).toHaveCount(0);
    await expect(page.locator('a[href*="settings=telemetry"]')).toHaveCount(1);
    await page.goto('/editor/?settings=telemetry');
    const sharing = page.getByLabel('Share privacy-minimized template usage');
    await expect(sharing).not.toBeChecked();
    await sharing.check();
    await expect(page.locator('[data-template-telemetry-status]')).toHaveText(
      'Sharing is on for future template applications.',
    );

    await page.goto('/editor/?template=sequence-starter');
    await expect(page.locator('#document-title')).toHaveValue('Sequence diagram');
    await expect.poll(() => reportedBodies.length).toBe(1);
    expect(reportedBodies[0]).toMatchObject({
      schemaVersion: 1,
      events: [
        {
          kind: 'template_applied',
          templateId: 'sequence-starter',
          catalogVersion: '11.16.1-v5',
        },
      ],
    });
    const serialized = JSON.stringify(reportedBodies[0]);
    expect(serialized).not.toMatch(
      /source|title|document|fragment|query|search|filter|referrer|userAgent/iu,
    );

    await page.reload({ waitUntil: 'networkidle' });
    expect(reportedBodies).toHaveLength(1);
    reportedBodies.length = 0;
    await page.addInitScript(() => {
      Object.defineProperty(window.navigator, 'globalPrivacyControl', {
        configurable: true,
        get: () => true,
      });
    });
    await page.goto('/editor/?settings=telemetry');
    await expect(sharing).toBeDisabled();
    await expect(sharing).not.toBeChecked();
    await expect(page.locator('[data-template-telemetry-status]')).toContainText(
      'Global Privacy Control',
    );

    await page.goto('/editor/?template=class-starter');
    await expect(page.locator('#document-title')).toHaveValue('Class diagram');
    await page.waitForTimeout(200);
    expect(reportedBodies).toEqual([]);
  });
  test('collector failure leaves drafts editable and opt-out drops unsent events', async ({
    page,
  }) => {
    const endpoint = '**/api/telemetry/v1/template-uses';
    await page.route(endpoint, (route) => route.fulfill({ status: 503, body: '' }));
    await page.goto('/editor/?settings=telemetry');
    const sharing = page.getByLabel('Share privacy-minimized template usage');
    await sharing.check();
    const failure = page.waitForResponse(endpoint);
    await page.goto('/editor/?template=gantt-starter');
    expect((await failure).status()).toBe(503);
    await expect(page.getByLabel('Mermaid diagram source')).toBeEditable();
    await expect.poll(() => queueLength(page)).toBe(1);
    await page.getByLabel('Editor settings').click();
    await sharing.uncheck();
    await expect.poll(() => queueLength(page)).toBe(0);
    await sharing.check();
    await page.getByLabel('Editor settings').click();
    await page.getByRole('button', { name: 'Clear local data' }).click();
    await page
      .getByRole('dialog', { name: 'Clear all local data?' })
      .getByRole('button', { name: 'Clear local data' })
      .click();
    await expect(sharing).not.toBeChecked();
    await expect.poll(() => queueLength(page)).toBe(0);
  });
});
