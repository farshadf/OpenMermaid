import { readFile } from 'node:fs/promises';

import { expect, test, type Download, type Page } from '@playwright/test';

import { studioSource } from './fixtures/studio-library';

const LARGE_HORIZONTAL_DIAGRAM = `flowchart LR
  A01[First planning step] --> A02[Second planning step]
  A02 --> A03[Third planning step]
  A03 --> A04[Fourth planning step]
  A04 --> A05[Fifth planning step]
  A05 --> A06[Sixth planning step]
  A06 --> A07[Seventh planning step]
  A07 --> A08[Eighth planning step]
  A08 --> A09[Ninth planning step]
  A09 --> A10[Tenth planning step]
  A10 --> A11[Eleventh planning step]
  A11 --> A12[Twelfth planning step]`;

const LARGE_VERTICAL_DIAGRAM = `flowchart TD
  A01[First review step] --> A02[Second review step]
  A02 --> A03[Third review step]
  A03 --> A04[Fourth review step]
  A04 --> A05[Fifth review step]
  A05 --> A06[Sixth review step]
  A06 --> A07[Seventh review step]
  A07 --> A08[Eighth review step]
  A08 --> A09[Ninth review step]
  A09 --> A10[Tenth review step]
  A10 --> A11[Eleventh review step]
  A11 --> A12[Twelfth review step]`;

const PNG_DIAGRAM = `flowchart LR
  Source[Open Mermaid source] --> Export[Browser PNG export]`;

interface ViewportState {
  readonly scale: number;
  readonly x: number;
  readonly y: number;
}

interface DecodedPng {
  readonly width: number;
  readonly height: number;
  readonly corners: readonly (readonly number[])[];
}

const expectedBackgroundPixels = {
  light: [255, 255, 255, 255],
  dark: [11, 16, 32, 255],
} as const;

async function openRenderedEditor(
  page: Page,
  source: string,
  renderTimeout = 30_000,
): Promise<void> {
  await page.goto('/editor/');
  await page.getByLabel('Mermaid diagram source').fill(source);
  await expect(page.locator('.render-state')).toHaveAttribute('data-state', 'ready', {
    timeout: renderTimeout,
  });
  await expect(
    page.frameLocator('iframe.preview-frame').locator('[data-renderer-scene] svg'),
  ).toHaveCount(1);
}

async function readViewportState(page: Page): Promise<ViewportState> {
  return page
    .frameLocator('iframe.preview-frame')
    .locator('[data-renderer-scene]')
    .evaluate((scene) => {
      const matrix = new DOMMatrix((scene as HTMLElement).style.transform);
      const normalize = (value: number) =>
        Math.abs(value) < 0.000001 ? 0 : Number(value.toFixed(6));
      return {
        x: normalize(matrix.e),
        y: normalize(matrix.f),
        scale: normalize(matrix.a),
      };
    });
}

async function readFitGeometry(page: Page): Promise<{
  centeredDelta: number;
  contained: boolean;
  fitError: number;
}> {
  return page
    .frameLocator('iframe.preview-frame')
    .locator('[data-renderer-surface]')
    .evaluate((surface) => {
      const svg = surface.querySelector('[data-renderer-scene] svg');
      if (!(svg instanceof SVGSVGElement)) throw new Error('Preview SVG is missing.');
      const surfaceBounds = surface.getBoundingClientRect();
      const svgBounds = svg.getBoundingClientRect();
      // Total padding per axis grows from 24px at 320px to 64px at 520px.
      // One axis must fill that inset exactly and neither may overshoot.
      const available = (length: number) =>
        length - Math.min(64, Math.max(24, 24 + (length - 320) / 5));
      const horizontalCenterDelta = Math.abs(
        svgBounds.left + svgBounds.width / 2 - (surfaceBounds.left + surfaceBounds.width / 2),
      );
      const verticalCenterDelta = Math.abs(
        svgBounds.top + svgBounds.height / 2 - (surfaceBounds.top + surfaceBounds.height / 2),
      );
      return {
        centeredDelta: Math.max(horizontalCenterDelta, verticalCenterDelta),
        contained:
          svgBounds.left >= surfaceBounds.left &&
          svgBounds.top >= surfaceBounds.top &&
          svgBounds.right <= surfaceBounds.right &&
          svgBounds.bottom <= surfaceBounds.bottom,
        fitError: Math.abs(
          Math.min(
            available(surfaceBounds.width) - svgBounds.width,
            available(surfaceBounds.height) - svgBounds.height,
          ),
        ),
      };
    });
}

