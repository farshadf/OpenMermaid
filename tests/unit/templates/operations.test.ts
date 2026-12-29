import mermaid from 'mermaid';
import { beforeAll, describe, expect, it } from 'vitest';
import { getTemplate } from '../../../src/data/templates';
import {
  gateDefaults,
  generateGate,
  generateOrder,
  generateRetry,
  generateTriage,
  orderDefaults,
  retryDefaults,
  triageDefaults,
} from '../../../src/lib/templates/operations';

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
  { slug: 'release-gate-recipe', defaults: gateDefaults, generate: generateGate },
  { slug: 'incident-triage-recipe', defaults: triageDefaults, generate: generateTriage },
  { slug: 'api-retry-recipe', defaults: retryDefaults, generate: generateRetry },
  { slug: 'order-schema-recipe', defaults: orderDefaults, generate: generateOrder },
];

function valid(result: ReturnType<(typeof forms)[number]['generate']>) {
  if (result.kind === 'invalid') throw new Error(JSON.stringify(result.errors));
  return result;
}

async function parses(source: string) {
  await expect(mermaid.parse(source, { suppressErrors: false })).resolves.toBeTruthy();
}

describe.each(forms)('$slug', ({ slug, defaults, generate }) => {
  it('starts with the exact public example', () => {
    expect(valid(generate(defaults)).source).toBe(getTemplate(slug)?.source);
  });
  it('refuses missing, additional, inherited, or mistyped fields', () => {
    for (const input of [
      null,
      [],
      {},
      true,
      'value',
      { ...defaults, extra: 'field' },
      Object.create(defaults),
    ]) {
      expect(generate(input).kind).toBe('invalid');
    }
    for (const key of Object.keys(defaults)) {
      const result = generate({ ...defaults, [key]: 1 });
      expect(result.kind).toBe('invalid');
      expect(result).toHaveProperty('errors.' + key);
    }
  });
});

describe('release gate', () => {
  for (const [gate, pass, fail] of [
    ['all', 'all gates pass', 'a gate fails'],
    ['tests', 'tests pass', 'tests fail'],
    ['review', 'review approved', 'review rejected'],
  ] as const) {
    for (const failure of ['stop', 'rebuild']) {
      for (const rollback of [true, false]) {
        it([gate, failure, rollback ? 'rollback' : 'no rollback'].join(', '), async () => {
          const { source } = valid(generateGate({ gate, failure, rollback }));
          expect(source).toContain('Candidate --> Verified: ' + pass);
          expect(source).toContain('Candidate --> Blocked: ' + fail);
          expect(source.split('\n').filter((line) => line.startsWith('  Blocked -->'))).toEqual([
            failure === 'stop'
              ? '  Blocked --> [*]: stop release'
              : '  Blocked --> Candidate: fix and rebuild',
          ]);
          expect(source.match(/^.+ --> Released:.+$/gmu)).toEqual([
            '  Verified --> Released: promote artifact',
          ]);
          expect(source.includes('Released --> RolledBack')).toBe(rollback);
          expect(source.includes('RolledBack --> Candidate')).toBe(rollback);
          await parses(source);
        });
      }
    }
  }
});

describe('triage', () => {
  for (const severity of ['impact', 'priority']) {
    for (const escalate of [true, false]) {
      it(severity + (escalate ? ' with escalation' : ' without escalation'), async () => {
        const { source } = valid(
          generateTriage({ severity, escalate, lead: 'Duty manager', responder: 'Desk' }),
        );
        expect(source).toContain('Confirm -->|No| Close[Document and close]');
        expect(source).not.toContain('Close -->');
        expect(source).toContain(
          'Severity -->|' + (severity === 'impact' ? 'High' : 'P1') + '| Page["Page Duty manager"]',
        );
        expect(source).toContain(
          'Severity -->|' + (severity === 'impact' ? 'Low' : 'P2') + '| Queue["Assign Desk"]',
        );
        expect(source.includes('Check -->|No| Page')).toBe(escalate);
        expect(source.includes('Queue --> Mitigate')).toBe(!escalate);
        await parses(source);
      });
    }
  }
  it('distinguishes the two actions even when the same owner responds to both', async () => {
    const { source } = valid(
      generateTriage({ ...triageDefaults, lead: 'Équipe 東京', responder: 'Équipe 東京' }),
    );
    expect(source).toContain('Page["Page Équipe 東京"]');
    expect(source).toContain('Queue["Assign Équipe 東京"]');
    await parses(source);
  });
  it.each([
    '',
    '   ',
    '---',
    'x'.repeat(25),
    'a --> b',
    'x\nclick',
    'a"x',
    'x\u2028y',
    'x\u202ey',
    '<b>Team</b>',
    'x; y',
    'x #59;',
    '%%{init}%%',
  ])('rejects unsafe labels: %j', (value) => {
    const result = generateTriage({ ...triageDefaults, lead: value, responder: value });
    expect(result).toHaveProperty('errors.lead');
    expect(result).toHaveProperty('errors.responder');
  });
});

