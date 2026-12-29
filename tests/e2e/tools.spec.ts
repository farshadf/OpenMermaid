import { expect, test } from '@playwright/test';
import { tools } from '../../src/data/tools';
import AxeBuilder from '@axe-core/playwright';

const source = 'flowchart LR\n  A["Café"] --> B["東京"]';

test('cleaner keeps keyboard users in control through review and cancellation', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'One axe scan for the shared tool dialog');
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/editor/?tool=clean');
  const dialog = page.getByRole('dialog', { name: 'Mermaid source cleaner' });
  const paste = dialog.getByLabel('Pasted source');
  const draft = await page.getByLabel('Mermaid diagram source').inputValue();
  await paste.fill(['```mermaid', '%% keep my comment', source, '```'].join('\n'));
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Preview changes' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog.getByLabel('Proposed source')).toHaveValue('%% keep my comment\n' + source);
  await expect(dialog.getByLabel('Proposed source')).toBeFocused();
  expect(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  const result = await new AxeBuilder({ page }).exclude('iframe').analyze();
  expect(
    result.violations.filter(({ impact }) => impact === 'serious' || impact === 'critical'),
  ).toEqual([]);
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Apply cleanup' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('button', { name: 'Open new draft and validate' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'Undo cleanup' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('button', { name: 'Preview changes' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByLabel('Mermaid diagram source')).toHaveValue(draft);
});

for (const tool of tools) {
  test(`${tool.id} uses a separate draft and requires explicit changes`, async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (request) => {
      if (
        request.url().startsWith('http') &&
        (new URL(request.url()).hostname !== '127.0.0.1' ||
          request.method() !== 'GET' ||
          request.url().includes('Caf'))
      )
        requests.push(request.url());
    });
    const downloads: string[] = [];
    page.on('download', (download) => downloads.push(download.suggestedFilename()));
    await page.goto('/editor/');
    const editor = page.getByLabel('Mermaid diagram source');
    await expect(editor).toBeVisible();
    const original = await editor.inputValue();
    await page.goto(`/tools/${tool.id}/`);
    await page.getByRole('link', { name: tool.action, exact: true }).click();
    const modal = page.getByRole('dialog', { name: tool.title });
    await expect(modal).toBeVisible();
    expect(new URL(page.url()).search).toBe('');
    const input = modal.locator('textarea').first();
    const submit = modal.getByRole('button', { name: 'Open new draft and validate' });
    if (tool.id === 'clean') {
      const wrapped = ['```mermaid', source, '```'].join('\n');
      const preview = modal.getByRole('button', { name: 'Preview changes' });
      await input.fill(wrapped + '\n' + wrapped);
      await preview.click();
      await expect(modal.getByRole('alert')).toContainText('one Mermaid block');
      await input.fill(wrapped);
      await preview.click();
      await expect(input).toHaveValue(wrapped);
      const apply = modal.getByRole('button', { name: 'Apply cleanup' });
      await apply.click();
      await expect(input).toHaveValue(source);
      await modal.getByRole('button', { name: 'Undo cleanup' }).click();
      await expect(input).toHaveValue(wrapped);
      await preview.click();
      await apply.click();
    } else {
      await input.fill('x'.repeat(50001));
      await expect(submit).toBeDisabled();
      await input.fill(source);
    }
    await expect(editor).toHaveValue(original);
    await submit.click();
    await expect(modal).toBeHidden();
    await expect(page.locator('.render-state')).toHaveAttribute('data-state', 'ready', {
      timeout: 30000,
    });
    expect(downloads).toEqual([]);
    if (tool.id === 'svg' || tool.id === 'png') {
      await page
        .getByRole('button', { name: /^Export/u })
        .first()
        .click();
      const finished = page.waitForEvent('download');
      await page
        .getByRole('button', { name: tool.id === 'svg' ? /Sanitized SVG/u : /Download PNG/u })
        .click();
      expect((await finished).suggestedFilename()).toMatch(new RegExp('\\.' + tool.id + '$', 'u'));
    }
    expect(requests).toEqual([]);
  });
}

test('unsupported input remains available for repair without executing labels', async ({
  page,
}) => {
  const dialogs: string[] = [];
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.type());
    void dialog.dismiss();
  });
  await page.goto('/editor/?tool=validate');
  const bad = 'unknownSyntax\n<script>alert(1)</script>';
  await page.getByLabel('Mermaid input').fill(bad);
  await page.getByRole('button', { name: 'Open new draft and validate' }).click();
  await expect(page.locator('.render-state')).toHaveAttribute('data-state', 'error', {
    timeout: 30000,
  });
  if (await page.getByRole('tab', { name: 'Source' }).isVisible())
    await page.getByRole('tab', { name: 'Source' }).click();
  await expect(page.getByLabel('Mermaid diagram source')).toHaveValue(bad);
  expect(dialogs).toEqual([]);
});