async function expectPreviewToFit(page: Page): Promise<void> {
  await expect.poll(async () => (await readFitGeometry(page)).contained).toBe(true);
  await expect.poll(async () => (await readFitGeometry(page)).centeredDelta).toBeLessThan(2);
  await expect.poll(async () => (await readFitGeometry(page)).fitError).toBeLessThanOrEqual(2);
}

async function downloadBytes(download: Download): Promise<Buffer> {
  const path = await download.path();
  expect(path).not.toBeNull();
  return readFile(path);
}

function readSvgDimensions(markup: string): { width: number; height: number } {
  const viewBox = /\bviewBox=["']([^"']+)["']/iu
    .exec(markup)?.[1]
    ?.trim()
    .split(/[\s,]+/u)
    .map(Number);
  if (
    viewBox?.length !== 4 ||
    !viewBox.every(Number.isFinite) ||
    viewBox[2] === undefined ||
    viewBox[3] === undefined ||
    viewBox[2] <= 0 ||
    viewBox[3] <= 0
  ) {
    throw new Error('The exported SVG does not expose positive viewBox dimensions.');
  }
  return { width: viewBox[2], height: viewBox[3] };
}

async function decodePng(page: Page, bytes: Buffer): Promise<DecodedPng> {
  return page.evaluate(async (base64) => {
    const binary = atob(base64);
    const encoded = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([encoded], { type: 'image/png' }));
    try {
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (context === null) throw new Error('Canvas pixel inspection is unavailable.');
      context.drawImage(bitmap, 0, 0);
      const points = [
        [0, 0],
        [bitmap.width - 1, 0],
        [0, bitmap.height - 1],
        [bitmap.width - 1, bitmap.height - 1],
      ] as const;
      return {
        width: bitmap.width,
        height: bitmap.height,
        corners: points.map(([x, y]) => [...context.getImageData(x, y, 1, 1).data]),
      };
    } finally {
      bitmap.close();
    }
  }, bytes.toString('base64'));
}

