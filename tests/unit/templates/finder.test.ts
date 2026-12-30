import { describe, expect, it, vi } from 'vitest';
import { within } from '@testing-library/dom';
import { diagramTemplates } from '../../../src/data/templates';
import {
  nextPrompt,
  recommend,
  type FinderItem,
  type Answer,
} from '../../../src/lib/templates/finder';
import { mountFinder } from '../../../src/scripts/diagram-finder';
import { recipeSlugs } from '../../fixtures/catalogue';

const release: FinderItem = {
  slug: 'release-gantt-recipe',
  familyId: 'gantt',
  name: 'Release dates',
  difficulty: 'beginner',
  question: 'When can we ship?',
  tradeoff: 'No holiday support.',
  maturity: 'stable',
  objectiveIds: ['timeline'],
  scenarioIds: ['release'],
  focusIds: ['schedule'],
  recommendedRank: 38,
  image: '/examples/templates/release-gantt-recipe.svg',
  guided: true,
};
const data = [
  release,
  {
    ...release,
    slug: 'timeline-starter',
    name: 'Milestones',
    scenarioIds: ['project', 'release'],
    focusIds: ['milestones'],
    recommendedRank: 6,
    guided: false,
  },
  {
    ...release,
    slug: 'gantt-starter',
    name: 'Gantt',
    scenarioIds: ['project'],
    recommendedRank: 2,
    guided: false,
  },
  ...['messages', 'states', 'branches', 'components'].map((id, index) => ({
    ...release,
    slug: id + '-starter',
    name: id,
    scenarioIds: ['sign-in'],
    objectiveIds: index ? ['process'] : ['interactions'],
    focusIds: [id],
    recommendedRank: 8 + index,
    guided: false,
  })),
  {
    ...release,
    slug: 'api-retry-recipe',
    name: 'Retry',
    scenarioIds: ['api'],
    objectiveIds: ['interactions'],
    focusIds: ['messages'],
    recommendedRank: 4,
    guided: false,
  },
].map((item) => ({ ...item, image: '/examples/templates/' + item.slug + '.svg' }));
const releaseGoals: Answer[] = [
  { dimension: 'objective', id: 'timeline' },
  { dimension: 'scenario', id: 'release' },
  { dimension: 'focus', id: 'schedule' },
];

