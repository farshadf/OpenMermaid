import { recipeSlugs, templateSlugs } from '../../fixtures/catalogue';
import { normalizeCatalogueText } from '../../../src/lib/templates/search.ts';
import { describe, expect, it } from 'vitest';

import {
  diagramTemplates,
  templateCategoryOrder,
  type TemplateCategory,
} from '../../../src/data/templates.ts';
import {
  TEMPLATE_USAGE_MAX_AGE_MS,
  selectCatalogueItems,
  parseCatalogueState,
  resultGrouping,
  sortCatalogueItems,
  validateTemplateUsageSnapshot,
  writeCatalogueState,
  type CatalogueItem,
} from '../../../src/lib/templates/catalogue.ts';

const expectedCategorySlugs: Readonly<Record<TemplateCategory, readonly string[]>> = {
  'process-workflow': [
    'flowchart-starter',
    'state-starter',
    'journey-starter',
    'gantt-starter',
    'gitgraph-starter',
    'event-modeling-starter',
    'swimlane-starter',
    'incident-triage-recipe',
    'release-gate-recipe',
    'kanban-starter',
    'timeline-starter',
    'release-gantt-recipe',
    'sign-in-decisions',
    'session-lifecycle',
    'purchase-approval',
    'employee-onboarding',
    'support-routing',
    'refund-decision',
    'customer-journey',
    'team-structure',
    'project-milestones',
  ],
  'software-systems': [
    'sequence-starter',
    'class-starter',
    'er-starter',
    'requirement-starter',
    'treeview-starter',
    'api-retry-recipe',
    'block-starter',
    'packet-starter',
    'architecture-starter',
    'c4-starter',
    'oauth-code-recipe',
    'order-schema-recipe',
    'sign-in-sequence',
    'sign-in-architecture',
    'deployment-pipeline',
    'rollback-decision',
    'data-import',
  ],
  'data-comparison': [
    'pie-starter',
    'quadrant-starter',
    'venn-starter',
    'sankey-starter',
    'xychart-starter',
    'radar-starter',
    'treemap-starter',
  ],
  'strategy-analysis': [
    'ishikawa-starter',
    'wardley-starter',
    'cynefin-starter',
    'mindmap-starter',
  ],
  'syntax-diagnostics': [
    'info-starter',
    'railroad-starter',
    'railroad-ebnf-starter',
    'railroad-abnf-starter',
    'railroad-peg-starter',
  ],
};

const items: readonly CatalogueItem[] = [
  {
    slug: 'api-retry-recipe',
    name: 'API retry sequence recipe',
    searchText: 'API retry sequence service backoff',
    directive: '',
    aliases: [],
    facets: {},
    category: 'software-systems',
    maturity: 'stable',
    kind: 'recipe',
    recommendedRank: 2,
    usageCount: 40,
  },
  {
    slug: 'flowchart-starter',
    name: 'Flowchart starter',
    searchText: 'Flowchart process decision workflow',
    directive: '',
    aliases: [],
    facets: {},
    category: 'process-workflow',
    maturity: 'stable',
    kind: 'starter',
    recommendedRank: 1,
    usageCount: 80,
  },
  {
    slug: 'mindmap-starter',
    name: 'Mindmap starter',
    searchText: 'Mindmap ideas hierarchy',
    directive: '',
    aliases: [],
    facets: {},
    category: 'strategy-analysis',
    maturity: 'experimental',
    kind: 'starter',
    recommendedRank: 3,
  },
];

describe('template catalogue data', () => {
  it('keeps a complete, explicitly faceted catalogue with stable ranks', () => {
    expect(diagramTemplates.map((t) => t.slug)).toEqual(templateSlugs);
    expect(
      diagramTemplates.map(({ recommendedRank }) => recommendedRank).sort((a, b) => a - b),
    ).toEqual(Array.from({ length: templateSlugs.length }, (_, index) => index + 1));
    expect(new Set(diagramTemplates.map(({ slug }) => slug)).size).toBe(templateSlugs.length);
    expect(
      diagramTemplates.filter(({ kind }) => kind === 'recipe').map(({ slug }) => slug),
    ).toEqual(recipeSlugs);

    for (const category of templateCategoryOrder) {
      expect(
        diagramTemplates
          .filter((template) => template.category === category)
          .map(({ slug }) => slug),
      ).toEqual(expectedCategorySlugs[category]);
    }
  });
});