test('desktop guided handoff keeps edited tasks through undo, reload, export and sharing', async ({
  page,
  browser,
}, testInfo) => {
  test.skip(testInfo.project.name === 'mobile-webkit', 'Desktop editor workflow.');
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Employee onboarding' }).click();
  await expect(page.getByLabel('Search the catalogue')).toHaveValue('Employee onboarding');
  const match = page.locator('[data-template-card]');
  await expect(match).toHaveCount(1);
  await expect(match).toHaveAttribute('data-slug', 'employee-onboarding');
  await match.getByRole('link', { name: 'Customize visually' }).click();
  const form = page.locator('dialog.guided');
  await expect(form).toBeVisible({ timeout: 15_000 });
  await form.getByLabel('Equipment owner').fill('Studio');
  await form.getByLabel('Equipment days').fill('5');
  await expect(form.locator('.guided-result')).toContainText('March 6, 2027', { timeout: 15000 });
  await form.getByText('Generated source', { exact: true }).click();
  const source = await form.getByLabel('Generated Mermaid source').inputValue();
  expect(source).toContain('Studio equipment :kit, 2027-03-01, 5d');
  await form.getByRole('button', { name: 'Open in full editor' }).click();
  await expect(page).toHaveURL('/editor/');
  await expect(studioSource(page)).toHaveValue(source);
  const frame = page.frameLocator('iframe.preview-frame');
  const svg = frame.locator('[data-renderer-scene] svg');
  await expect(svg).toContainText('Studio equipment', { timeout: 15000 });
  await page.getByRole('button', { name: 'Reset view' }).click();
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await expect.poll(async () => (await readViewportState(page)).scale).toBeCloseTo(1.2, 5);
  const before = await readViewportState(page);
  await frame
    .locator('[data-renderer-surface]')
    .dispatchEvent('wheel', { deltaX: 32, deltaY: 48, deltaMode: 0, clientX: 100, clientY: 100 });
  await expect.poll(async () => (await readViewportState(page)).x).not.toBe(before.x);
  await page.getByRole('button', { name: 'Fit diagram' }).click();
  await expectPreviewToFit(page);

  await page.getByRole('button', { name: 'Enable advanced editor' }).click();
  await page.locator('.cm-content').click();
  const mod = process.platform === 'darwin' ? 'Meta' : 'Control';
  await page.keyboard.press(mod + '+A');
  await page.keyboard.insertText(source.replace('Studio equipment', 'Changed equipment'));
  await expect(svg).toContainText('Changed equipment');
  await page.keyboard.press(mod + '+Z');
  await expect(svg).toContainText('Studio equipment');
  await expect(page.locator('.save-state')).toHaveAttribute('data-state', 'saved');
  await page.reload();
  await expect(studioSource(page)).toHaveValue(source);
  await expect(page.getByRole('button', { name: 'Render preview' })).toBeVisible();
  await page.getByRole('button', { name: 'Export diagram' }).click();
  const dialog = page.getByRole('dialog', { name: 'Export diagram' });
  const downloadSvg = dialog.getByRole('button', { name: /Sanitized SVG/ });
  await expect(downloadSvg).toBeEnabled({ timeout: 20000 });
  const current = await svg.elementHandle();
  if (!current) throw new Error('Missing preview after opening export.');
  await dialog.getByLabel('PNG background').selectOption('light');
  const [svgDownload] = await Promise.all([page.waitForEvent('download'), downloadSvg.click()]);
  const xml = (await downloadBytes(svgDownload)).toString('utf8');
  expect(xml).toContain('Studio equipment');
  expect(xml).not.toContain('Changed equipment');
  const size = readSvgDimensions(xml);
  await dialog.getByLabel('PNG scale').selectOption('2');
  const [pngDownload] = await Promise.all([
    page.waitForEvent('download'),
    dialog.getByRole('button', { name: /Download PNG at 2×/ }).click(),
  ]);
  const decoded = await decodePng(page, await downloadBytes(pngDownload));
  expect(decoded.width).toBe(Math.ceil(size.width * 2));
  expect(decoded.height).toBe(Math.ceil(size.height * 2));
  for (const pixel of decoded.corners) expect(pixel).toEqual(expectedBackgroundPixels.light);
  expect(await current.evaluate((node) => node.isConnected)).toBe(true);
  await dialog.getByRole('button', { name: 'Close dialog' }).click();

  await page.getByRole('button', { name: 'Share snapshot' }).click();
  const share = await page.getByLabel('Share URL').inputValue();
  const context = await browser.newContext();
  try {
    const recipient = await context.newPage();
    await recipient.goto(share);
    await expect(studioSource(recipient)).toHaveValue(source);
    await expect(recipient).toHaveURL(/\/editor\/$/u);
    await expect(recipient.locator('dialog.guided')).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test.describe('preview interaction and PNG export contracts', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Deep byte checks run in Chromium.');

  test('operates zoom, fit, reset, wheel pan, and fullscreen from the real preview', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openRenderedEditor(page, LARGE_HORIZONTAL_DIAGRAM);

    const separator = page.getByRole('separator', {
      name: 'Resize source and preview panes',
    });
    await expect(separator).toHaveAttribute('aria-valuenow', '50');
    await separator.press('End');
    await expect(separator).toHaveAttribute('aria-valuenow', '75');
    await separator.press('Home');
    await expect(separator).toHaveAttribute('aria-valuenow', '25');

    const zoomOut = page.getByRole('button', { name: 'Zoom out' });
    const zoomIn = page.getByRole('button', { name: 'Zoom in' });
    const fit = page.getByRole('button', { name: 'Fit diagram' });
    const reset = page.getByRole('button', { name: 'Reset view' });
    const fullscreen = page.getByRole('button', { name: 'Fullscreen preview' });
    await expect(zoomOut).toBeEnabled();
    await expect(zoomIn).toBeEnabled();
    await expect(fit).toBeEnabled();
    await expect(reset).toBeEnabled();
    await expect(fullscreen).toBeEnabled();

    await reset.click();
    await expect.poll(() => readViewportState(page)).toEqual({ scale: 1, x: 0, y: 0 });

    await zoomIn.click();
    await expect.poll(async () => (await readViewportState(page)).scale).toBeCloseTo(1.2, 5);
    await expect(
      page.frameLocator('iframe.preview-frame').locator('[data-renderer-status]'),
    ).toHaveText('Preview zoom 120%.');

    await zoomOut.click();
    await expect.poll(async () => (await readViewportState(page)).scale).toBeCloseTo(1, 5);

    const surface = page.frameLocator('iframe.preview-frame').locator('[data-renderer-surface]');
    await surface.dispatchEvent('wheel', {
      deltaX: 32,
      deltaY: 48,
      deltaMode: 0,
      clientX: 100,
      clientY: 100,
    });
    await expect.poll(() => readViewportState(page)).toEqual({ scale: 1, x: -32, y: -48 });

    await reset.click();
    await expect.poll(() => readViewportState(page)).toEqual({ scale: 1, x: 0, y: 0 });
    await surface.focus();
    await surface.press('ArrowRight');
    await expect.poll(async () => (await readViewportState(page)).x).toBe(-24);
    await surface.press('=');
    await expect.poll(async () => (await readViewportState(page)).scale).toBeCloseTo(1.2, 5);
    await surface.press('0');
    await expect.poll(() => readViewportState(page)).toEqual({ scale: 1, x: 0, y: 0 });
    await surface.press('f');
    await expectPreviewToFit(page);

    await reset.click();
    await fit.click();
    await expectPreviewToFit(page);

    const iframe = page.locator('iframe.preview-frame');
    await expect(iframe).toHaveAttribute('sandbox', 'allow-scripts');
    await expect(iframe).toHaveAttribute('allow', 'fullscreen');
    expect(await page.evaluate(() => document.fullscreenEnabled)).toBe(true);
    await fullscreen.click();
    await expect
      .poll(() =>
        page.evaluate(
          () => document.fullscreenElement?.classList.contains('preview-frame') ?? false,
        ),
      )
      .toBe(true);
    await page.evaluate(() => document.exitFullscreen());
    await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true);
  });

  test('exports 1x, 2x, and 3x PNG bytes with transparent, light, and dark backgrounds', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openRenderedEditor(page, PNG_DIAGRAM);
    await page.locator('#document-title').fill('PNG matrix');
    await page.getByRole('button', { name: /Export/ }).click();

    const [svgDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Sanitized SVG/ }).click(),
    ]);
    const svgDimensions = readSvgDimensions((await downloadBytes(svgDownload)).toString('utf8'));

    for (const background of ['transparent', 'light', 'dark'] as const) {
      await page.getByLabel('PNG background').selectOption(background);
      await expect(page.getByRole('button', { name: /Download PNG/ })).toBeEnabled({
        timeout: 30_000,
      });

      for (const scale of [1, 2, 3] as const) {
        await page.getByLabel('PNG scale').selectOption(String(scale));
        const [download] = await Promise.all([
          page.waitForEvent('download'),
          page.getByRole('button', { name: `Download PNG at ${String(scale)}×` }).click(),
        ]);
        expect(download.suggestedFilename()).toBe('PNG matrix.png');
        const bytes = await downloadBytes(download);

        expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
        expect(bytes.subarray(12, 16).toString('ascii')).toBe('IHDR');
        expect(bytes.subarray(-8, -4).toString('ascii')).toBe('IEND');

        const expectedWidth = Math.ceil(svgDimensions.width * scale);
        const expectedHeight = Math.ceil(svgDimensions.height * scale);
        expect(bytes.readUInt32BE(16)).toBe(expectedWidth);
        expect(bytes.readUInt32BE(20)).toBe(expectedHeight);

        const decoded = await decodePng(page, bytes);
        expect(decoded.width).toBe(expectedWidth);
        expect(decoded.height).toBe(expectedHeight);
        for (const pixel of decoded.corners) {
          if (background === 'transparent') {
            expect(pixel[3]).toBe(0);
          } else {
            expect(pixel).toEqual(expectedBackgroundPixels[background]);
          }
        }
      }
    }
  });
});

