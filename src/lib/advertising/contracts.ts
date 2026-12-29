export const ADVERTISING_POLICY_VERSION = '2026-12-28';

// Inventory changes require explicit review, independently of the public catalogue.
export const approvedDetailPaths: readonly string[] = [
  '/guides/accessible-diagrams/',
  '/guides/choosing-a-diagram/',
  '/guides/exporting-diagrams/',
  '/guides/flowcharts/',
  '/guides/mermaid-basics/',
  '/guides/privacy-first-sharing/',
  '/guides/sequence-diagrams/',
  '/templates/api-retry-recipe/',
  '/templates/architecture-starter/',
  '/templates/block-starter/',
  '/templates/c4-starter/',
  '/templates/class-starter/',
  '/templates/cynefin-starter/',
  '/templates/er-starter/',
  '/templates/event-modeling-starter/',
  '/templates/flowchart-starter/',
  '/templates/gantt-starter/',
  '/templates/gitgraph-starter/',
  '/templates/incident-triage-recipe/',
  '/templates/info-starter/',
  '/templates/ishikawa-starter/',
  '/templates/journey-starter/',
  '/templates/kanban-starter/',
  '/templates/mindmap-starter/',
  '/templates/packet-starter/',
  '/templates/pie-starter/',
  '/templates/quadrant-starter/',
  '/templates/radar-starter/',
  '/templates/railroad-abnf-starter/',
  '/templates/railroad-ebnf-starter/',
  '/templates/railroad-peg-starter/',
  '/templates/railroad-starter/',
  '/templates/release-gate-recipe/',
  '/templates/requirement-starter/',
  '/templates/sankey-starter/',
  '/templates/sequence-starter/',
  '/templates/state-starter/',
  '/templates/swimlane-starter/',
  '/templates/timeline-starter/',
  '/templates/treemap-starter/',
  '/templates/treeview-starter/',
  '/templates/venn-starter/',
  '/templates/wardley-starter/',
  '/templates/xychart-starter/',
];
export const isApprovedDetail = (pathname: string): boolean =>
  approvedDetailPaths.includes(pathname);
export const sellerRelationship = 'DIRECT';
export const simulatedProviderOrigin = 'https://provider.openmermaid.test';
export const adModes = ['off', 'placeholder', 'agency'] as const;
export type AdMode = (typeof adModes)[number];

export const adProviders = ['google-adsense'] as const;
export type AdProvider = (typeof adProviders)[number];

export const adPlacements = ['content-stripe'] as const;
export type AdPlacement = (typeof adPlacements)[number];

export const adRouteKinds = ['guide-detail', 'template-detail'] as const;
export type AdRouteKind = (typeof adRouteKinds)[number];

export interface AdvertisingEnvironmentV1 {
  PUBLIC_ADSENSE_VERIFICATION?: string | undefined;
  PUBLIC_AD_MODE?: string | undefined;
  PUBLIC_AD_PROVIDER?: string | undefined;
  PUBLIC_ADSENSE_CLIENT?: string | undefined;
  PUBLIC_ADSENSE_SLOT?: string | undefined;
  PUBLIC_EDITOR_ORIGIN?: string | undefined;
  PUBLIC_INDEX_SITE?: string | undefined;
  PUBLIC_SITE_URL?: string | undefined;
}

interface AdvertisingConfigBaseV1 {
  schemaVersion: 1;
  policyVersion: typeof ADVERTISING_POLICY_VERSION;
  placement: 'content-stripe';
  allowedRouteKinds: readonly AdRouteKind[];
}

export interface AdvertisingOffConfigV1 extends AdvertisingConfigBaseV1 {
  mode: 'off';
}

export interface AdvertisingPlaceholderConfigV1 extends AdvertisingConfigBaseV1 {
  mode: 'placeholder';
}

export interface GoogleAdSenseConfigV1 extends AdvertisingConfigBaseV1 {
  mode: 'agency';
  provider: 'google-adsense';
  publicOrigin: string;
  editorOrigin: string;
  client: `ca-pub-${string}`;
  slot: string;
  consentStrategy: 'google-privacy-messaging';
}

export type AdvertisingConfigV1 =
  AdvertisingOffConfigV1 | AdvertisingPlaceholderConfigV1 | GoogleAdSenseConfigV1;

export interface AdvertisingConfigResultV1 {
  config: AdvertisingConfigV1;
  errors: readonly string[];
}

const baseConfig = {
  schemaVersion: 1,
  policyVersion: ADVERTISING_POLICY_VERSION,
  placement: 'content-stripe',
  allowedRouteKinds: adRouteKinds,
} as const;

function parseHttpsOrigin(
  value: string | undefined,
  name: string,
  errors: string[],
): URL | undefined {
  if (value === undefined || value.trim() === '') {
    errors.push(`${name} is required for this advertising configuration.`);
    return undefined;
  }

  try {
    const parsed = new URL(value);
    if (
      parsed.protocol !== 'https:' ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/u.test(parsed.hostname) ||
      parsed.hostname.endsWith('.example') ||
      ![parsed.origin, parsed.origin + '/'].includes(value) ||
      parsed.username !== '' ||
      parsed.password !== '' ||
      parsed.pathname !== '/' ||
      parsed.search !== '' ||
      parsed.hash !== ''
    ) {
      errors.push(`${name} must be an HTTPS origin without credentials, path, query, or fragment.`);
      return undefined;
    }
    return parsed;
  } catch {
    errors.push(`${name} must be a valid absolute HTTPS origin.`);
    return undefined;
  }
}

