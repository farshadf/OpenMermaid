import mermaid from 'mermaid';
import { beforeAll, describe, expect, it } from 'vitest';
import { getTemplate } from '../../../src/data/templates';
import {
  oauthDefaults,
  generateOauth,
  signInDefaults,
  generateSignIn,
  decisionDefaults,
  generateDecision,
  architectureDefaults,
  generateArchitecture,
  sessionDefaults,
  generateSession,
} from '../../../src/lib/templates/identity';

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
  { slug: 'oauth-code-recipe', defaults: oauthDefaults, generate: generateOauth },
  { slug: 'sign-in-sequence', defaults: signInDefaults, generate: generateSignIn },
  { slug: 'sign-in-decisions', defaults: decisionDefaults, generate: generateDecision },
  { slug: 'sign-in-architecture', defaults: architectureDefaults, generate: generateArchitecture },
  { slug: 'session-lifecycle', defaults: sessionDefaults, generate: generateSession },
];

function valid(result: ReturnType<(typeof forms)[number]['generate']>) {
  if (result.kind === 'invalid') throw new Error(JSON.stringify(result.errors));
  return result;
}

async function parses(source: string) {
  await expect(mermaid.parse(source, { suppressErrors: false })).resolves.toBeTruthy();
}

describe.each(forms)('$slug', ({ slug, defaults, generate }) => {
  it('generates the exact reviewed default source', async () => {
    const { source } = valid(generate(defaults));
    expect(source).toBe(getTemplate(slug)?.source);
    await parses(source);
  });
  it('rejects incomplete, inherited, extra, and mistyped fields', () => {
    for (const input of [
      null,
      [],
      {},
      '',
      true,
      Object.create(defaults),
      { ...defaults, extra: false },
    ]) {
      expect(generate(input).kind).toBe('invalid');
    }
    for (const key of Object.keys(defaults)) {
      expect(generate({ ...defaults, [key]: 1 })).toHaveProperty('errors.' + key);
    }
  });
});

describe('participant labels', () => {
  it.each([
    '',
    ' ',
    '!',
    'x'.repeat(25),
    'West\nend',
    'A;participant X',
    'A\rB',
    'A\u2028B',
    'A\u202eB',
    'A-->B',
    'A"]',
    '%%{init}%%',
    'x#59;',
    '<x>',
    'https://x.eu',
  ])('rejects %j', (value) => {
    const oauth = generateOauth({ ...oauthDefaults, client: value, provider: value });
    const signIn = generateSignIn({ ...signInDefaults, app: value, provider: value });
    const architecture = generateArchitecture({ browser: value, gateway: value, provider: value });
    expect(oauth).toHaveProperty('errors.client');
    expect(signIn).toHaveProperty('errors.app');
    expect(architecture).toHaveProperty('errors.browser');
    expect(architecture).toHaveProperty('errors.gateway');
    for (const result of [oauth, signIn, architecture])
      expect(result).toHaveProperty('errors.provider');
  });
  it.each(['Équipe 2', '東京', 'end', 'A'.repeat(24)])(
    'separates repeated roles named %s using stable IDs',
    async (name) => {
      const { source } = valid(generateSignIn({ ...signInDefaults, app: name, provider: name }));
      expect(source).toContain('participant A as ' + name);
      expect(source).toContain('participant I as ' + name);
      expect(source).toContain('A->>I: Start verification');
      await parses(source);
    },
  );
});

describe('OAuth code exchange', () => {
  for (const denial of [true, false]) {
    it(
      denial ? 'keeps denied requests outside token exchange' : 'only shows approval',
      async () => {
        const { source } = valid(
          generateOauth({ client: 'Portal', provider: 'Login server', denial }),
        );
        const [approval, rejection] = source.split('else Denied');
        expect(source).toContain('participant B as Browser');
        expect(source).toContain('participant C as Portal');
        expect(source).toContain('participant S as Login server');
        expect(approval).toMatch(
          /B->>C: Return code\s+C->>S: Exchange code with verifier\s+S-->>C: Access token/u,
        );
        expect(source.includes('alt Approved')).toBe(denial);
        if (denial) {
          expect(rejection?.trim().split(/\n +/u)).toEqual([
            'S-->>B: Redirect with error',
            'B->>C: Return denial',
            'end',
          ]);
        } else expect(rejection).toBeUndefined();
        await parses(source);
      },
    );
  }
});

