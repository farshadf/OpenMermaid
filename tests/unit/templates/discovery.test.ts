import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, it, afterEach, vi } from 'vitest';
import { editorExamples, pickerItems } from '../../../src/lib/site/editor-examples';
import { diagramTemplates } from '../../../src/data/templates';
import type { customizerVersions } from '../../../src/data/template-taxonomy';
import reference from '../../fixtures/v2-examples.json';
import { normalizeCatalogueText, searchTemplates } from '../../../src/lib/templates/search';
import {
  readLists,
  rememberTemplate,
  toggleFavorite,
  clearList,
} from '../../../src/features/editor/template-preferences';

it('addresses immutable previews by image bytes even when only the rendering changes', async () => {
  for (const { kind, slug, source, digest } of editorExamples) {
    const svg = await readFile(`public/examples/${kind}s/${slug}.svg`);
    expect(digest).toBe(createHash('sha256').update(svg).digest('hex'));
    const sourceHash = createHash('sha256').update(source).digest('hex');
    expect(svg.toString()).toContain('source-sha256:' + sourceHash);
  }
});

it('projects only the discovery fields and binds each picker thumbnail to the example', () => {
  const templates = editorExamples.filter((x) => x.kind === 'template');
  expect(pickerItems).toHaveLength(templates.length);
  for (const item of pickerItems) {
    const example = templates.find((x) => x.slug === item.slug);
    expect(example).toBeDefined();
    expect(item.image).toEqual('/editor-examples/' + String(example?.digest) + '.svg');
    expect(item).not.toHaveProperty('source');
    expect(item).not.toHaveProperty('useWhen');
  }
});

it('keeps every search word in first-seen order without reshipping title or alias words', () => {
  for (const template of diagramTemplates) {
    const item = pickerItems.find(({ slug }) => slug === template.slug);
    if (!item) throw Error('Missing search item: ' + template.slug);
    const phrases = [item.name, item.directive, ...item.aliases];
    const keywords = [
      template.diagramType,
      template.summary,
      template.question,
      ...template.keywords,
      template.maturity,
      template.kind,
    ];
    const original = normalizeCatalogueText([...phrases, ...keywords].join(' ')).split(' ');
    const indexed = new Set(normalizeCatalogueText(phrases.join(' ')).split(' '));
    const extra = item.searchText ? item.searchText.split(' ') : [];
    expect([...indexed, ...extra], template.slug).toEqual([...new Set(original)]);
  }
});

// These queries are independent of catalogue copy. Every new guided task
// needs two distinct ways to find it without knowing a Mermaid directive.
const guidedQueries = {
  'release-gantt-recipe': ['release schedule', 'when can we launch', 'relese schedule'],
  'release-gate-recipe': ['release approval', 'deployment gates', 'release readiness'],
  'incident-triage-recipe': ['incident response', 'alert escalation', 'who owns an incident'],
  'api-retry-recipe': ['API retry', 'temporary failure', 'API retry policy'],
  'order-schema-recipe': ['order items', 'line items', 'customer order database'],
  'oauth-code-recipe': ['PKCE flow', 'authorization denied', 'who sends the code'],
  'sign-in-sequence': ['login sequence', 'sign-in sequence', 'a user signs in', 'sign-in messages'],
  'sign-in-decisions': ['failed login', 'forgot password', 'login failure', 'sign-in errors'],
  'sign-in-architecture': ['login components', 'identity service map'],
  'session-lifecycle': ['session expiry', 'idle timeout', 'session lifetime'],
  'purchase-approval': [
    'approval workflow',
    'purchase approval',
    'a purchase request',
    'who approves a purchase',
  ],
  'employee-onboarding': ['employee onboarding', 'new hire'],
  'support-routing': ['support routing', 'ticket routing'],
  'refund-decision': ['refund decision', 'refund eligibility', 'a return or refund'],
  'customer-journey': ['customer journey', 'checkout experience'],
  'deployment-pipeline': ['deployment pipeline', 'staging to production'],
  'rollback-decision': ['rollback decision', 'verify recovery', 'rollback plan', 'rollback'],
  'data-import': ['data import', 'rejected rows'],
  'team-structure': ['team structure', 'org chart', 'who reports to whom'],
  'project-milestones': ['project milestones', 'milestone dates'],
} satisfies Record<keyof typeof customizerVersions, [string, string, ...string[]]>;

it.each(Object.entries(guidedQueries))('ranks %s first for its task searches', (slug, queries) => {
  expect(new Set(queries.map(normalizeCatalogueText)).size).toBe(queries.length);
  for (const query of queries) {
    expect(searchTemplates(pickerItems, query).matches[0]?.slug, query).toBe(slug);
  }
});

it.each(reference.filter((row) => row.kind === 'starter'))(
  'ranks the original $slug first for $directive',
  ({ directive, slug }) => {
    expect(searchTemplates(pickerItems, directive).matches[0]?.slug).toBe(slug);
  },
);

it.each([
  ['C4Container', 'c4-starter'],
  ['classDiagram-v2', 'class-starter'],
  ['graph', 'flowchart-starter'],
])('resolves the legacy or alternate directive %s', (query, slug) => {
  expect(searchTemplates(pickerItems, query).matches[0]?.slug).toBe(slug);
});

