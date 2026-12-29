import mermaid from 'mermaid';
import { beforeAll, describe, expect, it } from 'vitest';
import { getTemplate } from '../../../src/data/templates';
import {
  purchaseDefaults,
  generatePurchase,
  onboardingDefaults,
  generateOnboarding,
  supportDefaults,
  generateSupport,
  refundDefaults,
  generateRefund,
  journeyDefaults,
  generateJourney,
} from '../../../src/lib/templates/business';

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
  { slug: 'purchase-approval', defaults: purchaseDefaults, generate: generatePurchase },
  { slug: 'employee-onboarding', defaults: onboardingDefaults, generate: generateOnboarding },
  { slug: 'support-routing', defaults: supportDefaults, generate: generateSupport },
  { slug: 'refund-decision', defaults: refundDefaults, generate: generateRefund },
  { slug: 'customer-journey', defaults: journeyDefaults, generate: generateJourney },
];

async function valid(result: ReturnType<(typeof forms)[number]['generate']>) {
  if (result.kind === 'invalid') throw new Error(JSON.stringify(result.errors));
  await expect(mermaid.parse(result.source, { suppressErrors: false })).resolves.toBeTruthy();
  return result;
}

describe.each(forms)('$slug', ({ slug, defaults, generate }) => {
  it('reproduces the reviewed public example', async () => {
    const { source } = await valid(generate(defaults));
    expect(source).toBe(getTemplate(slug)?.source);
  });
  it('rejects missing, inherited, extra and mistyped fields', () => {
    for (const input of [
      null,
      [],
      {},
      Object.create(defaults),
      { ...defaults, unexpected: true },
    ]) {
      expect(generate(input).kind).toBe('invalid');
    }
    for (const key of Object.keys(defaults)) {
      for (const bad of [1, '', 'X\nclick Y', '%%{init}%%', '<a>', 'X:5:Y', 'X'.repeat(19)]) {
        expect(generate({ ...defaults, [key]: bad })).toHaveProperty('errors.' + key);
      }
    }
  });
});

describe('purchase decisions', () => {
  it.each([
    ['9', '10', 'Only Ops approval is required.'],
    ['500', '500', 'Ops and Finance approval are required.'],
    ['100', '99', 'Ops and Finance approval are required.'],
  ])('compares %s with %s numerically', async (amount, threshold, message) => {
    const { source, explanation } = await valid(
      generatePurchase({ ...purchaseDefaults, amount, threshold, first: 'Ops' }),
    );
    expect(explanation).toBe(message);
    expect(source).toContain('Purchase ' + amount);
    expect(source).toContain('Limit{At least ' + threshold + '?}');
    expect(source).toContain('First -->|No| Reject');
    expect(source).toContain('Second -->|No| Reject');
  });
  it.each(['0', '-1', '1e3', '1.5', '0002', '1000000'])(
    'rejects %s as a whole amount',
    (amount) => {
      expect(generatePurchase({ ...purchaseDefaults, amount })).toHaveProperty('errors.amount');
    },
  );
});

describe('onboarding dependencies', () => {
  it.each([
    [true, '2', '3', 'March 4, 2027'],
    [true, '7', '1', 'March 8, 2027'],
    [true, '4', '4', 'March 5, 2027'],
    [false, '2', '3', 'March 6, 2027'],
    [false, '7', '7', 'March 15, 2027'],
  ] as const)(
    'parallel %s, equipment %s, paperwork %s',
    async (parallel, equipment, paperwork, expected) => {
      const { source, explanation } = await valid(
        generateOnboarding({
          ...onboardingDefaults,
          parallel,
          equipment,
          paperwork,
          equipmentOwner: 'Team',
        }),
      );
      expect(explanation).toContain('Access starts on ' + expected + '.');
      expect(source).toContain('Team equipment :kit, 2027-03-01, ' + equipment + 'd');
      expect(source).toContain(
        ':forms, ' + (parallel ? '2027-03-01' : 'after kit') + ', ' + paperwork + 'd',
      );
      expect(source).toContain('Access :milestone, access, after kit forms, 0d');
      if (expected === 'March 15, 2027')
        expect(source).toContain('weekday monday\n  tickInterval 1week');
    },
  );
  it('handles calendar boundaries without timezone drift', async () => {
    const leap = await valid(generateOnboarding({ ...onboardingDefaults, start: '2028-02-26' }));
    expect(leap.explanation).toContain('February 29, 2028');
    const winter = await valid(generateOnboarding({ ...onboardingDefaults, start: '2027-12-30' }));
    expect(winter.explanation).toContain('January 2, 2028');
  });
  it.each(['title', 'SEction A', 'click', 'call', '2027-01-01', 'a'.repeat(11)])(
    'rejects an unsafe or long role: %s',
    (equipmentOwner) => {
      expect(generateOnboarding({ ...onboardingDefaults, equipmentOwner })).toHaveProperty(
        'errors.equipmentOwner',
      );
    },
  );
  it('rejects out-of-range durations', () => {
    expect(generateOnboarding({ ...onboardingDefaults, equipment: '8' })).toHaveProperty(
      'errors.equipment',
    );
  });
});

