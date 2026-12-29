import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, it, afterEach, vi } from 'vitest';
import { editorExamples, pickerItems } from '../../../src/lib/site/editor-examples';
import { searchTemplates } from '../../../src/lib/templates/search';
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

it.each([
  ['deployment pipeline', 'deployment-pipeline'],
  ['staging to production', 'deployment-pipeline'],
  ['rollback decision', 'rollback-decision'],
  ['verify recovery', 'rollback-decision'],
  ['data import', 'data-import'],
  ['rejected rows', 'data-import'],
  ['team structure', 'team-structure'],
  ['org chart', 'team-structure'],
  ['project milestones', 'project-milestones'],
  ['milestone dates', 'project-milestones'],
])('ranks the specific delivery task first for %s', (query, slug) => {
  expect(searchTemplates(pickerItems, query).matches[0]?.slug).toBe(slug);
});

it.each([
  ['project timeline', 'release-gantt-recipe'],
  ['approval workflow', 'purchase-approval'],
  ['purchase approval', 'purchase-approval'],
  ['employee onboarding', 'employee-onboarding'],
  ['new hire', 'employee-onboarding'],
  ['support routing', 'support-routing'],
  ['ticket routing', 'support-routing'],
  ['refund decision', 'refund-decision'],
  ['refund eligibility', 'refund-decision'],
  ['customer journey', 'customer-journey'],
  ['checkout experience', 'customer-journey'],
  ['relese schedule', 'release-gantt-recipe'],
  ['API retry', 'api-retry-recipe'],
  ['order items', 'order-schema-recipe'],
  ['C4Container', 'c4-starter'],
  ['classDiagram-v2', 'class-starter'],
  ['graph', 'flowchart-starter'],
  ['sign in', 'sign-in-sequence'],
  ['login sequence', 'sign-in-sequence'],
  ['failed login', 'sign-in-decisions'],
  ['forgot password', 'sign-in-decisions'],
  ['login components', 'sign-in-architecture'],
  ['identity service map', 'sign-in-architecture'],
  ['session expiry', 'session-lifecycle'],
  ['idle timeout', 'session-lifecycle'],
  ['PKCE flow', 'oauth-code-recipe'],
  ['authorization denied', 'oauth-code-recipe'],
  ['release approval', 'release-gate-recipe'],
  ['deployment gates', 'release-gate-recipe'],
  ['incident response', 'incident-triage-recipe'],
  ['alert escalation', 'incident-triage-recipe'],
  ['temporary failure', 'api-retry-recipe'],
  ['line items', 'order-schema-recipe'],
])('finds %s in the first three results', (query, slug) => {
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
