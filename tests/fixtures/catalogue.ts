import reference from './v2-examples.json' with { type: 'json' };
const newRecipes = [
  'sign-in-sequence',
  'sign-in-decisions',
  'sign-in-architecture',
  'session-lifecycle',
  'purchase-approval',
  'employee-onboarding',
  'support-routing',
  'refund-decision',
  'customer-journey',
  'deployment-pipeline',
  'rollback-decision',
  'data-import',
  'team-structure',
  'project-milestones',
];
export const recipeSlugs = [
  ...reference.filter((row) => row.kind === 'recipe').map((row) => row.slug),
  ...newRecipes,
];
export const templateSlugs = [
  ...reference.filter((row) => row.kind !== 'guide').map((row) => row.slug),
  ...newRecipes,
];