describe('retry policy', () => {
  for (const attempts of [1, 2, 3, 4, 5]) {
    for (const fallback of ['error', 'queue']) {
      it(String(attempts) + ' attempts, ' + fallback, async () => {
        const { source } = valid(
          generateRetry({ attempts: String(attempts), fallback, delay: '60' }),
        );
        const final = fallback === 'error' ? 'Show error' : 'Queue for review';
        expect(source.match(/Client->>Service:/gu)).toHaveLength(1);
        if (attempts === 1) {
          expect(source).not.toMatch(/loop|Retry waits/u);
          expect(source).toContain(
            'alt Success\n    Service-->>Client: Return result\n  else Temporary failure\n    Client->>Client: ' +
              final,
          );
        } else {
          expect(source).toContain('loop Up to ' + String(attempts) + ' attempts');
          expect(source).toContain(
            'alt Last attempt\n      Client->>Client: ' + final + '\n    else Retry available',
          );
          expect(
            source
              .split('\n')
              .find((line) => line.includes('Retry waits'))
              ?.trim(),
          ).toBe(
            'Client->>Client: Retry waits ' +
              ['60s', '120s', '240s', '480s'].slice(0, attempts - 1).join(', '),
          );
        }
        await parses(source);
      });
    }
  }
  it('returns without sending a third request after second-attempt success', () => {
    const { source } = valid(generateRetry(retryDefaults));
    const lines = source.split('\n').map((line) => line.trim());
    expect(lines.slice(lines.indexOf('Client->>Service: Request'))).toEqual([
      'Client->>Service: Request',
      'break Success',
      'Service-->>Client: Return result and stop',
      'end',
      'Service-->>Client: Temporary failure',
      'alt Last attempt',
      'Client->>Client: Show error',
      'else Retry available',
      'Client->>Client: Retry waits 1s, 2s',
      'end',
      'end',
    ]);
  });
  it.each(['', '0', '00', '61', '-1', '1.1', '01', ' 1', '1\nclick', '2e1'])(
    'rejects malformed or out-of-range numbers %j',
    (value) => {
      const result = generateRetry({ ...retryDefaults, attempts: value, delay: value });
      expect(result).toHaveProperty('errors.attempts');
      expect(result).toHaveProperty('errors.delay');
    },
  );
  it('rejects six total attempts', () => {
    expect(generateRetry({ ...retryDefaults, attempts: '6' })).toHaveProperty('errors.attempts');
  });
});

describe('purchase schema', () => {
  for (const drafts of [true, false]) {
    for (const repeated of [true, false]) {
      it(
        [drafts ? 'drafts' : 'submitted', repeated ? 'repeated' : 'unique'].join(', '),
        async () => {
          const { source } = valid(generateOrder({ drafts, repeated }));
          expect(source).toContain(drafts ? 'PURCHASE ||--o{ LINE' : 'PURCHASE ||--|{ LINE');
          expect(source).toContain('int purchase_id PK, FK');
          expect(source.includes('int line_number PK')).toBe(repeated);
          expect(source.includes('int product_id PK, FK')).toBe(!repeated);
          expect(source.includes('int product_id FK')).toBe(repeated);
          expect(source).toContain(repeated ? 'PRODUCT ||..o{ LINE' : 'PRODUCT ||--o{ LINE');
          await parses(source);
        },
      );
    }
  }
});
