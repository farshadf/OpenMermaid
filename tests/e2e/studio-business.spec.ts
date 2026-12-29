import { expect } from '@playwright/test';
import { testGuidedScenarios } from './fixtures/guided-scenario';

testGuidedScenarios([
  {
    slug: 'purchase-approval',
    async change(form) {
      await expect(form.locator('#guided-threshold')).toHaveValue('500');
      await expect(form.locator('#guided-amount')).toHaveValue('500');
      await expect(form.locator('.guided-result')).toContainText(
        'Manager and Finance approval are required.',
      );
      await form.locator('#guided-amount').fill('501');
      await expect(form.getByRole('button', { name: 'Open in full editor' })).toBeEnabled();
      await expect(form.locator('.guided-result')).toContainText(
        'Manager and Finance approval are required.',
      );
      await form.locator('#guided-amount').fill('499');
    },
    outcome: 'Only Manager approval is required.',
    rendered: 'Purchase 499',
    check(source) {
      expect(source).toContain('Request["Purchase 499"]');
      expect(source).toContain('First -->|Yes| Limit{At least 500?}');
      expect(source).toContain('Limit -->|Yes| Second{"Finance approves?"}');
      expect(source).toContain('Limit -->|No| Approve[Approve]');
    },
  },
  {
    slug: 'employee-onboarding',
    async change(form) {
      await form.locator('#guided-equipmentOwner').fill('Team');
      await form.locator('#guided-parallel').uncheck();
    },
    outcome: 'Access starts on March 6, 2027.',
    rendered: 'Team equipment',
    check(source) {
      expect(source).toContain('Team equipment :kit, 2027-03-01, 2d');
      expect(source).toContain('HR paperwork :forms, after kit, 3d');
      expect(source).toContain('Access :milestone, access, after kit forms, 0d');
    },
  },
  {
    slug: 'support-routing',
    async change(form) {
      await form.locator('#guided-fallback').fill('Front desk');
    },
    outcome: 'Other topics go to Front desk.',
    rendered: 'Front desk',
    check(source) {
      expect(source).toContain('Topic -->|Other| Fallback["Front desk"]');
      expect(source).not.toContain('Service desk');
    },
  },
  {
    slug: 'refund-decision',
    async change(form) {
      await expect(form.locator('#guided-request')).toHaveValue('2027-03-14');
      await expect(form.locator('.guided-result')).toContainText('Eligible under this policy.');
      await form.locator('#guided-request').fill('2027-03-15');
    },
    outcome: 'Outside the return window.',
    rendered: '2027-03-15',
    check(source) {
      expect(source).toContain('Request["Request 2027-03-15"]');
      expect(source).toContain('Item -->|No| Cutoff{By 2027-03-14 inclusive?}');
      expect(source).toContain('Cutoff -->|No| Reject');
    },
  },
  {
    slug: 'customer-journey',
    async change(form) {
      await form.locator('#guided-actor').fill('Guest');
      await form.locator('#guided-middleScore').fill('5');
    },
    outcome: 'Lowest score: Browse (4 of 5).',
    rendered: 'Guest',
    check(source) {
      expect(source.match(/\w+: \d: Guest/gu)).toEqual([
        'Browse: 4: Guest',
        'Pay: 5: Guest',
        'Receive: 5: Guest',
      ]);
    },
  },
]);
