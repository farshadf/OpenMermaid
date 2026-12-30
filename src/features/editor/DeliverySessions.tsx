import {
  deploymentDefaults,
  generateDeployment,
  generateImport,
  generateMilestones,
  generateRollback,
  generateTeam,
  importDefaults,
  milestonesDefaults,
  rollbackDefaults,
  teamDefaults,
} from '@lib/templates/delivery';
import { defineForm } from './GuidedSession';

function text(label: string, maxLength = 18) {
  return { kind: 'text', label, maxLength } as const;
}

export const PipelineSession = defineForm({
  heading: 'Map a deployment pipeline',
  legend: 'Promotion rules',
  intro:
    'Follow one build from testing to production. Decide whether a passing build also needs a person to approve it.',
  defaults: deploymentDefaults,
  generate: generateDeployment,
  controls: {
    staging: text('Test environment'),
    production: text('Production environment'),
    check: text('Staging check'),
    approval: {
      kind: 'checkbox',
      label: 'Require manual approval',
      help: 'A failed check stops the build even if approval is turned off.',
    },
  },
});

export const RollbackSession = defineForm({
  heading: 'Plan a rollback',
  legend: 'Recovery and escalation',
  intro:
    'Name the signal that starts a rollback and the check that proves the service has recovered.',
  defaults: rollbackDefaults,
  generate: generateRollback,
  controls: {
    trigger: text('Rollback trigger'),
    owner: text('Recovery owner'),
    verification: text('Recovery check'),
    escalation: {
      ...text('Escalation owner'),
      help: 'Who takes over if the service still fails the check?',
    },
  },
});

export const ImportSession = defineForm({
  heading: 'Route imported data',
  legend: 'Row validation',
  intro:
    'Write a rule that each row must pass. Give rejected rows a separate destination so they can be reviewed.',
  defaults: importDefaults,
  generate: generateImport,
  controls: {
    source: text('Data source'),
    rule: text('Validation rule'),
    accepted: text('Destination'),
    rejected: text('Rejected rows'),
  },
});

export const TeamSession = defineForm({
  heading: 'Map a team structure',
  legend: 'Reporting lines',
  intro:
    'Use a distinct name or role for each person. Arrows run from a manager to their direct reports.',
  defaults: teamDefaults,
  generate: generateTeam,
  controls: {
    manager: text('Manager'),
    first: text('First report'),
    second: text('Second report'),
    nested: {
      kind: 'checkbox',
      label: 'Second reports to first',
      help: 'Leave unchecked if both report to the same manager.',
    },
  },
});

function date(label: string) {
  return { kind: 'date', label, min: '1900-01-01', max: '2099-12-31' } as const;
}

export const MilestonesSession = defineForm({
  heading: 'Set project milestones',
  legend: 'Events and owners',
  intro: 'Events sort by date. Moving one leaves the other dates unchanged.',
  defaults: milestonesDefaults,
  generate: generateMilestones,
  controls: {
    first: text('First milestone', 12),
    firstDate: { ...date('First date'), half: true },
    firstOwner: { ...text('First owner', 12), half: true },
    second: text('Second milestone', 12),
    secondDate: { ...date('Second date'), half: true },
    secondOwner: { ...text('Second owner', 12), half: true },
    third: text('Third milestone', 12),
    thirdDate: { ...date('Third date'), half: true },
    thirdOwner: { ...text('Third owner', 12), half: true },
  },
});
