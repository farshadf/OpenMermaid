import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import type { PurchaseFields } from '../../src/lib/templates/business';
import type { DecisionFields } from '../../src/lib/templates/identity';
import type { ReleaseFields } from '../../src/lib/templates/release-plan';
import { studioSource } from './fixtures/studio-library';

// Independent answer keys for the three participant cards in docs/V3_PILOT.md.
// These verify editable output, not how quickly a first-time user finds it.
const tasks = [
  {
    query: 'release schedule',
    slug: 'release-gantt-recipe',
    fields: { notes: '6' } satisfies Pick<ReleaseFields, 'notes'>,
    outcome: 'March 8, 2027',
    rendered: 'Launch',
    check(source: string) {
      expect(source).toContain('Freeze :freeze, 2027-03-01, 1d');
      expect(source).toContain('Tests :tests, after freeze, 4d');
      expect(source).toContain('Notes :notes, after freeze, 6d');
      expect(source).toContain('Launch :milestone, launch, after tests notes, 0d');
      expect(source).not.toContain('excludes');
    },
  },
  {
    query: 'failed login',
    slug: 'sign-in-decisions',
    fields: { attempts: '3' } satisfies Pick<DecisionFields, 'attempts'>,
    outcome: 'Failure 3 denies access.',
    rendered: '3 failures reached?',
    check(source: string) {
      expect(source).toContain('Check -->|Yes| Access[Grant access]');
      expect(source).toContain('Check -->|No| Limit{3 failures reached?}');
      expect(source).toContain('Limit -->|No| Retry[Try again]');
      expect(source).toContain('Retry --> Check');
      expect(source).toContain('Limit -->|Yes| Denied[Access denied]');
      expect(source).toContain('Denied --> Recover[Offer account recovery]');
      expect(source).not.toMatch(/Recover -->|Denied --> Access/u);
    },
  },
  {
    query: 'a purchase request',
    slug: 'purchase-approval',
    fields: { threshold: '750', amount: '750' } satisfies Pick<
      PurchaseFields,
      'threshold' | 'amount'
    >,
    outcome: 'Manager and Finance approval are required.',
    rendered: 'Purchase 750',
    check(source: string) {
      expect(source).toContain('Request["Purchase 750"] --> First{"Manager approves?"}');
      expect(source).toContain('First -->|No| Reject[Decline]');
      expect(source).toContain('First -->|Yes| Limit{At least 750?}');
      expect(source).toContain('Limit -->|No| Approve[Approve]');
      expect(source).toContain('Limit -->|Yes| Second{"Finance approves?"}');
      expect(source).toContain('Second -->|Yes| Approve');
      expect(source).toContain('Second -->|No| Reject');
      expect(source).not.toContain('Reject -->');
    },
  },
];

for (const task of tasks) {
  test('reopen the ' + task.slug + ' trial file in a clean profile', async ({ page, browser }) => {
    test.setTimeout(60000);
    await page.goto('/templates/');
    await page.getByLabel('Search the catalogue').fill(task.query);
    const first = page.locator('[data-template-card]').first();
    await expect(first).toHaveAttribute('data-slug', task.slug);
    // Let the deferred card lay out before targeting its link in WebKit.
    await first.evaluate((card) => card.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const customize = first.getByRole('link', { name: 'Customize visually' });
    await expect(customize).toBeInViewport();
    await customize.click();
    await expect(page).toHaveURL('/editor/?customize=' + task.slug);
    const form = page.locator('dialog.guided');
    for (const [field, value] of Object.entries(task.fields)) {
      await form.locator('#guided-' + field).fill(value);
    }
    await expect(form.locator('.guided-result')).toContainText(task.outcome, { timeout: 15000 });
    const download = page.waitForEvent('download');
    await form.getByRole('button', { name: 'Download .mmd' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/\.mmd$/u);
    const buffer = await readFile(await file.path());
    const source = buffer.toString('utf8');
    task.check(source);

    const fresh = await browser.newContext();
    try {
      const editor = await fresh.newPage();
      await editor.goto(new URL('/editor/', page.url()).href);
      await expect(studioSource(editor)).toBeVisible();
      await editor.locator('input[type=file]').setInputFiles({
        name: file.suggestedFilename(),
        mimeType: 'text/plain',
        buffer,
      });
      await expect(studioSource(editor)).toHaveValue(source);
      const preview = editor.getByRole('tab', { name: 'Preview' });
      if (await preview.isVisible()) await preview.click();
      const svg = editor.frameLocator('iframe.preview-frame').locator('[data-renderer-scene] svg');
      await expect(svg).toContainText(task.rendered, { timeout: 15000 });
      if (task.slug === 'release-gantt-recipe')
        await expect(svg.locator('.tick text').last()).toHaveText('08');
    } finally {
      await fresh.close();
    }
  });
}