it.each([
  ['project timeline', 'release-gantt-recipe'],
  ['sign in', 'sign-in-sequence'],
  ['sign in', 'sign-in-decisions'],
])('includes %s alternatives in the first three results: %s', (query, slug) => {
  expect(
    searchTemplates(pickerItems, query)
      .matches.slice(0, 3)
      .map((x) => x.slug),
  ).toContain(slug);
});
it('distinguishes an unsupported search from a starter suggestion', () => {
  expect(searchTemplates(pickerItems, 'archaeological workflow').alternative?.slug).toBe(
    'flowchart-starter',
  );
  expect(searchTemplates(pickerItems, 'chess tournament')).toEqual({ matches: [] });
  // "order" in chronological order and "place" in a description are not shopping tasks.
  expect(searchTemplates(pickerItems, 'place an order')).toEqual({ matches: [] });
});

it.each([
  ['purchase order approval', 'purchase-approval'],
  ['approval chain', 'purchase-approval'],
  ['release deadline', 'release-gantt-recipe'],
  ['release timeline', 'release-gantt-recipe'],
  ['parallel tasks', 'release-gantt-recipe'],
  ['invalid password', 'sign-in-decisions'],
  ['login rejection', 'sign-in-decisions'],
  ['three login attempts', 'sign-in-decisions'],
  ['3 failed login attempts', 'sign-in-decisions'],
  ['sign in with two tries', 'sign-in-decisions'],
  ['5 API attempts', 'api-retry-recipe'],
  ['one API attempt', 'api-retry-recipe'],
])('recognizes %s without a spurious correction', (query, slug) => {
  const result = searchTemplates(pickerItems, query);
  expect(result.correction).toBeUndefined();
  expect(result.matches[0]?.slug).toBe(slug);
});

it.each([
  ['one', 1],
  ['two', 2],
  ['three', 3],
  ['four', 4],
  ['five', 5],
] as const)('keeps %s as an editable attempt count', (word, count) => {
  for (const limit of [word, String(count)]) {
    const result = searchTemplates(pickerItems, limit + ' login attempts');
    expect(result.attempts).toBe(count);
    expect(result.matches.map((item) => item.slug)).toEqual(['sign-in-decisions']);
  }
});

it('does not discard unsupported limits, filters or subjects to make a match', () => {
  expect(searchTemplates(pickerItems, 'API retry').attempts).toBeUndefined();
  for (const query of [
    '6 login attempts',
    '0 API attempts',
    'three chess attempts',
    'login 3',
    'three login',
  ]) {
    const result = searchTemplates(pickerItems, query);
    expect(result.matches, query).toEqual([]);
    expect(result.correction, query).toBeUndefined();
  }
  const starters = pickerItems.filter((item) => item.slug.endsWith('-starter'));
  expect(searchTemplates(starters, 'three login attempts').matches).toEqual([]);
});

it.each([
  ['How do I plan a release?', 'release-gantt-recipe'],
  ['Show me how a user signs in', 'sign-in-sequence'],
  ['I need a diagram for employee onboarding', 'employee-onboarding'],
  ['Create an org chart', 'team-structure'],
  ['How can I show a login failure?', 'sign-in-decisions'],
  ['Make a flowchart for purchase approval', 'purchase-approval'],
  ['I want to map an API retry', 'api-retry-recipe'],
  ['API request retries', 'api-retry-recipe'],
  ['Approval process', 'purchase-approval'],
  ['Software release plan', 'release-gantt-recipe'],
  ['Draw an ER diagram', 'er-starter'],
])('understands a task described as a request: %s', (query, slug) => {
  expect(searchTemplates(pickerItems, query).matches[0]?.slug).toBe(slug);
});

it('keeps task constraints, spelling guidance and filters when matching a request', () => {
  const result = searchTemplates(pickerItems, 'Show me a relese schedule');
  expect(result.matches[0]?.slug).toBe('release-gantt-recipe');
  expect(result.correction).toBe('release schedule');
  const starters = pickerItems.filter((item) => item.slug.endsWith('-starter'));
  expect(searchTemplates(starters, 'Create an org chart').matches).toEqual([]);
  for (const query of [
    'I need a diagram for chess tournaments',
    'Show me a flowchart for employee onboarding',
    'Make a diagram for archaeological workflow',
    'Create a diagram for',
  ]) {
    expect(searchTemplates(pickerItems, query).matches, query).toEqual([]);
  }
});

afterEach(() => {
  vi.restoreAllMocks();
  clearList('favorites');
  clearList('recent');
});
it('keeps only a dozen distinct recently opened items', () => {
  for (const item of pickerItems) rememberTemplate(item.slug);
  rememberTemplate('release-gantt-recipe');
  const { recent } = readLists();
  expect(recent[0]).toBe('release-gantt-recipe');
  expect(new Set(recent).size).toBe(12);
  expect(recent).toHaveLength(12);
});
it('survives invalid preferences and blocked storage', () => {
  localStorage.setItem('open-mermaid:favorites:v1', '[broken');
  expect(readLists().favorites).toEqual([]);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError');
  });
  toggleFavorite('gantt-starter');
  expect(readLists().favorites).toEqual(['gantt-starter']);
  toggleFavorite('gantt-starter');
  expect(readLists().favorites).toEqual([]);
});

it('filters stale and arbitrary ids before applying a preference limit or writing back', () => {
  const key = 'open-mermaid:recent:v1';
  const invalid = Array.from({ length: 13 }, (_, i) => 'retired-' + String(i));
  localStorage.setItem(
    key,
    JSON.stringify([...invalid, {}, null, 'gantt-starter', 'gantt-starter']),
  );
  expect(readLists().recent).toEqual(['gantt-starter']);
  toggleFavorite('unknown-recipe');
  rememberTemplate('not-a-template');
  expect(readLists().favorites).toEqual([]);
  rememberTemplate('release-gantt-recipe');
  expect(localStorage.getItem(key)).toEqual(
    JSON.stringify(['release-gantt-recipe', 'gantt-starter']),
  );
});
