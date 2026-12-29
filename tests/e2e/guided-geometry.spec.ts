import { expect, test } from '@playwright/test';

test('release tasks have measurable bars when rendered on the hidden mobile tab', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await page.goto('/editor/?customize=release-gantt-recipe');
  const dialog = page.getByRole('dialog', { name: 'Plan a release' });
  const preview = dialog.getByRole('tab', { name: 'Preview' });
  const customize = dialog.getByRole('tab', { name: 'Customize' });
  const chart = dialog.frameLocator('iframe.preview-frame').locator('[data-renderer-scene] svg');

  // A zero-width hidden frame can report success but render negative task widths.
  // Wait for each render *before* revealing the frame, then check the live SVG.
  for (const [notes, day] of [
    ['2', 'March 6'],
    ['6', 'March 8'],
  ] as const) {
    await expect(customize).toHaveAttribute('aria-selected', 'true');
    if (notes !== '2') await dialog.getByLabel('Release notes (days)').fill(notes);
    await expect(dialog.locator('.guided-result')).toContainText(day, { timeout: 25000 });
    await customize.press('ArrowRight');
    await expect(preview).toBeFocused();
    await expect(chart).toBeVisible();
    await expect
      .poll(() =>
        chart.evaluate((svg, days) => {
          const frame = svg.ownerDocument.documentElement.getBoundingClientRect();
          const bar = (id: string) =>
            svg.querySelector('rect[id$="-' + id + '"]')?.getBoundingClientRect();
          const tests = bar('tests');
          const notes = bar('notes');
          const launch = bar('launch');
          if (
            !tests ||
            !notes ||
            !launch ||
            tests.width <= 0 ||
            notes.width <= 0 ||
            launch.width <= 0
          )
            return false;
          const launchDay = launch.left + launch.width / 2;
          return (
            [tests, notes, launch].every(
              (rect) =>
                rect.left >= frame.left &&
                rect.right <= frame.right &&
                rect.top >= frame.top &&
                rect.bottom <= frame.bottom,
            ) &&
            Math.abs(tests.left - notes.left) < 1 &&
            Math.abs((tests.width * days) / 4 - notes.width) < 1 &&
            Math.abs(Math.max(tests.right, notes.right) - launchDay) < 1
          );
        }, Number(notes)),
      )
      .toBe(true);
    await preview.press('ArrowLeft');
    await expect(customize).toBeFocused();
  }
});
