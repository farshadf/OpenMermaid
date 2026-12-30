import { previewUrl } from './fixtures/preview-url';
import { expect, test, type Page } from '@playwright/test';
import { guides } from '../../src/data/guides';
import { diagramTemplates } from '../../src/data/templates';
import { encodeShareHash } from '../../src/lib/share/codec';

const input = (page: Page) => page.getByLabel('Mermaid diagram source');
const gantt = diagramTemplates.find(({ slug }) => slug === 'gantt-starter');
if (!gantt) throw Error('Gantt fixture unavailable');
const ganttSource = gantt.source;
const shared = 'flowchart LR\n  Shared --> Imported';
const snapshot = encodeShareHash({
  version: 1,
  title: 'Shared document',
  source: shared,
  createdWithMermaid: '11.16.0',
  appearance: { theme: 'neutral', background: 'transparent' },
});

test('every public example links to its exact source and static preview', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Exhaustive content contract runs once.');
  test.setTimeout(240000);
  // Delay all live work; the render contract exercises Mermaid for each family.
  await page.route('**/renderer/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Waiting</title>' }),
  );
  let count = 0;
  for (const [kind, examples] of [
    ['template', diagramTemplates],
    ['guide', guides],
  ] as const) {
    for (const { slug, source } of examples) {
      await test.step(slug, async () => {
        const editorPath = '/editor/?' + kind + '=' + slug;
        await page.goto('/' + kind + 's/' + slug + '/');
        const primary = page.locator('main header a.button');
        await expect(primary).toHaveAttribute('href', editorPath);
        await expect(page.locator('main article .button-row a.button')).toHaveAttribute(
          'href',
          editorPath,
        );
        if (kind === 'template') {
          const preview = page.locator('#expanded-example');
          await expect(preview.locator('a.button')).toHaveAttribute('href', editorPath);
          await expect(preview.locator('img')).toHaveAttribute(
            'src',
            '/examples/templates/' + slug + '.svg',
          );
        }
        for (const width of [1440, 390]) {
          await page.setViewportSize({ width, height: 844 });
          await expect(primary).toBeVisible();
          await expect(primary).toBeInViewport({ ratio: 1 });
        }
        await primary.click();
        await expect(input(page)).toHaveValue(source);
        await expect(page).toHaveURL(/\/editor\/$/u);
        await expect(page.getByRole('tab', { name: 'Preview' })).toHaveAttribute(
          'aria-selected',
          'true',
        );
        const image = page.getByRole('img', { name: 'Example preview' });
        await expect(image).toHaveAttribute('src', await previewUrl(kind, slug, source));
        await image.evaluate((img: HTMLImageElement) => img.decode());
        await expect(image).toBeVisible();
        count++;
        await expect(page.locator('.document-list')).toHaveAttribute('data-total', String(count));
      });
    }
  }
});

test('all ten diagram themes change the live SVG without editing the source', async ({ page }) => {
  await page.goto('/editor/');
  test.setTimeout(90000);
  const trigger = page.getByRole('button', { name: 'Diagram theme' });
  const source = await input(page).inputValue();
  const shapes = page
    .frameLocator('iframe.preview-frame')
    .locator('[data-renderer-scene] svg .node rect')
    .first();
  const fills = new Set<string>();
  for (let i = 0; i < 10; i++) {
    await trigger.click();
    const options = page.getByRole('dialog', { name: 'Diagram theme' }).locator('.palette');
    await expect(options).toHaveCount(10);
    await options.nth(i).click();
    await expect
      .poll(async () => !fills.has(await shapes.evaluate((el) => getComputedStyle(el).fill)), {
        timeout: 15000,
      })
      .toBe(true);
    fills.add(await shapes.evaluate((el) => getComputedStyle(el).fill));
  }
  expect(fills.size).toBe(10);
  await expect(page.locator('.save-state')).toHaveAttribute('data-state', 'saved');
  await page.reload();
  await expect(input(page)).toHaveValue(source);
  await expect(trigger).toHaveAttribute('title', /Midnight blue/);
});

