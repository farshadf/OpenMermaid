import type { customizerVersions } from '../../data/template-taxonomy';

type Versions = typeof customizerVersions;
type Form = import('./GuidedSession').GuidedComponent;

// Each reviewed version has a fixed module. Launch parameters never name imports.
const registry: {
  [Id in keyof Versions]: { version: Versions[Id]; load: () => Promise<Form> };
} = {
  'release-gantt-recipe': {
    version: 1,
    load: async () => (await import('./OperationSessions')).ReleaseSession,
  },
  'release-gate-recipe': {
    version: 1,
    load: async () => (await import('./OperationSessions')).GateSession,
  },
  'incident-triage-recipe': {
    version: 1,
    load: async () => (await import('./OperationSessions')).TriageSession,
  },
  'api-retry-recipe': {
    version: 1,
    load: async () => (await import('./OperationSessions')).RetrySession,
  },
  'order-schema-recipe': {
    version: 1,
    load: async () => (await import('./OperationSessions')).OrderSession,
  },
  'oauth-code-recipe': {
    version: 1,
    load: async () => (await import('./IdentitySessions')).OAuthSession,
  },
  'sign-in-sequence': {
    version: 1,
    load: async () => (await import('./IdentitySessions')).SignInSequenceSession,
  },
  'sign-in-decisions': {
    version: 1,
    load: async () => (await import('./IdentitySessions')).SignInDecisionsSession,
  },
  'sign-in-architecture': {
    version: 1,
    load: async () => (await import('./IdentitySessions')).SignInArchitectureSession,
  },
  'session-lifecycle': {
    version: 1,
    load: async () => (await import('./IdentitySessions')).SessionLifecycleSession,
  },
  'purchase-approval': {
    version: 1,
    load: async () => (await import('./BusinessSessions')).PurchaseSession,
  },
  'employee-onboarding': {
    version: 1,
    load: async () => (await import('./BusinessSessions')).OnboardingSession,
  },
  'support-routing': {
    version: 1,
    load: async () => (await import('./BusinessSessions')).SupportSession,
  },
  'refund-decision': {
    version: 1,
    load: async () => (await import('./BusinessSessions')).RefundSession,
  },
  'customer-journey': {
    version: 1,
    load: async () => (await import('./BusinessSessions')).JourneySession,
  },
  'deployment-pipeline': {
    version: 1,
    load: async () => (await import('./DeliverySessions')).PipelineSession,
  },
  'rollback-decision': {
    version: 1,
    load: async () => (await import('./DeliverySessions')).RollbackSession,
  },
  'data-import': {
    version: 1,
    load: async () => (await import('./DeliverySessions')).ImportSession,
  },
  'team-structure': {
    version: 1,
    load: async () => (await import('./DeliverySessions')).TeamSession,
  },
  'project-milestones': {
    version: 1,
    load: async () => (await import('./DeliverySessions')).MilestonesSession,
  },
};

export function findCustomizer(slug: string) {
  return Object.entries(registry).find(([id]) => id === slug)?.[1];
}
