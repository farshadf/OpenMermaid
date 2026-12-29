export const TEMPLATE_QUERY_MAX_LENGTH = 120;

export interface SearchItem {
  readonly slug: string;
  readonly name: string;
  readonly directive: string;
  readonly aliases: readonly string[];
  readonly searchText: string;
  readonly recommendedRank: number;
}

export function normalizeCatalogueText(value: string): string {
  return (
    value
      .normalize('NFKD')
      .replace(/\p{Mark}+/gu, '')
      .toLowerCase()
      .match(/[\p{Letter}\p{Number}]+/gu)
      ?.join(' ') ?? ''
  );
}

// The search fields are readonly. Reuse their normalized tokens across keystrokes
// without retaining a discarded picker or depending on mutable usage counts.
const index = new WeakMap<SearchItem, ReturnType<typeof tokenize>>();

function tokenize(item: SearchItem) {
  const name = normalizeCatalogueText(item.name);
  const directive = normalizeCatalogueText(item.directive);
  const aliases = item.aliases.map(normalizeCatalogueText);
  const words = [name, directive, ...aliases, normalizeCatalogueText(item.searchText)]
    .join(' ')
    .split(' ');
  return { name, directive, aliases, words };
}

function indexItem<T extends SearchItem>(item: T) {
  let fields = index.get(item);
  if (!fields) {
    fields = tokenize(item);
    index.set(item, fields);
  }
  return { item, ...fields };
}

function score(
  { name, directive, aliases, words }: ReturnType<typeof indexItem>,
  phrase: string,
  tokens: string[],
) {
  if (name === phrase || directive === phrase) return 4;
  if (aliases.includes(phrase)) return 3;
  if (tokens.every((token) => words.includes(token))) return 2;
  return tokens.every((token) => words.some((word) => word.startsWith(token))) ? 1 : 0;
}

function rank<T extends SearchItem>(rows: ReturnType<typeof indexItem<T>>[], phrase: string) {
  const tokens = phrase.split(' ');
  // "ER" names a diagram family, not every entry that mentions an error.
  const exactShortAlias = phrase.length <= 2 && rows.some((row) => row.aliases.includes(phrase));
  return rows
    .map((row) => ({ item: row.item, score: score(row, phrase, tokens) }))
    .filter((result) => result.score >= (exactShortAlias ? 2 : 1))
    .sort((a, b) => b.score - a.score || compare(a.item, b.item))
    .map((result) => result.item);
}

function compare(a: SearchItem, b: SearchItem) {
  return a.recommendedRank - b.recommendedRank || a.slug.localeCompare(b.slug, 'en');
}

// Skip the common prefix. One edit must account for the entire remaining difference.
function oneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false;
  let i = 0;
  while (a[i] === b[i]) i++;
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i);
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && b[i] === a[i + 1] && a.slice(i + 2) === b.slice(i + 2))
  );
}

/** Pass only eligible items. A spelling suggestion must never undo a user's filters. */
export function searchTemplates<T extends SearchItem>(
  items: readonly T[],
  query: string,
): { matches: T[]; correction?: string; alternative?: T } {
  const phrase = normalizeCatalogueText(query.trim().slice(0, TEMPLATE_QUERY_MAX_LENGTH));
  if (!phrase) return { matches: [...items] };
  const rows = items.map(indexItem);
  const matches = rank(rows, phrase);
  if (matches.length) return { matches };

  const tokens = phrase.split(' ');
  let suggestion: { phrase: string; score: number; item: T } | undefined;
  let alternative: T | undefined;
  let overlap = 0;
  for (const row of rows) {
    const { item, words } = row;
    if (item.slug.endsWith('-starter')) {
      const count = tokens.filter((token) => token.length >= 4 && words.includes(token)).length;
      if (count > overlap || (count === overlap && alternative && compare(item, alternative) < 0)) {
        alternative = item;
        overlap = count;
      }
    }
    const missing = tokens.filter((token) => !words.some((word) => word.startsWith(token)));
    const [token] = missing;
    if (missing.length !== 1 || !token || token.length < 5) continue;
    for (const word of words) {
      if (!oneEdit(token, word)) continue;
      const fixed = tokens.map((t) => (t === token ? word : t));
      const corrected = fixed.join(' ');
      const weight = score(row, corrected, fixed);
      if (
        !suggestion ||
        weight > suggestion.score ||
        (weight === suggestion.score && compare(item, suggestion.item) < 0)
      ) {
        suggestion = { phrase: corrected, score: weight, item };
      }
    }
  }
  if (suggestion) return { matches: rank(rows, suggestion.phrase), correction: suggestion.phrase };
  return alternative ? { matches, alternative } : { matches };
}
