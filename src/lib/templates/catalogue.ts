import type { DiagramMaturity, TemplateCategory, TemplateKind } from '../../data/templates.ts';
import {
  normalizeCatalogueText,
  searchTemplates,
  TEMPLATE_QUERY_MAX_LENGTH,
  type SearchItem,
} from './search.ts';
import type { TemplateUsageCountsEventDetail } from './usage-event.ts';

export const TEMPLATE_USAGE_MINIMUM = 20;
export const TEMPLATE_USAGE_MAX_AGE_MS = 48 * 60 * 60 * 1000;

const FUTURE_CLOCK_TOLERANCE_MS = 5 * 60 * 1000;

export const catalogueCategories: readonly TemplateCategory[] = [
  'process-workflow',
  'software-systems',
  'data-comparison',
  'strategy-analysis',
  'syntax-diagnostics',
];
export const catalogueMaturities: readonly DiagramMaturity[] = ['stable', 'beta', 'experimental'];
export const catalogueKinds: readonly TemplateKind[] = ['starter', 'recipe'];
export const catalogueSorts = ['recommended', 'popular', 'name', 'recent'] as const;
export const catalogueGroups = ['auto', 'category', 'maturity', 'kind', 'none'] as const;

export type CatalogueSort = (typeof catalogueSorts)[number];
export type CatalogueGroup = (typeof catalogueGroups)[number];

export const extraFacets = [
  'objective',
  'family',
  'collection',
  'industry',
  'difficulty',
  'guided',
] as const;
type ExtraFacet = (typeof extraFacets)[number];
type Facets = Partial<Record<ExtraFacet, readonly string[]>>;

export interface CatalogueState {
  facets: Facets;
  query: string;
  categories: readonly TemplateCategory[];
  maturities: readonly DiagramMaturity[];
  kinds: readonly TemplateKind[];
  sort: CatalogueSort;
  group: CatalogueGroup;
}

export interface CatalogueItem extends SearchItem {
  facets: Facets;
  publishedOn?: string;
  category: TemplateCategory;
  maturity: DiagramMaturity;
  kind: TemplateKind;
  usageCount?: number;
}

export const defaultCatalogueState: CatalogueState = {
  query: '',
  facets: {},
  categories: [],
  maturities: [],
  kinds: [],
  sort: 'recommended',
  group: 'auto',
};

export function resultGrouping({ group, query }: CatalogueState) {
  if (group !== 'auto') return group;
  return query ? 'none' : 'category';
}

function isAllowed<const T extends string>(
  value: string | null,
  allowed: readonly T[],
): value is T {
  return value !== null && allowed.some((candidate) => candidate === value);
}

function allowedValues<const T extends string>(
  values: readonly string[],
  allowed: readonly T[],
): readonly T[] {
  return allowed.filter((candidate) => values.includes(candidate));
}

export function parseCatalogueState(
  parameters: URLSearchParams,
  options: Facets = {},
): CatalogueState {
  const sortValue = parameters.get('sort');
  const groupValue = parameters.get('group');

  const facets: Facets = {};
  for (const name of extraFacets) {
    const values = allowedValues(parameters.getAll(name), options[name] ?? []);
    if (values.length) facets[name] = values;
  }

  return {
    facets,
    query: parameters.get('q')?.trim().slice(0, TEMPLATE_QUERY_MAX_LENGTH) ?? '',
    categories: allowedValues(parameters.getAll('category'), catalogueCategories),
    maturities: allowedValues(parameters.getAll('maturity'), catalogueMaturities),
    kinds: allowedValues(parameters.getAll('kind'), catalogueKinds),
    sort: isAllowed(sortValue, catalogueSorts) ? sortValue : defaultCatalogueState.sort,
    group: isAllowed(groupValue, catalogueGroups) ? groupValue : defaultCatalogueState.group,
  };
}

export function writeCatalogueState(url: URL, state: CatalogueState): URL {
  const nextUrl = new URL(url);
  for (const parameter of ['q', 'category', 'maturity', 'kind', 'sort', 'group', ...extraFacets]) {
    nextUrl.searchParams.delete(parameter);
  }

  // Accept legacy search links. Never put typed text into history or referrers.
  for (const facet of extraFacets) {
    for (const value of state.facets[facet] ?? []) nextUrl.searchParams.append(facet, value);
  }
  for (const category of catalogueCategories) {
    if (state.categories.includes(category)) nextUrl.searchParams.append('category', category);
  }
  for (const maturity of catalogueMaturities) {
    if (state.maturities.includes(maturity)) nextUrl.searchParams.append('maturity', maturity);
  }
  for (const kind of catalogueKinds) {
    if (state.kinds.includes(kind)) nextUrl.searchParams.append('kind', kind);
  }
  if (state.sort !== defaultCatalogueState.sort) nextUrl.searchParams.set('sort', state.sort);
  if (state.group !== defaultCatalogueState.group) nextUrl.searchParams.set('group', state.group);

  return nextUrl;
}

export function selectCatalogueItems<T extends CatalogueItem>(
  items: readonly T[],
  state: CatalogueState,
) {
  const active = extraFacets.filter((key) => state.facets[key]?.length);
  const eligible = items.filter(
    (item) =>
      (state.categories.length === 0 || state.categories.includes(item.category)) &&
      (state.maturities.length === 0 || state.maturities.includes(item.maturity)) &&
      (state.kinds.length === 0 || state.kinds.includes(item.kind)) &&
      active.every((key) => state.facets[key]?.some((value) => item.facets[key]?.includes(value))),
  );
  // Ranked search already breaks ties by editorial rank. Only an empty
  // query needs a separate sort when the default order is requested.
  const result = searchTemplates(eligible, state.query);
  if (state.sort === 'recommended' && normalizeCatalogueText(state.query)) return result;
  return { ...result, matches: sortCatalogueItems(result.matches, state.sort) };
}

export function sortCatalogueItems<T extends CatalogueItem>(
  items: readonly T[],
  sort: CatalogueSort,
): T[] {
  return [...items].sort((left, right) => {
    if (sort === 'name') return left.name.localeCompare(right.name, 'en');
    if (sort === 'recent') {
      const difference = (right.publishedOn ?? '').localeCompare(left.publishedOn ?? '');
      if (difference !== 0) return difference;
    }
    if (sort === 'popular') {
      const countDifference = (right.usageCount ?? -1) - (left.usageCount ?? -1);
      if (countDifference !== 0) return countDifference;
    }
    return left.recommendedRank - right.recommendedRank;
  });
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateTemplateUsageSnapshot(
  value: unknown,
  knownSlugs: ReadonlySet<string>,
  now = Date.now(),
): TemplateUsageCountsEventDetail | undefined {
  if (!isPlainRecord(value) || typeof value.generatedAt !== 'string') return undefined;

  const generatedAtTime = Date.parse(value.generatedAt);
  if (
    !Number.isFinite(generatedAtTime) ||
    generatedAtTime > now + FUTURE_CLOCK_TOLERANCE_MS ||
    now - generatedAtTime > TEMPLATE_USAGE_MAX_AGE_MS ||
    !isPlainRecord(value.counts)
  ) {
    return undefined;
  }

  const counts: Record<string, number> = {};
  for (const [slug, count] of Object.entries(value.counts)) {
    if (!knownSlugs.has(slug)) continue;
    if (
      typeof count !== 'number' ||
      !Number.isSafeInteger(count) ||
      count < TEMPLATE_USAGE_MINIMUM
    ) {
      return undefined;
    }
    counts[slug] = count;
  }

  if (Object.keys(counts).length === 0) return undefined;
  return { generatedAt: value.generatedAt, counts };
}