describe('Diagram Finder recommendations', () => {
  it('reaches a useful result on every real path and finds the release pilot', () => {
    const inventory = diagramTemplates.map((t) => ({
      ...t,
      guided: Boolean(t.customizerId),
      image: '/examples/templates/' + t.slug + '.svg',
    }));
    const reachable = new Set<string>();
    function visit(answers: Answer[]) {
      expect(new Set(answers.map((a) => a.dimension)).size).toBe(answers.length);
      const prompt = nextPrompt(inventory, answers);
      if (!prompt) {
        const { results } = recommend(inventory, answers);
        expect(results.length).toBeGreaterThan(0);
        if (answers.every((answer) => answer.id !== null)) {
          for (const { item } of results) reachable.add(item.slug);
        }
        return;
      }
      for (const id of [...prompt.choices.map((c) => c.id), null]) {
        visit([...answers, { dimension: prompt.dimension, id }]);
      }
    }
    visit([]);
    expect(recipeSlugs.filter((slug) => !reachable.has(slug))).toEqual([]);
    const questions = nextPrompt(inventory, [])?.choices ?? [];
    expect(new Set(questions.map((c) => c.example.slug)).size).toBe(9);
    const suggested = recommend(inventory, releaseGoals);
    expect(suggested.best).toBe(true);
    expect(suggested.results[0]?.item.slug).toBe('release-gantt-recipe');
    expect(suggested.results[0]?.item.guided).toBe(true);
    const scenario: Answer[] = [
      { dimension: 'objective', id: 'interactions' },
      { dimension: 'scenario', id: 'sign-in' },
    ];
    const prompt = nextPrompt(inventory, scenario);
    expect(prompt?.dimension).toBe('focus');
    for (const [id, slug] of Object.entries({
      messages: 'sign-in-sequence',
      branches: 'sign-in-decisions',
      components: 'sign-in-architecture',
      states: 'session-lifecycle',
    })) {
      expect(prompt?.choices.find((c) => c.id === id)?.example.slug).toBe(slug);
      const selection = recommend(inventory, [...scenario, { dimension: 'focus', id }]);
      expect(selection.best).toBe(true);
      expect(selection.results[0]?.item.slug).toBe(slug);
      expect(selection.results.every((row) => row.item.scenarioIds.includes('sign-in'))).toBe(true);
    }
  });
  it('terminates every path, including skips, without asking a redundant dimension', () => {
    function visit(answers: Answer[]) {
      expect(new Set(answers.map((a) => a.dimension)).size).toBe(answers.length);
      expect(answers.length).toBeLessThanOrEqual(4);
      const { results } = recommend(data, answers);
      const ids = new Set(results.map((row) => row.item.slug));
      expect(ids.size).toBe(results.length);
      expect(ids.size).toBeGreaterThan(0);
      expect(ids.size).toBeLessThanOrEqual(3);
      const prompt = nextPrompt(data, answers);
      if (!prompt) return;
      const { dimension, choices } = prompt;
      expect(choices.length).toBeGreaterThanOrEqual(2);
      for (const id of [...choices.map((choice) => choice.id), null])
        visit([...answers, { dimension, id }]);
    }
    visit([]);
  });
  it('selects the release plan on dates, and milestones when the reader wants events', () => {
    const answer = recommend(data, releaseGoals);
    expect(answer.best).toBe(true);
    expect(answer.results[0]?.item.slug).toBe(release.slug);
    expect(answer.results[0]?.reason).toContain('Task dates and dependencies');
    expect(
      recommend(data, [...releaseGoals.slice(0, 2), { dimension: 'focus', id: 'milestones' }])
        .results[0]?.item.slug,
    ).toBe('timeline-starter');
  });
  it('compares four distinct sign-in tasks within a scenario', () => {
    const answers: Answer[] = [
      { dimension: 'objective', id: 'interactions' },
      { dimension: 'scenario', id: 'sign-in' },
    ];
    const prompt = nextPrompt(data, answers);
    expect(prompt?.dimension).toBe('focus');
    expect(prompt?.choices.map((choice) => choice.id).sort()).toEqual([
      'branches',
      'components',
      'messages',
      'states',
    ]);
    for (const id of ['branches', 'components', 'messages', 'states']) {
      const { results } = recommend(data, [...answers, { dimension: 'focus', id }]);
      expect(results[0]?.item.slug).toBe(id + '-starter');
      expect(results.every((row) => row.item.scenarioIds.includes('sign-in'))).toBe(true);
    }
  });
  it('marks ties and broad answers as uncertain, preserving editorial order', () => {
    const same = { ...release, slug: 'a', difficulty: 'advanced' };
    const input = [same, release];
    expect(recommend(input, releaseGoals).best).toBe(false);
    expect(recommend([...input].reverse(), releaseGoals).results[0]?.item).toBe(same);
    expect(nextPrompt(input, releaseGoals)?.dimension).toBe('difficulty');
    expect(
      recommend(input, [...releaseGoals, { dimension: 'difficulty', id: 'beginner' }]).results[0]
        ?.item,
    ).toBe(release);
    expect(nextPrompt([release], releaseGoals)).toBeUndefined();
    expect(recommend([release], releaseGoals.slice(0, 1)).best).toBe(false);
    expect(nextPrompt([], [])).toBeUndefined();
  });
});

it('keeps selection local until explicit handoff and restores a question on Back', () => {
  const root = document.createElement('div');
  document.body.append(root);
  const open = vi.fn(),
    close = vi.fn();
  const dispose = mountFinder(root, data, { open, close });
  const ui = within(root);
  const click = (name: string) => ui.getByText(name, { selector: 'button' }).click();
  try {
    expect(ui.getByRole('heading')).toHaveFocus();
    click("I'm not sure");
    expect(ui.getByRole('heading', { name: 'Good starting points' })).toHaveFocus();
    ui.getAllByRole('button', { name: 'Compare with first' })[0]?.click();
    expect(ui.getAllByRole('article')).toHaveLength(2);
    click('Show all suggestions');
    click('Back');
    click('Skip');
    click('Start over');
    click('A project timeline');
    click('A release');
    click('Task dates and dependencies');
    expect(ui.getByRole('heading', { name: 'Best match' })).toHaveFocus();
    const card = ui.getAllByRole('article')[0];
    expect(card?.querySelector('img')).toHaveAttribute('src', release.image);
    if (!card) throw new Error('Missing first result');
    // jsdom does not implement scrolling. Browser tests verify the actual viewport.
    const scroll = vi.fn();
    card.scrollIntoView = scroll;
    within(card).getByRole('button', { name: 'Enlarge preview' }).click();
    expect(scroll).toHaveBeenCalledOnce();
    expect(within(card).getByRole('button', { name: 'Reduce preview' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(open).not.toHaveBeenCalled();
    click('Customize visually');
    expect(open).toHaveBeenCalledWith(release.slug, true);
    within(card).getByRole('button', { name: 'Open in editor' }).click();
    expect(open).toHaveBeenCalledWith(release.slug, false);
    click('Back');
    click('Key events in order');
    expect(ui.getAllByRole('article')[0]).toHaveTextContent('Milestones');
    click('Browse all');
    expect(close).toHaveBeenCalledOnce();
    dispose();
    expect(root).toBeEmptyDOMElement();
  } finally {
    root.remove();
  }
});