describe('template catalogue state and matching', () => {
  it.each([
    ['', 'category'],
    ['q=chart', 'none'],
    ['q=chart&group=category', 'category'],
    ['q=chart&group=kind', 'kind'],
    ['q=chart&group=invalid', 'none'],
    ['q=%20&group=auto', 'category'],
  ])('uses ranked search unless a grouping is explicit: %s', (params, expected) => {
    expect(resultGrouping(parseCatalogueState(new URLSearchParams(params)))).toBe(expected);
  });

  it('parses repeated valid facets and ignores unsupported values', () => {
    const state = parseCatalogueState(
      new URLSearchParams(
        'q=api+retry&category=software-systems&category=unknown&maturity=stable&kind=recipe&sort=name&group=kind',
      ),
    );

    expect(state).toEqual({
      query: 'api retry',
      facets: {},
      categories: ['software-systems'],
      maturities: ['stable'],
      kinds: ['recipe'],
      sort: 'name',
      group: 'kind',
    });
  });

  it('bounds legacy search parameters without writing queries back', () => {
    const state = parseCatalogueState(new URLSearchParams({ q: `api ${'x'.repeat(200)}` }));
    expect(state.query).toHaveLength(120);
    expect(
      writeCatalogueState(
        new URL('https://openmermaid.example/templates/'),
        state,
      ).searchParams.get('q'),
    ).toBeNull();
  });

  it('writes canonical catalogue parameters while preserving unrelated URL state', () => {
    const initial = new URL(
      'https://openmermaid.example/templates/?campaign=docs&q=old&category=bad',
    );
    const state = parseCatalogueState(
      new URLSearchParams(
        'q=api+retry&category=software-systems&maturity=stable&kind=recipe&sort=name&group=none',
      ),
    );

    expect(writeCatalogueState(initial, state).toString()).toBe(
      'https://openmermaid.example/templates/?campaign=docs&category=software-systems&maturity=stable&kind=recipe&sort=name&group=none',
    );
  });

  it('normalizes Unicode and requires every query token to match', () => {
    expect(normalizeCatalogueText('  Séquence—API  ')).toBe('sequence api');
    expect(
      selectCatalogueItems(items, parseCatalogueState(new URLSearchParams('q=retry+API'))).matches,
    ).toHaveLength(1);
    expect(
      selectCatalogueItems(items, parseCatalogueState(new URLSearchParams('q=retry+database')))
        .matches,
    ).toHaveLength(0);
  });

  it('combines facets with AND and selected values within a facet with OR', () => {
    const state = parseCatalogueState(
      new URLSearchParams(
        'q=api+retry&category=software-systems&category=process-workflow&maturity=stable&kind=recipe',
      ),
    );
    expect(selectCatalogueItems(items, state).matches.map(({ slug }) => slug)).toEqual([
      'api-retry-recipe',
    ]);
  });

  it('bounds extended facets to rendered choices and keeps publication dates in order', () => {
    const state = parseCatalogueState(
      new URLSearchParams('family=ignored&family=class&family=sequence&guided=yes&sort=recent'),
      { family: ['sequence', 'class'], guided: ['yes'] },
    );
    expect(state.facets).toEqual({ family: ['sequence', 'class'], guided: ['yes'] });
    const rows = items.map((item, index) => ({
      ...item,
      facets: { family: [index === 1 ? 'class' : 'sequence'], guided: ['yes'] },
      ...(index === 1 ? {} : { publishedOn: index === 2 ? '2026-07-17' : '2026-02-01' }),
    }));
    expect(selectCatalogueItems(rows, state).matches.map((item) => item.slug)).toEqual([
      'mindmap-starter',
      'api-retry-recipe',
      'flowchart-starter',
    ]);
  });

  it('sorts deterministically by recommendation, name, or reported lower-bound usage', () => {
    expect(sortCatalogueItems(items, 'recommended').map(({ slug }) => slug)).toEqual([
      'flowchart-starter',
      'api-retry-recipe',
      'mindmap-starter',
    ]);
    expect(sortCatalogueItems(items, 'name').map(({ slug }) => slug)).toEqual([
      'api-retry-recipe',
      'flowchart-starter',
      'mindmap-starter',
    ]);
    expect(sortCatalogueItems(items, 'popular').map(({ slug }) => slug)).toEqual([
      'flowchart-starter',
      'api-retry-recipe',
      'mindmap-starter',
    ]);
  });
});

describe('template aggregate usage seam', () => {
  const now = Date.parse('2026-07-27T12:00:00.000Z');
  const slugs = new Set(['flowchart-starter', 'sequence-starter']);

  it('accepts fresh privacy-thresholded lower-bound counts and ignores unknown future slugs', () => {
    expect(
      validateTemplateUsageSnapshot(
        {
          generatedAt: '2026-07-27T11:00:00.000Z',
          counts: {
            'flowchart-starter': 120,
            'sequence-starter': 20,
            'future-starter': 500,
          },
        },
        slugs,
        now,
      ),
    ).toEqual({
      generatedAt: '2026-07-27T11:00:00.000Z',
      counts: { 'flowchart-starter': 120, 'sequence-starter': 20 },
    });
  });

  it.each([
    {
      label: 'stale',
      value: {
        generatedAt: new Date(now - TEMPLATE_USAGE_MAX_AGE_MS - 1).toISOString(),
        counts: { 'flowchart-starter': 20 },
      },
    },
    {
      label: 'far-future',
      value: {
        generatedAt: '2026-07-28T12:00:00.000Z',
        counts: { 'flowchart-starter': 20 },
      },
    },
    {
      label: 'below-threshold',
      value: {
        generatedAt: '2026-07-27T11:00:00.000Z',
        counts: { 'flowchart-starter': 19 },
      },
    },
    {
      label: 'fractional',
      value: {
        generatedAt: '2026-07-27T11:00:00.000Z',
        counts: { 'flowchart-starter': 20.5 },
      },
    },
  ])('rejects a $label aggregate snapshot', ({ value }) => {
    expect(validateTemplateUsageSnapshot(value, slugs, now)).toBeUndefined();
  });
});
