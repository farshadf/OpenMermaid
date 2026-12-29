import { expect, test } from '@playwright/test';
import { testGuidedScenarios } from './fixtures/guided-scenario';

test('session renewal and expiry labels stay separate at the default and both time limits', async ({
  page,
}) => {
  await page.goto('/editor/?customize=session-lifecycle');
  const form = page.locator('dialog.guided');
  const preview = form.getByRole('tab', { name: 'Preview' });
  const labels = form
    .frameLocator('iframe.preview-frame')
    .locator('[data-renderer-scene] g.edgeLabel');
  const renew = labels.filter({ hasText: 'renew before expiry' });
  for (const minutes of ['30', '1', '1440']) {
    if (minutes !== '30') await form.locator('#guided-minutes').fill(minutes);
    if (await preview.isVisible()) await preview.click();
    const expires = labels.filter({ hasText: minutes + ' minute' });
    await expect(expires).toBeVisible({ timeout: 15000 });
    await expect(renew).toBeVisible();
    const a = await renew.boundingBox();
    const b = await expires.boundingBox();
    if (!a || !b) throw Error('Missing session transition labels');
    expect(
      a.x + a.width < b.x || b.x + b.width < a.x || a.y + a.height < b.y || b.y + b.height < a.y,
      'Overlapping renewal and expiry at ' + minutes + ' min',
    ).toBe(true);
    if (await preview.isVisible()) await form.getByRole('tab', { name: 'Customize' }).click();
  }
});

testGuidedScenarios([
  {
    slug: 'oauth-code-recipe',
    async change(form) {
      await form.locator('#guided-client').fill('Portal');
      await form.locator('#guided-denial').check();
    },
    outcome: 'Denial returns an error without a token exchange.',
    rendered: 'Redirect with error',
    check(source) {
      expect(source).toContain('participant C as Portal');
      const [approved, denied] = source.split('else Denied');
      expect(approved).toContain('alt Approved');
      expect(approved).toContain('C->>S: Exchange code with verifier');
      expect(approved).toContain('S-->>C: Access token');
      expect(denied).toContain('S-->>B: Redirect with error');
      expect(denied).toContain('B->>C: Return denial');
      expect(denied).not.toMatch(/Return code|Exchange code|Access token/u);
    },
  },
  {
    slug: 'sign-in-sequence',
    async change(form) {
      await form.locator('#guided-app').fill('Storefront');
      await form.locator('#guided-secondFactor').uncheck();
    },
    outcome: 'A failed check ends without a session.',
    rendered: 'Storefront',
    check(source) {
      expect(source).toContain('participant A as Storefront');
      expect(source).not.toMatch(/Request second factor|Respond to challenge/u);
      const [success, failure] = source.split('else Check fails');
      expect(success).toContain('alt All checks pass');
      expect(success).toContain('A-->>U: Start session');
      expect(failure).toContain('I-->>A: Rejected');
      expect(failure).toContain('A-->>U: No session');
      expect(failure).not.toContain('Start session');
    },
  },
  {
    slug: 'sign-in-decisions',
    async change(form) {
      await form.locator('#guided-attempts').fill('1');
      await form.locator('#guided-recovery').uncheck();
    },
    outcome: 'One attempt. A failed check denies access.',
    rendered: 'Access denied',
    check(source) {
      expect(source).toContain('Check -->|Yes| Access[Grant access]');
      expect(source).toContain('Check -->|No| Denied[Access denied]');
      expect(source).not.toMatch(/Limit|Retry|Recover|Denied -->/u);
    },
  },
  {
    slug: 'sign-in-architecture',
    async change(form) {
      await form.locator('#guided-gateway').fill('Edge');
      await form.locator('#guided-provider').fill('Outside ID');
    },
    outcome: 'Edge is inside the application boundary.',
    rendered: 'Outside ID',
    check(source) {
      const [browser, boundary] = source.split('subgraph App[Application boundary]');
      expect(browser).toContain('Browser["Browser"]');
      const [app, external] = (boundary ?? '').split('\n  end\n');
      expect(app).toContain('Gateway["Edge"] --- Service[Application service]');
      expect(app).not.toContain('Provider');
      expect(external).toContain('Provider["Outside ID"]');
      expect(external).toContain('Gateway --- Provider');
    },
  },
  {
    slug: 'session-lifecycle',
    async change(form) {
      await form.locator('#guided-minutes').fill('45');
      await form.locator('#guided-renewal').uncheck();
    },
    outcome: 'The session expires after 45 minutes.',
    rendered: '45 minutes elapsed',
    check(source) {
      expect(source).toContain('Active --> Expired: 45 minutes elapsed');
      expect(source).not.toContain('ResetTimer');
      expect(source).toContain('Active --> SignedOut: sign out');
      expect(source).toContain('Expired --> SignedOut: request new sign-in');
      expect(source.match(/^ *\w+ --> Active:.*$/gmu)).toEqual(['  SignedOut --> Active: sign in']);
    },
  },
]);
