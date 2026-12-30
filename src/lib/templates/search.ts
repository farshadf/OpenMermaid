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
  if (/^[a-z0-9]+(?: [a-z0-9]+)*$/u.test(value)) return value;
  // The English catalogue is mostly ASCII. Keep Unicode folding for accents,
  // compatibility characters and non-Latin queries.
  if (/^[\x20-\x7e]*$/u.test(value))
    return (
      value
        .toLowerCase()
        .match(/[a-z0-9]+/gu)
        ?.join(' ') ?? ''
    );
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
  const terms = [name, directive, ...aliases].join(' ');
  const taskWords = terms.split(' ');
  const words = taskWords.concat(normalizeCatalogueText(item.searchText).split(' '));
  return { name, directive, aliases, words, taskWords };
}

function indexItem(item: SearchItem) {
  let fields = index.get(item);
  if (!fields) {
    fields = tokenize(item);
    index.set(item, fields);
  }
  return fields;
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

function rank<T extends SearchItem>(items: readonly T[], phrase: string) {
  const tokens = phrase.split(' ');
  // "ER" names a diagram family, not every entry that mentions an error.
  const exactShortAlias =
    phrase.length <= 2 && items.some((item) => indexItem(item).aliases.includes(phrase));
  return items
    .map((item) => ({ item, score: score(indexItem(item), phrase, tokens) }))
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

// Strip only introductory wording, never a diagram family, subject or qualifier.
// For example, "a diagram for ..." is generic, but "a flowchart for ..." is not.
function taskPhrase(query: string) {
  return query
    .replace(/^(?:how (?:do|can) i|i (?:want|need)(?: to)?) /u, '')
    .replace(/^(?:show me(?: how)?|show|draw|create|make|map) /u, '')
    .replace(/^(?:a|an|the) /u, '')
    .replace(/^diagram (?:for|of)(?: |$)/u, '')
    .replace(/^flowchart (?:for|of) /u, 'flowchart ');
}

// Both retry forms accept 1–5 total attempts. A count describes a capability,
// not a request to change the default diagram. Keep the subject and qualifiers.
const attemptPattern =
  /\b(?:with )?([1-5]|one|two|three|four|five) ((?:failed )?(?:(?:login|api|sign in) )?)(?:attempts?|tries|try)\b/u;
const attemptWords = ['one', 'two', 'three', 'four', 'five'];

export function attemptHint(count: number): string {
  return 'Choose “Customize visually” and set “Maximum attempts” to ' + String(count) + '.';
}

/** Pass only eligible items. A spelling suggestion must never undo a user's filters. */
export function searchTemplates<T extends SearchItem>(
  items: readonly T[],
  query: string,
): { matches: T[]; correction?: string; alternative?: T; attempts?: number } {
  const original = normalizeCatalogueText(query.trim().slice(0, TEMPLATE_QUERY_MAX_LENGTH));
  if (!original) return { matches: [...items] };
  const direct = rank(items, original);
  if (direct.length) return { matches: direct };

  const phrase = taskPhrase(original);
  if (!phrase) return { matches: [] };
  const matches = phrase === original ? direct : rank(items, phrase);
  if (matches.length) return { matches };

  const quantity = attemptPattern.exec(phrase)?.[1];
  if (quantity) {
    const subject = phrase.replace(attemptPattern, '$2attempts').trim();
    const retries = items.filter(
      (item) => item.slug === 'sign-in-decisions' || item.slug === 'api-retry-recipe',
    );
    const ranked = rank(retries, subject);
    if (ranked.length)
      return { matches: ranked, attempts: Number(quantity) || attemptWords.indexOf(quantity) + 1 };
  }

  const tokens = phrase.split(' ');
  let suggestion: { phrase: string; score: number; item: T } | undefined;
  let alternative: T | undefined;
  let overlap = 0;
  for (const item of items) {
    const row = indexItem(item);
    const { words } = row;
    if (item.slug.endsWith('-starter')) {
      // Incidental words in the question or summary are insufficient evidence
      // for a fallback (e.g. "chronological order" for "place an order").
      const count = tokens.filter(
        (token) => token.length >= 4 && row.taskWords.includes(token),
      ).length;
      if (count > overlap || (count === overlap && alternative && compare(item, alternative) < 0)) {
        alternative = item;
        overlap = count;
      }
    }
    const missing = tokens.filter((token) => !words.some((word) => word.startsWith(token)));
    const [token] = missing;
    if (missing.length !== 1 || !token || token.length < 5) continue;
    // A quantity is not a typo (e.g. "three" must not become "tree").
    if (
      /^(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+)$/u.test(token)
    )
      continue;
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
  if (suggestion) return { matches: rank(items, suggestion.phrase), correction: suggestion.phrase };
  return alternative ? { matches, alternative } : { matches };
}
