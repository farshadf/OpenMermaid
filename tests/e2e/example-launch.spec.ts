import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { guides } from '../../src/data/guides';
import { diagramTemplates } from '../../src/data/templates';

function ready(page: Page) {
  return expect(page.locator('.render-state')).toHaveAttribute('data-state', 'ready', {
    timeout: 30000,
  });
}

const source = (page: Page) => page.getByLabel('Mermaid diagram source');

test('loads the isolated frame alongside the selected guide, without submitting a placeholder', async ({
  page,
}) => {
  const guide = guides.find(({ slug }) => slug === 'flowcharts');
  if (!guide) throw new Error('Missing flowchart guide');
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/_assets/example-index.*.js', async (route) => {
    await gate;
    await route.continue();
  });
  let frames = 0;
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === '/renderer/') frames++;
  });
  await page.goto('/editor/?guide=flowcharts', { waitUntil: 'domcontentloaded' });
  try {
    await expect.poll(() => frames).toBe(1);
    await expect(page.locator('.render-state')).toHaveAttribute('data-state', 'waiting');
  } finally {
    release();
  }
  await expect(source(page)).toHaveValue(guide.source);
  await ready(page);
  expect(frames).toBe(1);
  await expect(page.locator('.example-preview')).toHaveCount(0);
  await expect(page).toHaveURL(/\/editor\/$/u);
  await page.reload();
  await expect(source(page)).toHaveValue(guide.source);
  await expect(page.locator('.library-item')).toHaveCount(1);
});

test('a slow live preview cannot replace edits with an old example', async ({ page }) => {
  const gantt = diagramTemplates.find(({ slug }) => slug === 'gantt-starter');
  if (!gantt) throw new Error('Missing Gantt fixture');
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/renderer/**', async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto('/editor/?template=gantt', { waitUntil: 'domcontentloaded' });
  const image = page.getByRole('img', { name: 'Example preview' });
  try {
    await expect(image).toBeVisible();
    const svg = await readFile('public/examples/templates/gantt-starter.svg');
    const digest = createHash('sha256').update(svg).digest('hex');
    await expect(image).toHaveAttribute('src', '/editor-examples/' + digest + '.svg');
    await expect(page.getByRole('button', { name: 'Fit diagram' })).toBeDisabled();
    const tab = page.getByRole('tab', { name: 'Source' });
    if (await tab.isVisible()) await tab.click();
    await source(page).fill('flowchart LR\n  Current --> Newest');
    await expect(page.locator('.example-preview')).toHaveCount(0);
  } finally {
    release();
  }
  const tab = page.getByRole('tab', { name: 'Preview' });
  if (await tab.isVisible()) await tab.click();
  await ready(page);
  await expect(
    page.frameLocator('iframe.preview-frame').locator('[data-renderer-scene] svg'),
  ).toContainText('Newest');
});

test('missing static images do not prevent a live preview; invalid shares take precedence', async ({
  page,
}) => {
  let images = 0;
  await page.route('**/editor-examples/**', async (route) => {
    images++;
    await route.abort();
  });
  await page.goto('/editor/?template=gantt-starter');
  await ready(page);
  await expect(source(page)).toHaveValue(/^gantt/u);
  expect(images).toBe(1);
  await page.goto('/editor/?guide=flowcharts#v1:broken!');
  await expect(source(page)).toHaveValue(/^gantt/u);
  await expect(page.locator('.library-item')).toHaveCount(1);
  expect(images).toBe(1);
});

test('composing input defers rendering until committed, retains the latest revision and exposes phase timings', async ({
  page,
}) => {
  await page.goto('/editor/');
  const input = source(page);
  const preview = page.getByRole('tab', { name: 'Preview' });
  // Firefox fill() synthesizes its own compositionend. Send intermediate
  // IME input explicitly so the browser cannot commit it ahead of this test.
  const compose = (value: string) =>
    input.evaluate((element: HTMLTextAreaElement, text) => {
      element.value = text;
      element.dispatchEvent(
        new InputEvent('input', {
          bubbles: true,
          isComposing: true,
          inputType: 'insertCompositionText',
        }),
      );
    }, value);
  await input.focus();
  await input.dispatchEvent('compositionstart');
  await compose('flowchart LR\n  Editing --> Composing');
  await expect(page.locator('.render-state')).toContainText('Waiting for text input');
  await compose('flowchart LR\n  Editing --> Final');
  await input.dispatchEvent('compositionend');
  if (await preview.isVisible()) await preview.click();
  await ready(page);
  const scene = page.frameLocator('iframe.preview-frame').locator('[data-renderer-scene] svg');
  await expect(scene).toContainText('Final');
  const timings = () => performance.getEntriesByType('measure').map((entry) => entry.name);
  expect(await scene.evaluate(timings)).toEqual(
    expect.arrayContaining([
      'openmermaid:parse',
      'openmermaid:render',
      'openmermaid:frame-sanitize',
      'openmermaid:layout',
    ]),
  );
  expect(await page.evaluate(timings)).toContain('openmermaid:parent-sanitize');
});
