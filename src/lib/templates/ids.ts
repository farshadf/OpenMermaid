// Shared ID allowlist. Catalogue contract tests compare it to the published templates.
export const TEMPLATE_IDS = Object.freeze([
  'flowchart-starter',
  'sequence-starter',
  'class-starter',
  'state-starter',
  'er-starter',
  'journey-starter',
  'gantt-starter',
  'pie-starter',
  'quadrant-starter',
  'requirement-starter',
  'gitgraph-starter',
  'info-starter',
  'event-modeling-starter',
  'swimlane-starter',
  'treeview-starter',
  'ishikawa-starter',
  'venn-starter',
  'wardley-starter',
  'cynefin-starter',
  'railroad-starter',
  'railroad-ebnf-starter',
  'railroad-abnf-starter',
  'railroad-peg-starter',
  'incident-triage-recipe',
  'api-retry-recipe',
  'release-gate-recipe',
  'sankey-starter',
  'xychart-starter',
  'block-starter',
  'packet-starter',
  'kanban-starter',
  'architecture-starter',
  'mindmap-starter',
  'timeline-starter',
  'c4-starter',
  'radar-starter',
  'treemap-starter',
  'release-gantt-recipe',
  'oauth-code-recipe',
  'order-schema-recipe',
] as const);

const templateIds = new Set<string>(TEMPLATE_IDS);

export function isTemplateId(value: unknown): value is (typeof TEMPLATE_IDS)[number] {
  return typeof value === 'string' && templateIds.has(value);
}
