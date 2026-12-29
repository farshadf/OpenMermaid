import { expect, test } from '@playwright/test';
import {
  generateRelease,
  releaseDefaults,
  type ReleaseFields,
} from '../../src/lib/templates/release-plan';

const scenarios: readonly (readonly [Partial<ReleaseFields>, string, string])[] = [
  [{}, 'March 6, 2027', '06'],
  [{ notes: '3' }, 'March 6, 2027', '06'],
  [{ notes: '6' }, 'March 8, 2027', '08'],
  [{ weekdays: true }, 'March 8, 2027', '08'],
  [{ freeze: '2027-03-12', weekdays: true, tests: '2' }, 'March 17, 2027', '17'],
  [{ freeze: '2028-02-28', weekdays: true }, 'March 6, 2028', '03/06'],
  [{ freeze: '2027-12-31', weekdays: true, notes: '30' }, 'February 14, 2028', '02/14'],
];

for (const timezoneId of ['America/Los_Angeles', 'Pacific/Auckland']) {
  test.describe('Release schedule in ' + timezoneId, () => {
    test.use({ timezoneId });
    test('launch milestone lands on the predicted last tick', async ({ page }) => {
      test.setTimeout(60000);
      await page.goto('/editor/');
      const source = page.getByLabel('Mermaid diagram source');
      const svg = page.frameLocator('iframe.preview-frame').locator('[data-renderer-scene] svg');
      for (const [i, [change, date, tick]] of scenarios.entries()) {
        const fields = { ...releaseDefaults, ...change, title: 'Schedule ' + String(i) };
        const result = generateRelease(fields);
        if (result.kind !== 'valid') throw new Error('Invalid release fixture');
        expect(result.explanation).toContain(date);
        const edit = page.getByRole('tab', { name: 'Source' });
        if (await edit.isVisible()) await edit.click();
        await source.fill(result.source);
        const preview = page.getByRole('tab', { name: 'Preview' });
        if (await preview.isVisible()) await preview.click();
        await expect(svg.locator('.titleText')).toHaveText(fields.title, { timeout: 15000 });
        await expect(svg.locator('.tick text').last()).toHaveText(tick);
        const offset = await svg.evaluate((el) => {
          const mark = el.querySelector<SVGRectElement>('rect.milestone');
          const ticks = el.querySelectorAll<SVGGElement>('.tick');
          const last = ticks[ticks.length - 1];
          if (!mark || !last) throw new Error('Missing launch marker or axis');
          const relative = last.transform.baseVal.consolidate()?.matrix.e;
          const grid = el.querySelector<SVGGElement>('.grid')?.transform.baseVal.consolidate()
            ?.matrix.e;
          if (relative === undefined || grid === undefined)
            throw new Error('Missing tick position');
          return Math.abs(mark.x.baseVal.value + mark.width.baseVal.value / 2 - relative - grid);
        });
        expect(offset).toBeLessThanOrEqual(1);
      }
    });
  });
}
