import {
  generateGate,
  generateOrder,
  generateRetry,
  generateTriage,
  gateDefaults,
  orderDefaults,
  retryDefaults,
  triageDefaults,
} from '@lib/templates/operations';
import { generateRelease, releaseDefaults } from '@lib/templates/release-plan';
import { defineForm } from './GuidedSession';

export const ReleaseSession = defineForm({
  heading: 'Plan a release',
  legend: 'Release schedule',
  intro: 'Both checks start after a one-day freeze. Launch waits for the longer check.',
  defaults: releaseDefaults,
  generate: generateRelease,
  controls: {
    title: { kind: 'text', label: 'Release title', maxLength: 24 },
    freeze: { kind: 'date', label: 'Freeze date', min: '1900-01-01', max: '2099-12-31' },
    tests: { kind: 'number', label: 'Testing (days)', min: 1, max: 30, half: true },
    notes: { kind: 'number', label: 'Release notes (days)', min: 1, max: 30, half: true },
    weekdays: { kind: 'checkbox', label: 'Exclude weekends' },
  },
});

export const GateSession = defineForm({
  heading: 'Check a release candidate',
  legend: 'Release gate',
  intro: 'Choose what the build must pass and where a blocked release goes next.',
  defaults: gateDefaults,
  generate: generateGate,
  controls: {
    gate: {
      kind: 'select',
      label: 'Release check',
      choices: { all: 'All gates', tests: 'Automated tests', review: 'Manual review' },
    },
    failure: {
      kind: 'select',
      label: 'If a check fails',
      choices: { rebuild: 'Fix and rebuild', stop: 'Stop this release' },
    },
    rollback: { kind: 'checkbox', label: 'Show rollback after release' },
  },
});

export const TriageSession = defineForm({
  heading: 'Route an incident',
  legend: 'Incident response',
  intro: 'Choose who handles each confirmed alert. Use role names rather than personal details.',
  defaults: triageDefaults,
  generate: generateTriage,
  controls: {
    severity: {
      kind: 'select',
      label: 'Severity rule',
      choices: { impact: 'User impact (High or Low)', priority: 'Priority (P1 or P2)' },
    },
    lead: {
      kind: 'text',
      label: 'Escalation owner',
      maxLength: 24,
      help: 'Handles High or P1 alerts.',
    },
    responder: {
      kind: 'text',
      label: 'First responder',
      maxLength: 24,
      help: 'Handles Low or P2 alerts.',
    },
    escalate: { kind: 'checkbox', label: 'Escalate lower severity if unresolved' },
  },
});

export const RetrySession = defineForm({
  heading: 'Plan API retries',
  legend: 'Retry policy',
  intro: 'Count the first request as one attempt. A success ends the sequence immediately.',
  defaults: retryDefaults,
  generate: generateRetry,
  controls: {
    attempts: {
      kind: 'number',
      label: 'Maximum attempts',
      min: 1,
      max: 5,
      help: 'Choose 1 for no retries or up to 5 attempts.',
    },
    delay: {
      kind: 'number',
      label: 'Initial delay (seconds)',
      min: 1,
      max: 60,
      help: 'Start with 1 to 60 seconds. Each later wait doubles.',
    },
    fallback: {
      kind: 'select',
      label: 'After last failure',
      choices: { error: 'Show error', queue: 'Queue for review' },
    },
  },
});

export const OrderSession = defineForm({
  heading: 'Model order items',
  legend: 'Order rules',
  intro:
    'Try an empty basket, then an order with two separate lines for the same product. Watch the line keys and relationship ends change.',
  defaults: orderDefaults,
  generate: generateOrder,
  controls: {
    drafts: { kind: 'checkbox', label: 'Allow empty draft orders' },
    repeated: { kind: 'checkbox', label: 'Allow repeated products on separate lines' },
  },
});
