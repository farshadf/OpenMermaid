import {
  generateJourney,
  generateOnboarding,
  generatePurchase,
  generateRefund,
  generateSupport,
  journeyDefaults,
  onboardingDefaults,
  purchaseDefaults,
  refundDefaults,
  supportDefaults,
} from '@lib/templates/business';
import { defineForm } from './GuidedSession';

export const PurchaseSession = defineForm({
  heading: 'Check a purchase approval',
  legend: 'Spending rules',
  intro:
    'Who needs to approve this purchase? Try an amount just below the threshold, then one that matches it.',
  defaults: purchaseDefaults,
  generate: generatePurchase,
  controls: {
    amount: {
      kind: 'number',
      label: 'Purchase amount',
      min: 1,
      max: 999999,
      help: 'Use whole amounts in the same currency for both fields.',
    },
    threshold: {
      kind: 'number',
      label: 'Second approval starts at',
      min: 1,
      max: 999999,
      help: 'At this amount or higher, both approvers must agree.',
    },
    first: { kind: 'text', label: 'First approver', maxLength: 18 },
    second: { kind: 'text', label: 'Second approver', maxLength: 18 },
  },
});

export const OnboardingSession = defineForm({
  heading: 'Plan employee onboarding',
  legend: 'First-day preparations',
  intro:
    'Access starts only after equipment and paperwork are ready. Compare doing both tasks together with doing them one at a time.',
  defaults: onboardingDefaults,
  generate: generateOnboarding,
  controls: {
    start: { kind: 'date', label: 'Preparation starts', min: '1900-01-01', max: '2099-12-31' },
    equipmentOwner: { kind: 'text', label: 'Equipment owner', maxLength: 10, half: true },
    equipment: { kind: 'number', label: 'Equipment days', min: 1, max: 7, half: true },
    paperworkOwner: { kind: 'text', label: 'Paperwork owner', maxLength: 10, half: true },
    paperwork: { kind: 'number', label: 'Paperwork days', min: 1, max: 7, half: true },
    parallel: {
      kind: 'checkbox',
      label: 'Prepare in parallel',
      help: 'Start both tasks on the same day.',
    },
  },
});

export const SupportSession = defineForm({
  heading: 'Route support tickets',
  legend: 'Ticket queues',
  intro: 'Name the team that handles each topic. Who takes a ticket if neither topic fits?',
  defaults: supportDefaults,
  generate: generateSupport,
  controls: {
    billing: { kind: 'text', label: 'Billing queue', maxLength: 18 },
    technical: { kind: 'text', label: 'Technical queue', maxLength: 18 },
    fallback: {
      kind: 'text',
      label: 'Fallback queue',
      maxLength: 18,
      help: 'Choose a team that checks unclassified tickets.',
    },
    priority: { kind: 'checkbox', label: 'Flag urgent tickets' },
  },
});

export const RefundSession = defineForm({
  heading: 'Check a refund request',
  legend: 'Return policy',
  intro:
    'Try a request on the last day of the return window, then move it one day later to compare the decisions.',
  defaults: refundDefaults,
  generate: generateRefund,
  controls: {
    purchase: { kind: 'date', label: 'Purchase date', min: '1900-01-01', max: '2099-12-31' },
    days: {
      kind: 'number',
      label: 'Return window (days)',
      min: 1,
      max: 365,
      help: 'The purchase date counts as day one. A one-day window ends that same day.',
    },
    request: { kind: 'date', label: 'Request date', min: '1900-01-01', max: '2099-12-31' },
    excluded: {
      kind: 'checkbox',
      label: 'Excluded item',
      help: 'Excluded items do not qualify, even within the return window.',
    },
  },
});

export const JourneySession = defineForm({
  heading: 'Map a customer journey',
  legend: 'Stages and scores',
  intro:
    'List three stages in order. Rate each experience from 1 (very unhappy) to 5 (very happy) to spot where it gets harder.',
  defaults: journeyDefaults,
  generate: generateJourney,
  controls: {
    actor: {
      kind: 'text',
      label: 'Actor',
      maxLength: 14,
      help: 'Whose experience are you mapping? Use a role like Buyer or Guest.',
    },
    first: { kind: 'text', label: 'First stage', maxLength: 14, half: true },
    firstScore: { kind: 'number', label: 'First score', min: 1, max: 5, half: true },
    middle: { kind: 'text', label: 'Middle stage', maxLength: 14, half: true },
    middleScore: { kind: 'number', label: 'Middle score', min: 1, max: 5, half: true },
    last: { kind: 'text', label: 'Last stage', maxLength: 14, half: true },
    lastScore: { kind: 'number', label: 'Last score', min: 1, max: 5, half: true },
  },
});
