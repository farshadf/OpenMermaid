import { describe, expect, it } from 'vitest';
import { searchTemplates, type SearchItem } from '../../../src/lib/templates/search.ts';

const release: SearchItem = {
  slug: 'release-gantt-recipe',
  name: 'Release Gantt with parallel checks',
  directive: 'gantt',
  aliases: ['release schedule', 'project timeline'],
  searchText: 'Launch milestone and dependencies',
  recommendedRank: 38,
};
const gantt = {
  ...release,
  slug: 'gantt-starter',
  name: 'Gantt chart starter',
  aliases: ['project timeline'],
  searchText: 'planning',
  recommendedRank: 7,
};
const flow = {
  slug: 'flowchart-starter',
  name: 'Flowchart starter',
  directive: 'flowchart',
  aliases: ['graph', 'flowchart-elk', 'workflow'],
  searchText: 'decision workflow',
  recommendedRank: 1,
};
const sequence = {
  slug: 'api-retry-recipe',
  name: 'API retry sequence recipe',
  directive: 'sequenceDiagram',
  aliases: ['API retry'],
  searchText: 'backoff and service errors',
  recommendedRank: 2,
};
const auth = {
  slug: 'oauth-code-recipe',
  name: 'Authorization code',
  directive: 'sequenceDiagram',
  aliases: ['sign in', 'how users log into my application'],
  searchText: 'OAuth PKCE',
  recommendedRank: 39,
};
const items = [release, gantt, flow, sequence, auth];

describe('shared template search', () => {
  it('finds the same reviewed tasks regardless of source order', () => {
    for (const candidates of [items, [...items].reverse()]) {
      expect(searchTemplates(candidates, 'project timeline').matches).toEqual([gantt, release]);
      expect(searchTemplates(candidates, 'API retry').matches).toEqual([sequence]);
      expect(searchTemplates(candidates, 'How users log into my application?').matches).toEqual([
        auth,
      ]);
      expect(searchTemplates(candidates, 'sign-in').matches).toEqual([auth]);
    }
  });
  it('ranks exact titles and directives, reviewed phrases, full words, then prefixes before breaking ties', () => {
    const rows = [
      'Plan',
      'Plan review',
      'Planet',
      'Plan options',
      'Test',
      'Draft',
      'Plan approval',
    ].map((name, i) => ({
      ...flow,
      slug: name.toLowerCase(),
      recommendedRank: i < 2 ? 1 : 2,
      name,
      directive: i === 4 ? 'plan' : 'flowchart',
      aliases: i === 5 ? ['plan'] : [],
    }));
    expect(searchTemplates(rows, 'plan').matches.map((row) => row.name)).toEqual([
      'Plan',
      'Test',
      'Draft',
      'Plan review',
      'Plan approval',
      'Plan options',
      'Planet',
    ]);
  });
  it('preserves technical terms and both canonical and legacy directives', () => {
    const er = { ...flow, slug: 'er-starter', directive: 'erDiagram', aliases: ['ER'] };
    const c4 = { ...flow, slug: 'c4-starter', directive: 'C4Context', aliases: ['C4'] };
    const set = [...items, er, c4];
    expect(searchTemplates(set, 'C4').matches).toEqual([c4]);
    expect(searchTemplates(set, 'ER').matches).toEqual([er]);
    expect(searchTemplates(set, 'OAuth').matches).toEqual([auth]);
    expect(searchTemplates(set, 'flowchart-elk').matches).toEqual([flow]);
    expect(searchTemplates(set, 'sequenceDiagram').matches).toEqual([sequence, auth]);
  });
  it('preserves input order on an empty query, normalizes pasted phrases, and bounds long input', () => {
    const input = Object.freeze([...items]);
    expect(searchTemplates(input, '   ... ').matches).toEqual(items);
    expect(searchTemplates(input, 'Séquence… API').matches).toEqual([sequence]);
    expect(searchTemplates(input, 'api retry'.padEnd(120) + 'absent').matches).toEqual([sequence]);
    expect(searchTemplates(input, 'retr ap').matches).toEqual([sequence]);
    expect(searchTemplates(input, 'retry database')).toEqual({ matches: [] });
    expect(input).toEqual(items);
  });
  it.each(['Relese', 'Releasse', 'Releaxe', 'ReleasEw', 'Relaese'])(
    'labels a single correction for %s',
    (word) => {
      expect(searchTemplates(items, word + ' schedule')).toEqual({
        matches: [release],
        correction: 'release schedule',
      });
    },
  );
  it('prefers a corrected full phrase over an incidental near word', () => {
    const distractor = { ...flow, searchText: 'relase schedule' };
    expect(searchTemplates([distractor, release], 'relese schedule')).toEqual({
      matches: [release],
      correction: 'release schedule',
    });
  });
  it('never corrects two tokens, two edits, short tokens or an already matching phrase', () => {
    for (const query of ['relese schedle', 'relxxse', 'rety', 'rule', 'tarpit']) {
      expect(searchTemplates(items, query)).toEqual({ matches: [] });
    }
    const exact = { ...flow, aliases: ['relese schedule'] };
    expect(searchTemplates([...items, exact], 'relese schedule')).toEqual({ matches: [exact] });
  });
  it('offers a labeled alternative only within the eligible set and only until a real match exists', () => {
    const other = { ...flow, slug: 'swimlane-starter', recommendedRank: 19 };
    const purchase = {
      ...flow,
      slug: 'purchase-approval',
      aliases: ['approval workflow'],
      recommendedRank: 41,
    };
    expect(searchTemplates([other, ...items], 'approval workflow')).toEqual({
      matches: [],
      alternative: flow,
    });
    expect(searchTemplates([release, sequence], 'approval workflow')).toEqual({ matches: [] });
    expect(searchTemplates([...items, purchase], 'approval workflow')).toEqual({
      matches: [purchase],
    });
  });
});
