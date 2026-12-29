export const objectiveLabels = {
  process: 'A process or workflow',
  interactions: 'How systems interact',
  timeline: 'A project timeline',
  hierarchy: 'A hierarchy',
  relationships: 'Data relationships',
  journey: 'A journey or experience',
  decisions: 'Decisions and outcomes',
  comparison: 'Numbers and comparisons',
  ideas: 'Ideas and concepts',
} as const;

export const scenarioLabels = {
  release: 'A release',
  'sign-in': 'A user signs in',
  incident: 'An incident',
  api: 'An API request',
  orders: 'Customer orders',
  purchase: 'A purchase request',
  onboarding: 'A new employee',
  support: 'A support ticket',
  refund: 'A return or refund',
  deployment: 'A deployment pipeline',
  recovery: 'A rollback',
  import: 'A data import',
  team: 'A team',
  project: 'A project plan',
  workspace: 'A document workspace',
  system: 'A software system',
  product: 'A product experience',
  data: 'A dataset',
  grammar: 'A language or format',
  strategy: 'A strategic decision',
} as const;

export const focusLabels = {
  schedule: 'Task dates and dependencies',
  milestones: 'Key events in order',
  states: 'What changes state',
  messages: 'Who sends which message',
  branches: 'What happens if a check fails',
  components: 'Which parts connect',
  ownership: 'Who is responsible',
  structure: 'How parts fit together',
  flow: 'Where things go',
  metrics: 'How values compare',
  causes: 'What might explain a problem',
  syntax: 'What a rule allows',
  experience: 'How each step feels',
} as const;

export const industryLabels = {
  software: 'Software development',
  operations: 'IT operations',
  business: 'Business operations',
  commerce: 'Commerce',
  education: 'Education',
  design: 'Product design',
  security: 'Security',
} as const;

export const collectionLabels = {
  release: 'Plan a release',
  systems: 'Explain a system',
  data: 'Model data',
  experience: 'Improve a user journey',
  strategy: 'Set priorities',
  incident: 'Investigate an incident',
  analysis: 'Compare results',
  syntax: 'Document syntax',
  authentication: 'Explain sign-in',
  business: 'Run a business process',
  delivery: 'Plan delivery',
} as const;

export const familyLabels = {
  flowchart: 'Flowchart',
  sequence: 'Sequence diagram',
  class: 'Class diagram',
  state: 'State diagram',
  er: 'Entity relationship diagram',
  journey: 'User journey',
  gantt: 'Gantt chart',
  pie: 'Pie chart',
  quadrant: 'Quadrant chart',
  requirement: 'Requirement diagram',
  gitgraph: 'Git graph',
  info: 'Mermaid info',
  'event-modeling': 'Event modeling',
  swimlane: 'Swimlane',
  treeview: 'TreeView',
  ishikawa: 'Ishikawa diagram',
  venn: 'Venn diagram',
  wardley: 'Wardley map',
  cynefin: 'Cynefin framework',
  railroad: 'Railroad DSL',
  'railroad-ebnf': 'Railroad EBNF',
  'railroad-abnf': 'Railroad ABNF',
  'railroad-peg': 'Railroad PEG',
  sankey: 'Sankey diagram',
  xychart: 'XY chart',
  block: 'Block diagram',
  packet: 'Packet diagram',
  kanban: 'Kanban board',
  architecture: 'Architecture diagram',
  mindmap: 'Mind map',
  timeline: 'Timeline',
  c4: 'C4 context',
  radar: 'Radar chart',
  treemap: 'Treemap',
} as const;

export const difficultyLabels = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
} as const;

export type ObjectiveId = keyof typeof objectiveLabels;
export type ScenarioId = keyof typeof scenarioLabels;
export type FocusId = keyof typeof focusLabels;
export type IndustryId = keyof typeof industryLabels;
export type CollectionId = keyof typeof collectionLabels;
export type FamilyId = keyof typeof familyLabels;
export type Difficulty = keyof typeof difficultyLabels;

export const customizerVersions = {
  'release-gantt-recipe': 1,
  'release-gate-recipe': 1,
  'incident-triage-recipe': 1,
  'api-retry-recipe': 1,
  'order-schema-recipe': 1,
  'oauth-code-recipe': 1,
  'sign-in-sequence': 1,
  'sign-in-decisions': 1,
  'sign-in-architecture': 1,
  'session-lifecycle': 1,
  'purchase-approval': 1,
  'employee-onboarding': 1,
  'support-routing': 1,
  'refund-decision': 1,
  'customer-journey': 1,
  'deployment-pipeline': 1,
  'rollback-decision': 1,
  'data-import': 1,
  'team-structure': 1,
  'project-milestones': 1,
} as const;

export interface TemplateMetadata {
  readonly question: string;
  readonly objectiveIds: readonly ObjectiveId[];
  readonly scenarioIds: readonly ScenarioId[];
  readonly focusIds: readonly FocusId[];
  readonly familyId: FamilyId;
  readonly industryIds: readonly IndustryId[];
  readonly collectionIds: readonly CollectionId[];
  readonly difficulty: Difficulty;
  readonly publishedOn?: string;
  readonly aliases: readonly string[];
  readonly relatedSlugs: readonly string[];
  readonly exercise: string;
  readonly tradeoff: string;
  readonly customizerId?: keyof typeof customizerVersions;
  readonly customizerVersion?: number;
}
