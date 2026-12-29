import mermaid from 'mermaid';
import { beforeAll, describe, expect, it } from 'vitest';
import { getTemplate } from '../../../src/data/templates';
import {
  deploymentDefaults,
  generateDeployment,
  generateImport,
  generateMilestones,
  generateRollback,
  generateTeam,
  importDefaults,
  milestonesDefaults,
  rollbackDefaults,
  teamDefaults,
} from '../../../src/lib/templates/delivery';

beforeAll(() => {
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    suppressErrorRendering: true,
    maxTextSize: 50_000,
    maxEdges: 500,
  });
});

const forms = [
  { slug: 'deployment-pipeline', defaults: deploymentDefaults, generate: generateDeployment },
  { slug: 'rollback-decision', defaults: rollbackDefaults, generate: generateRollback },
  { slug: 'data-import', defaults: importDefaults, generate: generateImport },
  { slug: 'team-structure', defaults: teamDefaults, generate: generateTeam },
  { slug: 'project-milestones', defaults: milestonesDefaults, generate: generateMilestones },
];

function valid(result: ReturnType<(typeof forms)[number]['generate']>) {
  if (result.kind === 'invalid') throw new Error(JSON.stringify(result.errors));
  return result;
}

async function parses(source: string) {
  await expect(mermaid.parse(source, { suppressErrors: false })).resolves.toBeTruthy();
}

describe.each(forms)('$slug', ({ slug, defaults, generate }) => {
  it('matches the canonical example byte for byte', async () => {
    const { source } = valid(generate(defaults));
    await parses(source);
    expect(source).toBe(getTemplate(slug)?.source);
  });

  it('rejects unknown and incomplete inputs and reports invalid fields by name', () => {
    for (const input of [
      null,
      [],
      {},
      '',
      true,
      Object.create(defaults),
      { ...defaults, extra: true },
      { ...defaults, [Symbol('extra')]: true },
    ])
      expect(generate(input).kind).toBe('invalid');
    for (const key of Object.keys(defaults)) {
      expect(generate({ ...defaults, [key]: 1 })).toHaveProperty('errors.' + key);
    }
  });

  it('keeps label text out of syntax, markup, and new lines', () => {
    for (const [key, value] of Object.entries(defaults)) {
      if (typeof value !== 'string' || key.endsWith('Date')) continue;
      for (const unsafe of [
        '',
        ' -- ',
        'X'.repeat(defaults === milestonesDefaults ? 13 : 19),
        'A\nend',
        'A\rB',
        'A\u2028B',
        'A\u202eB',
        'A"]',
        'A-->B',
        'A;end',
        'A:other',
        '%%{init}%%',
        'x#59;',
        '<x>',
        'https://x.eu',
      ])
        expect(generate({ ...defaults, [key]: unsafe })).toHaveProperty('errors.' + key);
    }
  });
});

describe('deployment pipeline', () => {
  for (const approval of [true, false]) {
    it('never promotes a failed artifact, manual approval: ' + String(approval), async () => {
      const { source, explanation } = valid(
        generateDeployment({
          staging: 'QA',
          production: 'Live',
          check: 'Regression',
          approval,
        }),
      );
      expect(source).toContain('Stage["QA"]\n  Stage --> Check{"Regression"}');
      expect(source).toContain('Check -->|Fail| Stop[Stop promotion]');
      expect(source).not.toContain('Stop -->');
      const live = source.split('\n').filter((line) => line.includes(' Live['));
      if (approval) {
        expect(source).toContain('Check -->|Pass| Approval{Manual approval?}');
        expect(source).toContain('Approval -->|No| Stop');
        expect(live).toEqual(['  Approval -->|Yes| Live["Live"]']);
      } else {
        expect(source).not.toContain('Approval');
        expect(live).toEqual(['  Check -->|Pass| Live["Live"]']);
      }
      expect(explanation).toContain('Regression must pass before promotion to Live.');
      await parses(source);
    });
  }
  it('requires separate test and live environments', () => {
    expect(generateDeployment({ ...deploymentDefaults, production: ' staging  ' })).toHaveProperty(
      'errors.production',
    );
  });
});