describe('sign-in sequence', () => {
  for (const secondFactor of [false, true]) {
    for (const failure of [false, true]) {
      it('factor ' + String(secondFactor) + ', failure ' + String(failure), async () => {
        const { source } = valid(generateSignIn({ ...signInDefaults, secondFactor, failure }));
        const [success, rejection] = source.split('else Check fails');
        expect(success).toMatch(/I-->>A: Verified\s+A-->>U: Start session/u);
        expect(source.includes('I->>U: Request second factor')).toBe(secondFactor);
        if (secondFactor)
          expect(success).toMatch(/U->>I: Respond to challenge[\s\S]+I-->>A: Verified/u);
        if (failure)
          expect(rejection?.trim().split(/\n +/u)).toEqual([
            'I-->>A: Rejected',
            'A-->>U: No session',
            'end',
          ]);
        else expect(rejection).toBeUndefined();
        await parses(source);
      });
    }
  }
});

describe('sign-in decision tree', () => {
  for (const attempts of ['1', '2', '3', '4', '5']) {
    for (const recovery of [false, true]) {
      it(attempts + ' attempts, recovery ' + String(recovery), async () => {
        const { source } = valid(generateDecision({ attempts, recovery }));
        expect(source.match(/.+\| Access\[Grant access\]/gu)).toEqual([
          '  Check -->|Yes| Access[Grant access]',
        ]);
        if (attempts === '1') {
          expect(source).toContain('Check -->|No| Denied[Access denied]');
          expect(source).not.toMatch(/Retry|Limit/u);
        } else {
          expect(source).toContain('Check -->|No| Limit{' + attempts + ' failures reached?}');
          expect(source).toContain('Limit -->|No| Retry[Try again]\n  Retry --> Check');
          expect(source).toContain('Limit -->|Yes| Denied[Access denied]');
        }
        expect(source.includes('Denied --> Recover[Offer account recovery]')).toBe(recovery);
        expect(source).not.toContain('Recover -->');
        await parses(source);
      });
    }
  }
  it('rejects more than five attempts', () => {
    expect(generateDecision({ ...decisionDefaults, attempts: '6' })).toHaveProperty(
      'errors.attempts',
    );
  });
});

it('keeps the browser and provider outside the application and shows no ordered messages', async () => {
  const { source } = valid(
    generateArchitecture({ browser: 'Client', gateway: 'Edge', provider: 'External ID' }),
  );
  const [before, after] = source.split('  end\n');
  expect(before).toContain('Browser["Client"]\n  subgraph App[Application boundary]');
  expect(before).toContain('Gateway["Edge"] --- Service[Application service]');
  expect(before).not.toContain('Provider');
  expect(after).toContain('Provider["External ID"]');
  expect(after).toContain('Browser --- Gateway\n  Gateway --- Provider');
  expect(source).not.toContain('-->');
  await parses(source);
});

describe('session lifetime', () => {
  for (const renewal of [true, false]) {
    for (const signOut of [true, false]) {
      it('renewal ' + String(renewal) + ', sign out ' + String(signOut), async () => {
        const { source } = valid(generateSession({ minutes: '45', renewal, signOut }));
        expect(source.includes('Active --> SignedOut: sign out')).toBe(signOut);
        expect(source).toContain(
          'Active --> Expired: 45 minutes ' + (renewal ? 'without renewal' : 'elapsed'),
        );
        expect(source).toContain('Expired --> SignedOut: request new sign-in');
        expect(source.includes('Active --> ResetTimer: renew before expiry')).toBe(renewal);
        expect(source.match(/^ +\w+ --> Active\b.*$/gmu)).toEqual([
          '  SignedOut --> Active: sign in',
          ...(renewal ? ['  ResetTimer --> Active'] : []),
        ]);
        await parses(source);
      });
    }
  }
  it('includes both whole-minute limits', async () => {
    for (const minutes of ['1', '1440']) {
      const { source } = valid(generateSession({ ...sessionDefaults, minutes }));
      expect(source).toContain(
        minutes === '1' ? '1 minute without renewal' : '1440 minutes without renewal',
      );
      await parses(source);
    }
  });
});

it.each(['', '00', '0', '01', '1.0', '-1', ' 1', '1\n', '1;end', '1e2', '1441', '99999'])(
  'rejects malformed or out-of-range values %j',
  (value) => {
    expect(generateDecision({ ...decisionDefaults, attempts: value })).toHaveProperty(
      'errors.attempts',
    );
    expect(generateSession({ ...sessionDefaults, minutes: value })).toHaveProperty(
      'errors.minutes',
    );
  },
);
