import type { customizerVersions } from '../../data/template-taxonomy';

type Versions = typeof customizerVersions;
type Form = typeof import('./GuidedSession').GuidedSession;

// Each reviewed version has a fixed module. Launch parameters never name imports.
const registry: {
  [Id in keyof Versions]: { version: Versions[Id]; load: () => Promise<Form> };
} = {
  'release-gantt-recipe': {
    version: 1,
    load: async () => (await import('./GuidedSession')).GuidedSession,
  },
  'release-gate-recipe': {
    version: 1,
    load: async () => (await import('./GuidedSession')).GateSession,
  },
  'incident-triage-recipe': {
    version: 1,
    load: async () => (await import('./GuidedSession')).TriageSession,
  },
  'api-retry-recipe': {
    version: 1,
    load: async () => (await import('./GuidedSession')).RetrySession,
  },
  'order-schema-recipe': {
    version: 1,
    load: async () => (await import('./GuidedSession')).OrderSession,
  },
};

export function findCustomizer(slug: string) {
  return Object.entries(registry).find(([id]) => id === slug)?.[1];
}
