import {
  architectureDefaults,
  decisionDefaults,
  generateArchitecture,
  generateDecision,
  generateOauth,
  generateSession,
  generateSignIn,
  oauthDefaults,
  sessionDefaults,
  signInDefaults,
} from '@lib/templates/identity';
import { defineForm } from './GuidedSession';

export const OAuthSession = defineForm({
  heading: 'Trace an OAuth exchange',
  legend: 'Authorization code flow',
  intro:
    'Name the app requesting access and the server that grants it. Use labels only, never real codes or tokens.',
  defaults: oauthDefaults,
  generate: generateOauth,
  controls: {
    client: {
      kind: 'text',
      label: 'Client',
      maxLength: 24,
      help: 'The app that exchanges the authorization code for a token.',
    },
    provider: { kind: 'text', label: 'Authorization server', maxLength: 24 },
    denial: {
      kind: 'checkbox',
      label: 'Show denied authorization',
      help: 'Follow the denial path to see where the exchange stops.',
    },
  },
});

export const SignInSequenceSession = defineForm({
  heading: 'Trace a sign-in',
  legend: 'Sign-in messages',
  intro:
    'Follow the messages in order. Compare a successful sign-in with a failed check to see when a session starts.',
  defaults: signInDefaults,
  generate: generateSignIn,
  controls: {
    app: { kind: 'text', label: 'Application', maxLength: 24 },
    provider: {
      kind: 'text',
      label: 'Identity service',
      maxLength: 24,
      help: 'The service that checks who is signing in.',
    },
    secondFactor: { kind: 'checkbox', label: 'Require a second factor' },
    failure: { kind: 'checkbox', label: 'Show a failed check' },
  },
});

export const SignInDecisionsSession = defineForm({
  heading: 'Map sign-in decisions',
  legend: 'Retries and recovery',
  intro:
    'Choose how many times someone can try to sign in and what happens after the last failed attempt.',
  defaults: decisionDefaults,
  generate: generateDecision,
  controls: {
    attempts: {
      kind: 'number',
      label: 'Maximum attempts',
      min: 1,
      max: 5,
      help: 'Count the first try. Set 1 for no retries or 3 for two retries.',
    },
    recovery: {
      kind: 'checkbox',
      label: 'Offer account recovery',
      help: 'Starting recovery does not grant access.',
    },
  },
});

export const SignInArchitectureSession = defineForm({
  heading: 'Map sign-in components',
  legend: 'Application boundary',
  intro:
    'Name the components on each side of the boundary. The lines show connections, not the order of messages.',
  defaults: architectureDefaults,
  generate: generateArchitecture,
  controls: {
    browser: { kind: 'text', label: 'Browser', maxLength: 24 },
    gateway: {
      kind: 'text',
      label: 'Gateway',
      maxLength: 24,
      help: 'The entry point for requests to your application.',
    },
    provider: {
      kind: 'text',
      label: 'External identity provider',
      maxLength: 24,
      help: 'This service sits outside the application boundary.',
    },
  },
});

export const SessionLifecycleSession = defineForm({
  heading: 'Map a session lifecycle',
  legend: 'Session timing',
  intro:
    'Start with an active session. Compare waiting for it to expire with choosing to sign out early.',
  defaults: sessionDefaults,
  generate: generateSession,
  controls: {
    minutes: {
      kind: 'number',
      label: 'Session length (minutes)',
      min: 1,
      max: 1440,
      help: 'Choose 1 to 1,440 minutes. For one hour, enter 60.',
    },
    renewal: {
      kind: 'checkbox',
      label: 'Allow renewal before expiry',
      help: 'Only an active session can renew.',
    },
    signOut: { kind: 'checkbox', label: 'Show sign-out' },
  },
});