it('keeps all routes and repeated team names without priority', async () => {
  const { source, explanation } = await valid(
    generateSupport({
      billing: 'Équipe',
      technical: 'Équipe',
      fallback: 'Front desk',
      priority: false,
    }),
  );
  expect(source).not.toContain('Urgent');
  expect(source).toContain('Start([Ticket]) --> Topic{Topic?}');
  expect(source).toContain('Topic -->|Billing| Billing["Équipe"]');
  expect(source).toContain('Topic -->|Technical| Tech["Équipe"]');
  expect(source).toContain('Topic -->|Other| Fallback["Front desk"]');
  expect(explanation).toContain('Other topics go to Front desk.');
});

it.each(['1899-12-31', '1900-02-29', '2028-04-31', '2027-3-1', '2027-00-01', '2100-01-01'])(
  'rejects invalid date %s',
  (date) => {
    expect(generateOnboarding({ ...onboardingDefaults, start: date })).toHaveProperty(
      'errors.start',
    );
    expect(generateRefund({ ...refundDefaults, purchase: date })).toHaveProperty('errors.purchase');
  },
);

describe('refund eligibility', () => {
  it.each([
    ['2027-03-14', false, 'Eligible under this policy.'],
    ['2027-03-15', false, 'Outside the return window.'],
    ['2027-03-13', true, 'Excluded items are not eligible.'],
    ['2027-03-15', true, 'Excluded items are not eligible.'],
  ] as const)('request %s, excluded %s', async (request, excluded, outcome) => {
    const { source, explanation } = await valid(
      generateRefund({ ...refundDefaults, request, excluded }),
    );
    expect(explanation).toBe(outcome + ' The last day for eligible items is March 14, 2027.');
    expect(source).toContain((excluded ? 'Excluded item ' : 'Request ') + request);
    expect(source).toContain('Cutoff{By 2027-03-14 inclusive?}');
  });
  it('counts purchase day as day one, including leap day', async () => {
    const { source, explanation } = await valid(
      generateRefund({
        ...refundDefaults,
        purchase: '2028-02-29',
        request: '2028-03-01',
        days: '1',
      }),
    );
    expect(source).toContain('By 2028-02-29 inclusive?');
    expect(explanation).toContain('Outside the return window.');
  });
  it('rejects pre-purchase requests and excessive windows', () => {
    const result = generateRefund({ ...refundDefaults, request: '2027-02-28', days: '366' });
    expect(result).toHaveProperty('errors.request');
    expect(result).toHaveProperty('errors.days');
  });
});

describe('customer experience', () => {
  it('does not sort the journey when a score changes', async () => {
    const { source, explanation } = await valid(
      generateJourney({ ...journeyDefaults, middleScore: '5', actor: 'Guest' }),
    );
    expect(source).toContain('Browse: 4: Guest\n    Pay: 5: Guest\n    Receive: 5: Guest');
    expect(explanation).toBe('Lowest score: Browse (4 of 5).');
  });
  it('reports tied low points in stage order', async () => {
    const { explanation } = await valid(
      generateJourney({ ...journeyDefaults, firstScore: '1', lastScore: '1' }),
    );
    expect(explanation).toBe('Lowest score: Browse, Receive (1 of 5).');
  });
  it('rejects directives, oversized labels and invalid scores', () => {
    const result = generateJourney({
      ...journeyDefaults,
      first: 'SECTION Test',
      middle: 'title Hi',
      actor: 'a'.repeat(15),
      middleScore: '6',
      lastScore: '0',
    });
    for (const key of ['first', 'middle', 'actor', 'middleScore', 'lastScore'])
      expect(result).toHaveProperty('errors.' + key);
  });
});
