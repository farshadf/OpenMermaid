import {
  objectiveLabels,
  scenarioLabels,
  focusLabels,
  difficultyLabels,
} from './template-taxonomy';

export const prompts = {
  objective: { question: 'What would you like to show?', options: objectiveLabels, weight: 4 },
  scenario: { question: 'What are you working on?', options: scenarioLabels, weight: 6 },
  focus: { question: 'What should the reader understand?', options: focusLabels, weight: 8 },
  difficulty: {
    question: 'How much experience do you have with Mermaid?',
    options: difficultyLabels,
    weight: 2,
  },
} as const;

export const illustrations = new Map([
  ['hierarchy', 'team-structure'],
  ['relationships', 'er-starter'],
  ['decisions', 'incident-triage-recipe'],
  ['ideas', 'mindmap-starter'],
  ['release', 'release-gantt-recipe'],
  ['schedule', 'release-gantt-recipe'],
  ['milestones', 'project-milestones'],
]);

export const signInLabels = new Map([
  ['messages', 'Who sends each message, and when?'],
  ['branches', 'What happens if a check fails?'],
  ['components', 'Which systems participate?'],
  ['states', 'When does access end?'],
]);

export const finderCopy = {
  title: 'Diagram Finder',
  step: (n: number) => `Question ${String(n)}`,
  answers: 'Your answers',
  skipped: 'Skipped',
  edit: (step: number, answer: string) => `Change answer ${String(step)}: ${answer}`,
  count: (n: number) => `${String(n)} ${n === 1 ? 'suggestion' : 'suggestions'}`,
  comparison: 'Compare diagrams',
  preview: 'Template preview',
  unsure: "I'm not sure",
  skip: 'Skip',
  matches: 'Show matches',
  browse: 'Browse all',
  restart: 'Start over',
  back: 'Back',
  compare: 'Compare with first',
  all: 'Show all suggestions',
  enlarge: 'Enlarge preview',
  shrink: 'Reduce preview',
  best: 'Best match',
  more: 'Alternative',
  startingPoints: 'Good starting points',
  none: 'No templates available',
  reason: 'Matches',
  syntax: 'syntax',
  guided: 'Customize visually',
  open: 'Open in editor',
} as const;
