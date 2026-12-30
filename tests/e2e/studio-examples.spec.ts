import { expect, test } from '@playwright/test';
import { recipeSlugs } from '../fixtures/catalogue';
import { getTemplate } from '../../src/data/templates';

const capture = process.env.OPEN_MERMAID_CAPTURE_CATALOGUE === 'true';

for (const slug of recipeSlugs) {
  test(slug + ' has a matching detail, source and live preview', async ({ browserName, page }) => {
    test.skip(
      browserName !== 'chromium',
      'Changed examples run across browsers in the scenario suites.',
    );
    const example = getTemplate(slug);
    if (!example) throw new Error('Missing reviewed example: ' + slug);
    const external: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.protocol.startsWith('http') && !['127.0.0.1', 'localhost'].includes(url.hostname))
        external.push(url.origin);
    });
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.emulateMedia({
        colorScheme: width === 320 ? 'dark' : 'light',
        reducedMotion: 'reduce',
      });
      await page.goto('/templates/' + slug + '/');
      const heading = page.locator('main header');
      await expect(heading.locator('h1')).toHaveText(example.question);
      await expect(heading.getByText('Open in editor')).toHaveAttribute(
        'href',
        '/editor/?template=' + slug,
      );
      expect(await page.locator('.source-block code').first().textContent()).toBe(example.source);
      const image = page.locator('.static-diagram img').first();
      await expect(image).toHaveAttribute('src', '/examples/templates/' + slug + '.svg');
      await image.evaluate(async (img: HTMLImageElement) => img.decode());
      expect(await page.locator('html').evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      if (capture)
        await image.screenshot({
          path: 'output/playwright/' + slug + '-detail-' + String(width) + '.png',
        });
      await heading.getByText('Customize visually').click();
      const form = page.locator('dialog.guided');
      await expect(form.getByRole('button', { name: 'Open in full editor' })).toBeEnabled({
        timeout: 15000,
      });
      expect(await form.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(width);
      await form.locator('summary').click();
      await expect(form.getByLabel('Generated Mermaid source')).toHaveValue(example.source);
      if (width === 320) await form.getByRole('tab', { name: 'Preview' }).click();
      const preview = form
        .frameLocator('iframe.preview-frame')
        .locator('[data-renderer-scene] svg');
      await expect(preview).toBeVisible();
      if (width === 1280) {
        const stage = form.locator('.preview-stage');
        const actions = form.locator('.pane-actions');
        const bounds = await stage.boundingBox();
        const rail = await actions.boundingBox();
        if (!bounds || !rail) throw Error('Missing desktop preview or controls');
        expect(bounds.height).toBeGreaterThanOrEqual(600);
        expect(rail.x).toBeGreaterThanOrEqual(bounds.x + bounds.width);
        await expect(actions).toBeInViewport({ ratio: 1 });
        await expect(form.locator('.guided-result')).toBeInViewport({ ratio: 1 });
        await expect(form.getByRole('button', { name: 'Open in full editor' })).toBeInViewport({
          ratio: 1,
        });
      }
      if (capture)
        await form
          .locator('.preview-stage')
          .screenshot({ path: 'output/playwright/' + slug + '-live-' + String(width) + '.png' });
    }
    expect(external).toEqual([]);
  });
}