test('fit centers and contains a tall diagram at the largest useful scale', async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000);
  await openRenderedEditor(page, LARGE_VERTICAL_DIAGRAM, 60_000);
  if (testInfo.project.name === 'mobile-webkit') {
    await page.getByRole('tab', { name: 'Preview' }).click();
  }
  await page.getByRole('button', { name: 'Reset view' }).click();
  await page.getByRole('button', { name: 'Fit diagram' }).click();
  await expectPreviewToFit(page);
});

test('supports touch panning and two-pointer pinch zoom in mobile WebKit', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-webkit', 'The touch contract runs on mobile WebKit.');

  await openRenderedEditor(page, LARGE_HORIZONTAL_DIAGRAM);
  await page.getByRole('tab', { name: 'Preview' }).click();
  const reset = page.getByRole('button', { name: 'Reset view' });
  await expect(reset).toBeEnabled();
  await reset.click();

  const surface = page.frameLocator('iframe.preview-frame').locator('[data-renderer-surface]');
  await surface.evaluate((element) => {
    const target = element as HTMLElement;
    target.setPointerCapture = () => undefined;
    const dispatch = (type: string, init: PointerEventInit) =>
      target.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerType: 'touch',
          buttons: type === 'pointerup' ? 0 : 1,
          ...init,
        }),
      );
    dispatch('pointerdown', { pointerId: 1, clientX: 80, clientY: 90, isPrimary: true });
    dispatch('pointermove', { pointerId: 1, clientX: 116, clientY: 118, isPrimary: true });
    dispatch('pointerup', { pointerId: 1, clientX: 116, clientY: 118, isPrimary: true });
  });
  await expect.poll(() => readViewportState(page)).toEqual({ scale: 1, x: 36, y: 28 });

  await reset.click();
  await surface.evaluate((element) => {
    const target = element as HTMLElement;
    target.setPointerCapture = () => undefined;
    const dispatch = (type: string, init: PointerEventInit) =>
      target.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerType: 'touch',
          buttons: type === 'pointerup' ? 0 : 1,
          ...init,
        }),
      );
    dispatch('pointerdown', { pointerId: 1, clientX: 100, clientY: 100, isPrimary: true });
    dispatch('pointerdown', { pointerId: 2, clientX: 200, clientY: 100, isPrimary: false });
    dispatch('pointermove', { pointerId: 2, clientX: 250, clientY: 100, isPrimary: false });
    dispatch('pointerup', { pointerId: 2, clientX: 250, clientY: 100, isPrimary: false });
    dispatch('pointerup', { pointerId: 1, clientX: 100, clientY: 100, isPrimary: true });
  });
  await expect.poll(async () => (await readViewportState(page)).scale).toBeCloseTo(1.5, 5);
});
