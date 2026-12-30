import { illustrations, prompts, signInLabels } from '../../data/finder-prompts';

export interface FinderItem {
  slug: string;
  familyId: string;
  name: string;
  question: string;
  tradeoff: string;
  difficulty: string;
  maturity: string;
  objectiveIds: readonly string[];
  scenarioIds: readonly string[];
  focusIds: readonly string[];
  recommendedRank: number;
  image: string;
  thumbnail?: string;
  guided: boolean;
}

type Dimension = keyof typeof prompts;

export interface Answer {
  dimension: Dimension;
  id: string | null;
}

interface Choice {
  id: string;
  label: string;
  example: FinderItem;
}

interface Prompt {
  dimension: Dimension;
  question: string;
  choices: Choice[];
}

function matches(item: FinderItem, { dimension, id }: Answer) {
  if (id === null) return false;
  switch (dimension) {
    case 'objective':
      return item.objectiveIds.includes(id);
    case 'scenario':
      return item.scenarioIds.includes(id);
    case 'focus':
      return item.focusIds.includes(id);
    case 'difficulty':
      return item.difficulty === id;
  }
}

function byRank(a: FinderItem, b: FinderItem) {
  return a.recommendedRank - b.recommendedRank || a.slug.localeCompare(b.slug, 'en');
}

function score(item: FinderItem, answers: readonly Answer[]) {
  const matched = answers.filter((answer) => matches(item, answer));
  return {
    item,
    matched,
    sameScenario: matched.some((answer) => answer.dimension === 'scenario'),
    points: matched.reduce((total, { dimension }) => total + prompts[dimension].weight, 0),
  };
}

function rank(items: readonly FinderItem[], answers: readonly Answer[]) {
  return items
    .map((item) => score(item, answers))
    .filter((row) => row.points > 0)
    .sort(
      (a, b) =>
        Number(b.sameScenario) - Number(a.sameScenario) ||
        b.points - a.points ||
        byRank(a.item, b.item),
    );
}

function startingPoints(items: readonly FinderItem[]) {
  const ordered = [...items].sort(byRank);
  const starters = ordered.filter((item) => item.slug.endsWith('-starter'));
  const seen = new Set<string>();
  const diverse = starters.filter((item) => {
    if (item.objectiveIds.every((id) => seen.has(id))) return false;
    item.objectiveIds.forEach((id) => seen.add(id));
    return true;
  });
  return [...new Set([...diverse, ...starters, ...ordered])]
    .slice(0, 3)
    .map((item) => score(item, []));
}

export function answerLabel({ dimension, id }: Answer, answers: readonly Answer[]) {
  if (id === null) return undefined;
  if (
    dimension === 'focus' &&
    answers.some((a) => a.dimension === 'scenario' && a.id === 'sign-in')
  ) {
    const specific = signInLabels.get(id);
    if (specific) return specific;
  }
  const options: Readonly<Record<string, string>> = prompts[dimension].options;
  return options[id];
}

export function recommend(items: readonly FinderItem[], answers: readonly Answer[]) {
  const ranked = rank(items, answers);
  const rows = ranked.length ? ranked.slice(0, 3) : startingPoints(items);
  const [first, second] = rows;
  const best =
    first !== undefined &&
    first.matched.some(({ dimension }) => dimension === 'scenario' || dimension === 'focus') &&
    (first.points !== second?.points || first.sameScenario !== second.sameScenario);
  return {
    best,
    results: rows.map(({ item, matched }) => ({
      item,
      reason: matched.map((answer) => answerLabel(answer, answers)).join(' · '),
    })),
  };
}

function applicable(items: readonly FinderItem[], answers: readonly Answer[]) {
  const scenario = answers.find((answer) => answer.dimension === 'scenario' && answer.id !== null);
  // Keep every sign-in perspective, including diagrams with different objectives.
  if (scenario) return items.filter((item) => matches(item, scenario));
  return items.filter((item) =>
    answers.every((answer) => answer.id === null || matches(item, answer)),
  );
}

function choices(dimension: Dimension, pool: readonly FinderItem[], answers: readonly Answer[]) {
  const options: Choice[] = [];
  for (const id of Object.keys(prompts[dimension].options)) {
    const candidates = pool.filter((item) => matches(item, { dimension, id }));
    const example = candidates.find((item) => item.slug === illustrations.get(id)) ?? candidates[0];
    if (example) {
      const label = answerLabel({ dimension, id }, answers);
      if (label) options.push({ id, label, example });
    }
  }
  return options;
}

function signature(rows: ReturnType<typeof rank>) {
  const [leader, ...rest] = rows.slice(0, 3);
  return [leader?.item.slug, ...rest.map((row) => row.item.slug).sort()].join('|');
}

// Every transition adds one answer, including skips. No prompt can be revisited
// unless Back first discards the answer and everything after it.
export function nextPrompt(
  items: readonly FinderItem[],
  answers: readonly Answer[],
): Prompt | undefined {
  if (!items.length || answers.length >= 4) return undefined;
  const pool = [...applicable(items, answers)].sort(byRank);
  if (!answers.length) {
    const options = choices('objective', pool, answers);
    if (options.length)
      return { dimension: 'objective', question: prompts.objective.question, choices: options };
    return undefined;
  }
  const current = rank(items, answers);
  const tied = current.filter(
    (row) => row.points === current[0]?.points && row.sameScenario === current[0].sameScenario,
  );
  let selected: Prompt | undefined;
  let maxLeaders = 0;
  const dimensions: Dimension[] = answers.length === 3 ? ['difficulty'] : ['scenario', 'focus'];
  for (const dimension of dimensions) {
    if (answers.some((answer) => answer.dimension === dimension)) continue;
    const candidates = dimension === 'difficulty' ? tied.map((row) => row.item) : pool;
    const options = choices(dimension, candidates, answers);
    if (options.length < 2) continue;
    const leaders = new Set<string>();
    const outcomes = new Set<string>();
    for (const { id } of options) {
      const rows = rank(items, [...answers, { dimension, id }]);
      const first = rows[0];
      if (first) leaders.add(first.item.slug);
      outcomes.add(signature(rows));
    }
    if (outcomes.size > 1 && leaders.size > maxLeaders) {
      selected = { dimension, question: prompts[dimension].question, choices: options };
      maxLeaders = leaders.size;
    }
  }
  return selected;
}