test('theme and document changes invalidate a pending example image', async ({ page }) => {
  await page.route('**/renderer/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Waiting</title>' }),
  );
  const image = page.locator('.example-preview');
  await page.goto('/editor/?template=gantt');
  await expect(image).toBeVisible();
  await page.getByRole('button', { name: 'Diagram theme' }).click();
  await page.getByRole('button', { name: /Forest/ }).click();
  await expect(image).toHaveCount(0);
  await expect(page.locator('.save-state')).toHaveAttribute('data-state', 'saved');
  await page.goto('/editor/?template=sequence-starter');
  await expect(image).toBeVisible();
  await expect(input(page)).toHaveValue(/^sequenceDiagram/u);
  const open = page.getByRole('button', { name: 'Open local library' });
  if (await open.isVisible()) await open.click();
  await page.locator('.library-item__button').last().click();
  await expect(input(page)).toHaveValue(ganttSource);
  await expect(image).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Fit diagram', includeHidden: true }),
  ).toBeDisabled();
});

test('versioned snapshots take precedence, including hash-only navigation during edits', async ({
  page,
}) => {
  await page.goto('/editor/?guide=flowcharts&template=gantt&lang=en' + snapshot);
  await expect(input(page)).toHaveValue(shared);
  await expect(page).toHaveURL(/\/editor\/\?lang=en$/u);
  const pending = 'flowchart LR\n  Keep --> Draft';
  await input(page).fill(pending);
  await page.evaluate((hash) => {
    location.hash = hash;
  }, snapshot);
  await expect(page).toHaveURL(/\/editor\/\?lang=en$/u);
  await expect(input(page)).toHaveValue(shared);
  await expect(page.locator('.library-item')).toHaveCount(2);
  await page.reload();
  await expect(input(page)).toHaveValue(shared);
  await expect(page.locator('.library-item')).toHaveCount(2);
  const open = page.getByRole('button', { name: 'Open local library' });
  if (await open.isVisible()) await open.click();
  await page.locator('.library-item__button').last().click();
  await expect(input(page)).toHaveValue(pending);
  await page.evaluate(() => {
    location.hash = 'v1:bad!';
  });
  await expect(page.getByText(/share link payload is malformed/iu)).toBeVisible();
  await expect(input(page)).toHaveValue(pending);
  await expect(page.locator('.library-item')).toHaveCount(2);
});