export function parseAdvertisingEnvironment(
  environment: AdvertisingEnvironmentV1,
): AdvertisingConfigResultV1 {
  const mode = environment.PUBLIC_AD_MODE ?? 'off';
  const errors: string[] = [];

  if (!adModes.includes(mode as AdMode)) {
    return {
      config: { ...baseConfig, mode: 'off' },
      errors: ['PUBLIC_AD_MODE must be "off", "placeholder", or "agency".'],
    };
  }

  const ownership = environment.PUBLIC_ADSENSE_VERIFICATION;
  if (ownership !== undefined) {
    if (
      !/^ca-pub-\d{16}$/u.test(ownership) ||
      /^ca-pub-0+$/u.test(ownership) ||
      environment.PUBLIC_INDEX_SITE !== 'true' ||
      mode === 'placeholder' ||
      (mode === 'agency' && ownership !== environment.PUBLIC_ADSENSE_CLIENT)
    ) {
      errors.push('Invalid ownership tag. Use the matching account on an indexed canonical site.');
    }
    if (mode === 'off') {
      const site = parseHttpsOrigin(environment.PUBLIC_SITE_URL, 'PUBLIC_SITE_URL', errors);
      const editor = parseHttpsOrigin(
        environment.PUBLIC_EDITOR_ORIGIN,
        'PUBLIC_EDITOR_ORIGIN',
        errors,
      );
      if (site?.hostname === editor?.hostname)
        errors.push('Verification requires isolated hostnames.');
    }
  }
  if (
    mode !== 'agency' &&
    [
      environment.PUBLIC_AD_PROVIDER,
      environment.PUBLIC_ADSENSE_CLIENT,
      environment.PUBLIC_ADSENSE_SLOT,
    ].some((v) => v !== undefined)
  ) {
    errors.push('Remove provider serving inputs outside agency mode.');
  }
  if (mode === 'off') {
    return { config: { ...baseConfig, mode }, errors };
  }

  if (mode === 'placeholder') {
    if (environment.PUBLIC_INDEX_SITE === 'true') {
      errors.push('PUBLIC_AD_MODE=placeholder is forbidden in an indexed build.');
    }
    return { config: { ...baseConfig, mode }, errors };
  }

  if (environment.PUBLIC_AD_PROVIDER !== 'google-adsense') {
    errors.push('PUBLIC_AD_PROVIDER must be "google-adsense" when PUBLIC_AD_MODE=agency.');
  }
  if (environment.PUBLIC_INDEX_SITE !== 'true') {
    errors.push('PUBLIC_AD_MODE=agency is permitted only in an explicitly indexed release build.');
  }

  const publicOrigin = parseHttpsOrigin(environment.PUBLIC_SITE_URL, 'PUBLIC_SITE_URL', errors);
  const editorOrigin = parseHttpsOrigin(
    environment.PUBLIC_EDITOR_ORIGIN,
    'PUBLIC_EDITOR_ORIGIN',
    errors,
  );
  if (publicOrigin?.hostname === editorOrigin?.hostname) {
    errors.push(
      'PUBLIC_EDITOR_ORIGIN must use a different hostname from PUBLIC_SITE_URL to isolate local documents from agency code.',
    );
  }

  const client = environment.PUBLIC_ADSENSE_CLIENT;
  if (client === undefined || !/^ca-pub-\d{16}$/u.test(client)) {
    errors.push('PUBLIC_ADSENSE_CLIENT must match ca-pub- followed by 16 digits.');
  }
  const slot = environment.PUBLIC_ADSENSE_SLOT;
  if (slot === undefined || !/^\d{1,20}$/u.test(slot)) {
    errors.push('PUBLIC_ADSENSE_SLOT must contain 1 to 20 digits.');
  }

  // Live serving stays locked pending separate owner, CSP and consent review.
  if (
    publicOrigin?.origin !== 'https://openmermaid.test' ||
    editorOrigin?.origin !== 'https://app.openmermaid.test' ||
    client !== 'ca-pub-1234567890123456' ||
    slot !== '1234567890'
  ) {
    errors.push('Only the synthetic openmermaid.test agency fixture is enabled.');
  }
  return {
    config: {
      ...baseConfig,
      mode: 'agency',
      provider: 'google-adsense',
      publicOrigin: publicOrigin?.origin ?? 'https://invalid.example',
      editorOrigin: editorOrigin?.origin ?? 'https://invalid-editor.example',
      client: (client ?? 'ca-pub-0000000000000000') as `ca-pub-${string}`,
      slot: slot ?? '0',
      consentStrategy: 'google-privacy-messaging',
    },
    errors,
  };
}

export function isAdvertisingAllowed(config: AdvertisingConfigV1, routeKind: AdRouteKind): boolean {
  return config.mode !== 'off' && config.allowedRouteKinds.includes(routeKind);
}
