import { readFile, writeFile } from 'node:fs/promises';
import { expect, test, type Locator } from '@playwright/test';
import { getTemplate, type TemplateSlug } from '../../../src/data/templates';
import { readLibrary, studioSource } from './studio-library';

interface Scenario {
  slug: TemplateSlug;
  change: (form: Locator) => Promise<void>;
  outcome: string;
  rendered: string;
  check: (source: string) => void;
}

export function testGuidedScenarios(scenarios: readonly Scenario[]) {
  for (const scenario of scenarios) {
    test(
      scenario.slug + ' renders, downloads, and saves the same customized example',
      async ({ page }) => {
        const template = getTemplate(scenario.slug);
        if (!template) throw new Error('Missing template ' + scenario.slug);
        const review = process.env.OM_STUDIO_REVIEW_DIR;
        if (review) await page.setViewportSize({ width: 1600, height: 1080 });
        await page.goto('/editor/?customize=' + scenario.slug);
        const form = page.locator('dialog.guided');
        const open = form.getByRole('button', { name: 'Open in full editor' });
        const generated = form.getByLabel('Generated Mermaid source');
        const diagram = form
          .frameLocator('iframe.preview-frame')
          .locator('[data-renderer-scene] svg');
        await form.getByText('Generated source', { exact: true }).click();
        await expect(generated).toHaveValue(template.source);
        await expect(open).toBeEnabled({ timeout: 20000 });
        const before = await readLibrary(page);
        if (review) {
          await expect(diagram).toBeVisible();
          await diagram.screenshot({ path: review + '/' + scenario.slug + '-before.png' });
        }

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
        await expect(diagram).toContainText(scenario.rendered);

        const pending = page.waitForEvent('download');
        await form.getByRole('button', { name: 'Download .mmd' }).click();
        const file = await pending;
        expect(file.suggestedFilename()).toMatch(/\.mmd$/u);
        expect(await readFile(await file.path(), 'utf8')).toBe(source);
        expect(await readLibrary(page)).toEqual(before);
        if (review) {
          await diagram.screenshot({ path: review + '/' + scenario.slug + '-after.png' });
          await writeFile(
            review + '/' + scenario.slug + '.json',
            JSON.stringify({
              source,
              outcome: await form.locator('.guided-result').innerText(),
            }),
            { flag: 'wx' },
          );
        }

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
}