test('a snapshot arriving during deferred loading supersedes the pending example', async ({
  page,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chunk = '**/_assets/example-index.*.js';
  await page.route(chunk, async (route) => {
    await gate;
    await route.continue();
  });
  const requested = page.waitForRequest(chunk);
  try {
    await page.goto('/editor/?template=gantt', { waitUntil: 'domcontentloaded' });
    await requested;
    await page.evaluate((hash) => {
      location.hash = hash;
    }, snapshot);
  } finally {
    release();
  }
  await expect(input(page)).toHaveValue(shared);
  await expect(page.locator('.library-item')).toHaveCount(1);
  await expect(page.locator('.example-preview')).toHaveCount(0);
  await expect(page).toHaveURL(/\/editor\/$/u);
});

test('a rejected example module is retried without losing the selected draft', async ({ page }) => {
  let requests = 0;
  await page.route('**/_assets/example-index.*.js', async (route) => {
    if (++requests === 1) await route.abort();
    else await route.continue();
  });
  await page.goto('/editor/?template=gantt');
  const retry = page.getByRole('button', { name: 'Retry opening example' });
  await expect(retry).toBeVisible();
  const pending = 'sequenceDiagram\n  First->>Second: Saved before retry';
  await input(page).fill(pending);
  await retry.click();
  await expect(input(page)).toHaveValue(ganttSource);
  await expect(page).toHaveURL(/\/editor\/$/u);
  expect(requests).toBe(2);
  await expect(page.locator('.library-item')).toHaveCount(2);
  const open = page.getByRole('button', { name: 'Open local library' });
  if (await open.isVisible()) await open.click();
  await page.locator('.library-item__button').last().click();
  await expect(input(page)).toHaveValue(pending);
});

function rejectWrites() {
  const original = Reflect.get(IDBDatabase.prototype, 'transaction');
  IDBDatabase.prototype.transaction = new Proxy(original, {
    apply(target, database: IDBDatabase, args: Parameters<IDBDatabase['transaction']>) {
      if (database.name === 'openmermaid' && args[1] === 'readwrite')
        throw new DOMException('Full', 'QuotaExceededError');
      return Reflect.apply(target, database, args);
    },
  });
}

test('an unsaved edit stays open when a same-tab snapshot cannot flush autosave', async ({
  page,
}) => {
  await page.goto('/editor/');
  await expect(input(page)).toBeVisible();
  await page.evaluate(rejectWrites);
  const pending = 'flowchart LR\n  Unsaved --> Local';
  await input(page).fill(pending);
  await page.evaluate((hash) => {
    location.hash = hash;
  }, snapshot);
  await expect(page.locator('.save-state')).toHaveAttribute('data-state', 'error');
  await expect(input(page)).toHaveValue(pending);
  await expect(page.locator('.library-item')).toHaveCount(1);
  expect(new URL(page.url()).hash).toBe(snapshot);
});

test('quota failure preserves existing work and leaves the example URL retryable', async ({
  page,
}) => {
  await page.goto('/editor/');
  const pending = 'flowchart LR\n  Keep --> Existing';
  await input(page).fill(pending);
  await expect(page.locator('.save-state')).toHaveAttribute('data-state', 'saved');
  // Select a document that is not the last modified, then reject the next save.
  const open = page.getByRole('button', { name: 'Open local library' });
  if (await open.isVisible()) await open.click();
  await page.getByRole('button', { name: 'New diagram' }).click();
  await expect(page.locator('.library-item')).toHaveCount(2);
  if (await open.isVisible()) await open.click();
  await page.locator('.library-item__button').last().click();
  await expect(input(page)).toHaveValue(pending);
  await page.addInitScript(rejectWrites);
  await page.goto('/editor/?template=gantt');
  await expect(page.getByRole('button', { name: 'Retry opening example' })).toBeVisible();
  await expect(input(page)).toHaveValue(pending);
  await expect(page.locator('.library-item')).toHaveCount(2);
  await expect(page).toHaveURL(/\?template=gantt$/u);
});

test('a temporary recovery keeps its journal for the next durable launch', async ({ page }) => {
  await page.goto('/editor/');
  await expect(input(page)).toBeVisible();
  const key = 'openmermaid:pending-draft:v1';
  await page.evaluate((key) => {
    const time = new Date().toISOString();
    localStorage.setItem(
      key,
      JSON.stringify({
        document: {
          schemaVersion: 1,
          id: 'recover-id',
          title: 'Recovered',
          createdAt: time,
          updatedAt: time,
          revision: 1,
          source: 'flowchart LR\n  Restored --> Draft',
          createdWithMermaid: '11.16.0',
          appearance: { theme: 'default', background: 'transparent' },
        },
      }),
    );
  }, key);
  const durable = await page.context().newPage();
  await page.addInitScript(rejectWrites);
  await page.reload();
  await expect(input(page)).toHaveValue(/Restored/u);
  await expect(page.locator('.save-state')).toContainText('Temporary');
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).not.toBeNull();
  await durable.goto('/editor/');
  await expect(input(durable)).toHaveValue(/Restored/u);
  await expect(durable.locator('.save-state')).toContainText('Saved locally');
  expect(await durable.evaluate((key) => localStorage.getItem(key), key)).toBeNull();
  await durable.close();
});

test('an empty read-only store still opens the exact requested example temporarily', async ({
  page,
}) => {
  await page.addInitScript(rejectWrites);
  await page.goto('/editor/?template=gantt');
  await expect(input(page)).toHaveValue(ganttSource);
  await expect(page.locator('.save-state')).toContainText('Temporary');
  await expect(page).toHaveURL(/\?template=gantt$/u);
  await expect(page.locator('.library-item')).toHaveCount(1);
});

test('temporary work survives a same-tab snapshot and unavailable example catalogue', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', { value: undefined });
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Denied', 'SecurityError');
      },
    });
  });
  await page.route('**/_assets/example-index.*.js', (route) => route.abort());
  await page.goto('/editor/?template=gantt');
  await expect(
    page.getByText('Export temporary work before reloading this link to try again.'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry opening example' })).toHaveCount(0);
  await input(page).fill('flowchart LR\n  Preserve --> Temporary');
  await page.evaluate((hash) => {
    location.hash = hash;
  }, snapshot);
  await expect(input(page)).toHaveValue(shared);
  await expect(page.locator('.library-item')).toHaveCount(2);
  await expect(page.locator('.save-state')).toContainText('Temporary');
  expect(new URL(page.url()).hash).toBe(snapshot);
});
