import { expect } from '@playwright/test';
import { testGuidedScenarios } from './fixtures/guided-scenario';

testGuidedScenarios([
  {
    slug: 'deployment-pipeline',
    async change(form) {
      await form.locator('#guided-check').fill('Regression');
      await form.locator('#guided-approval').uncheck();
    },
    outcome: 'Regression must pass before promotion to Production.',
    rendered: 'Regression',
    check(source) {
      expect(source).toContain('Check{"Regression"}');
      expect(source).toContain('Check -->|Pass| Live["Production"]');
      expect(source).toContain('Check -->|Fail| Stop[Stop promotion]');
      expect(source).not.toMatch(/Approval|Stop -->/u);
    },
  },
  {
    slug: 'rollback-decision',
    async change(form) {
      await form.locator('#guided-owner').fill('Duty manager');
      await form.locator('#guided-escalation').fill('Support');
    },
    outcome: 'A failed check goes to Support.',
    rendered: 'Duty manager',
    check(source) {
      expect(source).toContain('Restore["Duty manager restores"]');
      expect(source).toContain('Restore -->|Restored| Verify{"Health check"}');
      expect(source).toContain('Verify -->|Pass| Ready[Recovery confirmed]');
      expect(source).toContain('Verify -->|Fail| Escalate["Notify Support"]');
    },
  },
  {
    slug: 'data-import',
    async change(form) {
      await form.locator('#guided-rejected').fill('Rejects');
    },
    outcome: 'Rejected rows go only to Rejects.',
    rendered: 'Rejects',
    check(source) {
      expect(source).toContain('Check -->|Yes| Accept["Orders"]');
      expect(source).toContain('Check -->|No| Review["Rejects"]');
      expect(source).not.toContain('Review --> Accept');
    },
  },
  {
    slug: 'team-structure',
    async change(form) {
      const first = form.locator('#guided-first');
      await first.fill('Director');
      await expect(form.locator('#guided-first-error')).toContainText(
        'Choose a different role for each position.',
      );
      await expect(form.getByRole('button', { name: 'Open in full editor' })).toBeDisabled();
      await expect(form.getByRole('button', { name: 'Download .mmd' })).toBeDisabled();
      await first.fill('Designer');
      await form.locator('#guided-nested').check();
    },
    outcome: 'Engineering lead reports to Designer.',
    rendered: 'Designer',
    check(source) {
      expect(source).toContain('First["Designer"]');
      expect(source).toContain('First --> Second["Engineering lead"]');
      expect(source).not.toContain('Manager --> Second');
      expect(source).not.toMatch(/Second -->|--> Manager/u);
    },
  },
  {
    slug: 'project-milestones',
    async change(form) {
      await form.locator('#guided-secondDate').fill('2027-03-19');
      await form.locator('#guided-secondOwner').fill('QA');
    },
    outcome: 'Demo (QA) on 2027-03-19',
    rendered: 'QA',
    check(source) {
      expect(source.match(/\d{4}-\d{2}-\d{2} : .+$/gmu)).toEqual([
        '2027-03-01 : Kickoff - Product',
        '2027-03-15 : Launch - Engineering',
        '2027-03-19 : Demo - QA',
      ]);
      expect(source).not.toContain('after ');
    },
  },
]);
