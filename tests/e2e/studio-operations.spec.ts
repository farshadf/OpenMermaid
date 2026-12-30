import { expect } from '@playwright/test';
import { testGuidedScenarios } from './fixtures/guided-scenario';

// Keep these outcomes independent of the form generators.
testGuidedScenarios([
  {
    slug: 'release-gantt-recipe',
    async change(form) {
      await form.getByLabel('Release title').fill('Spring readiness review');
      await form.getByLabel('Release notes (days)').fill('6');
    },
    outcome: 'March 8, 2027',
    rendered: 'Spring readiness review',
    check(source) {
      expect(source).toContain('Tests :tests, after freeze, 4d');
      expect(source).toContain('Notes :notes, after freeze, 6d');
      expect(source).toContain('Launch :milestone, launch, after tests notes, 0d');
    },
  },
  {
    slug: 'release-gate-recipe',
    async change(form) {
      await form.locator('#guided-gate').selectOption('tests');
      await form.locator('#guided-failure').selectOption('stop');
      await form.locator('#guided-rollback').uncheck();
    },
    outcome: 'A failure stops this release.',
    rendered: 'stop release',
    check(source) {
      expect(source).toContain('Candidate --> Verified: tests pass');
      expect(source).toContain('Blocked --> [*]: stop release');
      expect(source).not.toMatch(/Blocked --> (?:Candidate|Verified|Released)|RolledBack/u);
    },
  },
  {
    slug: 'incident-triage-recipe',
    async change(form) {
      await form.locator('#guided-severity').selectOption('priority');
      await form.locator('#guided-lead').fill('Duty manager');
      await form.locator('#guided-responder').fill('Desk');
    },
    outcome: 'P1 pages Duty manager. P2 goes to Desk.',
    rendered: 'Duty manager',
    check(source) {
      expect(source).toContain('Severity{Priority?}');
      expect(source).toContain('Severity -->|P1| Page["Page Duty manager"]');
      expect(source).toContain('Severity -->|P2| Queue["Assign Desk"]');
      expect(source).toContain('Confirm -->|No| Close[Document and close]');
    },
  },
  {
    slug: 'api-retry-recipe',
    async change(form) {
      await form.locator('#guided-attempts').fill('2');
      await form.locator('#guided-delay').fill('5');
      await form.locator('#guided-fallback').selectOption('queue');
    },
    outcome: 'At most 2 attempts. Success stops retries.',
    rendered: 'Queue for review',
    check(source) {
      expect(source).toContain('loop Up to 2 attempts');
      expect(source).toContain('break Success');
      expect(source).toContain('Client->>Client: Retry waits 5s\n');
      expect(source).not.toContain('10s');
      expect(source).toContain('Client->>Client: Queue for review');
    },
  },
  {
    slug: 'order-schema-recipe',
    async change(form) {
      await form.locator('#guided-drafts').check();
      await form.locator('#guided-repeated').check();
    },
    outcome: 'Line numbers let a product appear more than once.',
    rendered: 'line_number',
    check(source) {
      expect(source).toContain('PURCHASE ||--o{ LINE : includes');
      expect(source).toContain('int line_number PK');
      expect(source).toContain('int product_id FK');
      expect(source).not.toContain('int product_id PK');
    },
  },
]);
