import { readFile } from 'node:fs/promises';
import { expect, test, type Locator } from '@playwright/test';
import { getTemplate, type TemplateSlug } from '../../src/data/templates';
import { readLibrary, studioSource } from './fixtures/studio-library';

interface Scenario {
  slug: TemplateSlug;
  change: (form: Locator) => Promise<void>;
  outcome: string;
  rendered: string;
  check: (source: string) => void;
}

// Keep these outcomes independent of the form generators.
const scenarios: Scenario[] = [
  {
    slug: 'release-gate-recipe',
    async change(form) {
      await form.locator('#guided-gate').selectOption('tests');
      await form.locator('#guided-failure').selectOption('stop');
      await form.locator('#guided-rollback').uncheck();
    },
    outcome: 'A failure stops this release.',
    rendered: 'stop release',
    check(source) {
      expect(source).toContain('Candidate --> Verified: tests pass');
      expect(source).toContain('Blocked --> [*]: stop release');
      expect(source).not.toMatch(/Blocked --> (?:Candidate|Verified|Released)|RolledBack/u);
    },
  },
  {
    slug: 'incident-triage-recipe',
    async change(form) {
      await form.locator('#guided-severity').selectOption('priority');
      await form.locator('#guided-lead').fill('Duty manager');
      await form.locator('#guided-responder').fill('Desk');
    },
    outcome: 'P1 pages Duty manager. P2 goes to Desk.',
    rendered: 'Duty manager',
    check(source) {
      expect(source).toContain('Severity{Priority?}');
      expect(source).toContain('Severity -->|P1| Page["Page Duty manager"]');
      expect(source).toContain('Severity -->|P2| Queue["Assign Desk"]');
      expect(source).toContain('Confirm -->|No| Close[Document and close]');
    },
  },
  {
    slug: 'api-retry-recipe',
    async change(form) {
      await form.locator('#guided-attempts').fill('2');
      await form.locator('#guided-delay').fill('5');
      await form.locator('#guided-fallback').selectOption('queue');
    },
    outcome: 'At most 2 attempts. Success stops retries.',
    rendered: 'Queue for review',
    check(source) {
      expect(source).toContain('loop Up to 2 attempts');
      expect(source).toContain('break Success');
      expect(source).toContain('Client->>Client: Retry waits 5s\n');
      expect(source).not.toContain('10s');
      expect(source).toContain('Client->>Client: Queue for review');
    },
  },
  {
    slug: 'order-schema-recipe',
    async change(form) {
      await form.locator('#guided-drafts').check();
      await form.locator('#guided-repeated').check();
    },
    outcome: 'Line numbers let a product appear more than once.',
    rendered: 'line_number',
    check(source) {
      expect(source).toContain('PURCHASE ||--o{ LINE : includes');
      expect(source).toContain('int line_number PK');
      expect(source).toContain('int product_id FK');
      expect(source).not.toContain('int product_id PK');
    },
  },
];

for (const scenario of scenarios) {
  test(
    scenario.slug + ' renders, downloads, and saves the same customized example',
    async ({ page }) => {
      const template = getTemplate(scenario.slug);
      if (!template) throw new Error('Missing template ' + scenario.slug);
      await page.goto('/editor/?customize=' + scenario.slug);
      const form = page.locator('dialog.guided');
      const open = form.getByRole('button', { name: 'Open in full editor' });
      const generated = form.getByLabel('Generated Mermaid source');
      await form.getByText('Generated source', { exact: true }).click();
      await expect(generated).toHaveValue(template.source);
      await expect(open).toBeEnabled({ timeout: 20000 });
      const before = await readLibrary(page);

      await scenario.change(form);
      await expect(form.locator('.guided-result')).toContainText(scenario.outcome, {
        timeout: 20000,
      });
      await expect(open).toBeEnabled();
      const source = await generated.inputValue();
      expect(source).not.toBe(template.source);
      scenario.check(source);
      const preview = form.getByRole('tab', { name: 'Preview' });
      if (await preview.isVisible()) await preview.click();
      await expect(form.locator('.render-state')).toHaveAttribute('data-state', 'ready');
      await expect(
        form.frameLocator('iframe.preview-frame').locator('[data-renderer-scene] svg'),
      ).toContainText(scenario.rendered);

      const pending = page.waitForEvent('download');
      await form.getByRole('button', { name: 'Download .mmd' }).click();
      const file = await pending;
      expect(file.suggestedFilename()).toMatch(/\.mmd$/u);
      expect(await readFile(await file.path(), 'utf8')).toBe(source);
      expect(await readLibrary(page)).toEqual(before);

      await open.click();
      await expect(page).toHaveURL(/\/editor\/$/u);
      await expect(studioSource(page)).toHaveValue(source);
      await page.reload();
      await expect(studioSource(page)).toHaveValue(source);
      const after = await readLibrary(page);
      expect(after).toHaveLength(before.length + 1);
      expect(after).toEqual(expect.arrayContaining(before));
      expect(after.filter((doc) => doc.source === source)).toHaveLength(1);
    },
  );
}