it('requires verification after restoration and escalates either failure', async () => {
  const { source, explanation } = valid(
    generateRollback({
      trigger: 'Bad deploy',
      owner: 'Duty manager',
      verification: 'Probe',
      escalation: 'Support',
    }),
  );
  expect(source).toContain('Trigger["Bad deploy"] --> Restore["Duty manager restores"]');
  expect(source).toContain('Restore -->|Failed| Escalate');
  expect(source).toContain('Restore -->|Restored| Verify{"Probe"}');
  expect(source).toContain('Verify -->|Fail| Escalate["Notify Support"]');
  expect(source).not.toContain('Escalate -->');
  expect(source.match(/.+ Ready\[/gu)).toEqual(['  Verify -->|Pass| Ready[']);
  expect(explanation).toContain('A failed check goes to Support.');
  expect(generateRollback({ ...rollbackDefaults, escalation: 'On-call Engineer' })).toHaveProperty(
    'errors.escalation',
  );
  await parses(source);
});

it('sends rejected records to a distinct terminal path', async () => {
  const { source, explanation } = valid(
    generateImport({
      source: '東京',
      rule: 'ID present',
      accepted: 'Ledger',
      rejected: 'Rejects',
    }),
  );
  expect(source).toContain('Read["東京"] --> Check{"ID present?"}');
  expect(source).toContain('Check -->|Yes| Accept["Ledger"]');
  expect(source).toContain('Check -->|No| Review["Rejects"]');
  expect(source).not.toContain('Review -->');
  expect(explanation).toContain('Rejected rows go only to Rejects.');
  expect(generateImport({ ...importDefaults, rejected: 'ORDERS' })).toHaveProperty(
    'errors.rejected',
  );
  await parses(source);
});

describe('team structure', () => {
  for (const nested of [true, false]) {
    it('constructs exactly two reporting lines, nested: ' + String(nested), async () => {
      const { source, explanation } = valid(
        generateTeam({
          manager: 'Équipe 2',
          first: 'Designer',
          second: 'A'.repeat(18),
          nested,
        }),
      );
      expect(source.split('\n').slice(1)).toEqual([
        '  Manager["Équipe 2"] --> First["Designer"]',
        (nested ? '  First' : '  Manager') + ' --> Second["' + 'A'.repeat(18) + '"]',
      ]);
      expect(explanation).toContain(
        'A'.repeat(18) + ' reports to ' + (nested ? 'Designer.' : 'Équipe 2.'),
      );
      await parses(source);
    });
  }
  it.each([
    { first: 'director' },
    { second: ' Director ' },
    { second: 'Design  lead' },
    { manager: 'Équipe', first: 'E\u0301quipe' },
  ])('rejects duplicate or self-reporting roles %o', (changes) => {
    expect(generateTeam({ ...teamDefaults, ...changes }).kind).toBe('invalid');
  });
});

describe('project milestones', () => {
  it('moves one event with its owner, leaving unrelated dates untouched', async () => {
    const input = Object.freeze({
      ...milestonesDefaults,
      secondDate: '2027-03-19',
      secondOwner: 'QA',
    });
    const { source, explanation } = valid(generateMilestones(input));
    expect(source.split('\n').slice(2)).toEqual([
      '  2027-03-01 : Kickoff - Product',
      '  2027-03-15 : Launch - Engineering',
      '  2027-03-19 : Demo - QA',
    ]);
    expect(explanation).toBe(
      'Kickoff (Product) on 2027-03-01; Launch (Engineering) on 2027-03-15; Demo (QA) on 2027-03-19.',
    );
    await parses(source);
  });
  it('keeps ties in form order and accepts calendar limits and Unicode', async () => {
    const { source } = valid(
      generateMilestones({
        ...milestonesDefaults,
        first: 'Été',
        firstDate: '2099-12-31',
        second: '東京',
        secondDate: '1900-01-01',
        thirdDate: '1900-01-01',
        thirdOwner: 'B'.repeat(12),
      }),
    );
    expect(source).toContain(
      '1900-01-01 : 東京 - Design\n  1900-01-01 : Launch - ' +
        'B'.repeat(12) +
        '\n  2099-12-31 : Été - Product',
    );
    await parses(source);
  });
  it('accepts leap day only in a leap year', async () => {
    const { source } = valid(
      generateMilestones({ ...milestonesDefaults, thirdDate: '2000-02-29' }),
    );
    expect(source.split('\n')[2]).toBe('  2000-02-29 : Launch - Engineering');
    await parses(source);
  });
  it.each([
    '',
    '1899-12-31',
    '1900-02-29',
    '2027-02-29',
    '2027-04-31',
    '2100-01-01',
    '2027-1-01',
    '2027-13-01',
    '2027-03-01\n',
    '2027-03-01 : x',
  ])('rejects malformed or out-of-range date %j', (value) => {
    const result = generateMilestones({
      ...milestonesDefaults,
      firstDate: value,
      secondDate: value,
      thirdDate: value,
    });
    for (const date of ['firstDate', 'secondDate', 'thirdDate'])
      expect(result).toHaveProperty('errors.' + date);
  });
});
