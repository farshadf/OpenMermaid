import { isRecord, validateDocumentSource, validateDocumentTitle } from '../documents/validation';

export interface OauthFields {
  client: string;
  provider: string;
  denial: boolean;
}
export interface SignInFields {
  app: string;
  provider: string;
  secondFactor: boolean;
  failure: boolean;
}
export interface DecisionFields {
  attempts: string;
  recovery: boolean;
}
export interface ArchitectureFields {
  browser: string;
  gateway: string;
  provider: string;
}
export interface SessionFields {
  minutes: string;
  renewal: boolean;
  signOut: boolean;
}

export const oauthDefaults = Object.freeze<OauthFields>({
  client: 'Web app',
  provider: 'Authorization server',
  denial: false,
});
export const signInDefaults = Object.freeze<SignInFields>({
  app: 'Web app',
  provider: 'Identity service',
  secondFactor: true,
  failure: true,
});
export const decisionDefaults = Object.freeze<DecisionFields>({ attempts: '2', recovery: true });
export const architectureDefaults = Object.freeze<ArchitectureFields>({
  browser: 'Browser',
  gateway: 'API gateway',
  provider: 'Identity provider',
});
export const sessionDefaults = Object.freeze<SessionFields>({
  minutes: '30',
  renewal: true,
  signOut: true,
});

type Errors<Fields> = Partial<Record<keyof Fields, string>>;
type Result<Fields> =
  | { kind: 'invalid'; errors: Errors<Fields> }
  | { kind: 'valid'; title: string; source: string; explanation: string };

const resetMessage = 'Unexpected form fields. Reset the example and try again.';
const labelMessage = 'Use 1 to 24 characters with letters, numbers, spaces or hyphens.';

function hasFields(input: unknown, defaults: object): input is Record<string, unknown> {
  return (
    isRecord(input) &&
    Reflect.ownKeys(input).length === Object.keys(defaults).length &&
    Object.keys(defaults).every((key) => Object.hasOwn(input, key))
  );
}

function diagram(title: string, lines: string[], explanation: string) {
  return {
    kind: 'valid' as const,
    title: validateDocumentTitle(title),
    source: validateDocumentSource(lines.join('\n')),
    explanation,
  };
}

// Sequence aliases consume the rest of a line. Never accept separators,
// markup, comments or Mermaid directives. IDs stay fixed when labels change.
function label(value: unknown) {
  if (
    typeof value !== 'string' ||
    value.length > 24 ||
    !/^[\p{L}\p{N}\p{M} -]+$/u.test(value) ||
    !/[\p{L}\p{N}]/u.test(value)
  )
    return undefined;
  return value.trim();
}

export function generateOauth(input: unknown): Result<OauthFields> {
  if (!hasFields(input, oauthDefaults))
    return { kind: 'invalid', errors: { client: resetMessage } };
  const client = label(input.client);
  const provider = label(input.provider);
  const { denial } = input;
  const errors: Errors<OauthFields> = {};
  if (!client) errors.client = labelMessage;
  if (!provider) errors.provider = labelMessage;
  if (typeof denial !== 'boolean') errors.denial = 'Choose whether to show denial.';
  if (!client || !provider || errors.denial) return { kind: 'invalid', errors };

  const approved = [
    'S-->>B: Redirect with code after approval',
    'B->>C: Return code',
    'C->>S: Exchange code with verifier',
    'S-->>C: Access token',
  ];
  const description = denial
    ? 'Only approval returns a code. Denial returns an error without a token exchange.'
    : 'The browser carries the code. The web app exchanges it directly for a token.';
  return diagram(
    'OAuth code exchange',
    [
      'sequenceDiagram',
      '  accTitle: OAuth code exchange',
      '  accDescr: ' + description,
      '  participant B as Browser',
      '  participant C as ' + client,
      '  participant S as ' + provider,
      '  B->>C: Connect account',
      '  C-->>B: Redirect with code challenge',
      '  B->>S: Request authorization',
      ...(denial ? ['  alt Approved'] : []),
      ...approved.map((line) => (denial ? '    ' : '  ') + line),
      ...(denial
        ? ['  else Denied', '    S-->>B: Redirect with error', '    B->>C: Return denial', '  end']
        : []),
    ],
    client +
      ' exchanges the code directly with ' +
      provider +
      '. ' +
      (denial
        ? 'Denial returns an error without a token exchange.'
        : 'Only the approved path is shown.'),
  );
}

export function generateSignIn(input: unknown): Result<SignInFields> {
  if (!hasFields(input, signInDefaults)) return { kind: 'invalid', errors: { app: resetMessage } };
  const app = label(input.app);
  const provider = label(input.provider);
  const { secondFactor, failure } = input;
  const errors: Errors<SignInFields> = {};
  if (!app) errors.app = labelMessage;
  if (!provider) errors.provider = labelMessage;
  if (typeof secondFactor !== 'boolean')
    errors.secondFactor = 'Choose whether a second factor is required.';
  if (typeof failure !== 'boolean') errors.failure = 'Choose whether to show a failed check.';
  if (!app || !provider || errors.secondFactor || errors.failure)
    return { kind: 'invalid', errors };

  const success = failure ? '    ' : '  ';
  return diagram(
    'Sign-in sequence',
    [
      'sequenceDiagram',
      '  actor U as User',
      '  participant A as ' + app,
      '  participant I as ' + provider,
      '  U->>A: Sign in',
      '  A->>I: Start verification',
      ...(secondFactor ? ['  I->>U: Request second factor', '  U->>I: Respond to challenge'] : []),
      ...(failure ? ['  alt All checks pass'] : []),
      success + 'I-->>A: Verified',
      success + 'A-->>U: Start session',
      ...(failure
        ? ['  else Check fails', '    I-->>A: Rejected', '    A-->>U: No session', '  end']
        : []),
    ],
    (secondFactor
      ? 'The second factor precedes session creation.'
      : 'Verification precedes session creation.') +
      ' ' +
      (failure ? 'A failed check ends without a session.' : 'Only the successful path is shown.'),
  );
}

export function generateDecision(input: unknown): Result<DecisionFields> {
  if (!hasFields(input, decisionDefaults))
    return { kind: 'invalid', errors: { attempts: resetMessage } };
  const { attempts, recovery } = input;
  const errors: Errors<DecisionFields> = {};
  const limit = typeof attempts === 'string' && /^[1-5]$/u.test(attempts) ? attempts : undefined;
  if (!limit) errors.attempts = 'Use 1 to 5 attempts, including the first try.';
  if (typeof recovery !== 'boolean') errors.recovery = 'Choose whether to offer recovery.';
  if (!limit || errors.recovery) return { kind: 'invalid', errors };

  return diagram(
    'Sign-in decisions',
    [
      'flowchart TD',
      '  Start([Sign in]) --> Check{Checks pass?}',
      '  Check -->|Yes| Access[Grant access]',
      ...(limit === '1'
        ? ['  Check -->|No| Denied[Access denied]']
        : [
            '  Check -->|No| Limit{' + limit + ' failures reached?}',
            '  Limit -->|No| Retry[Try again]',
            '  Retry --> Check',
            '  Limit -->|Yes| Denied[Access denied]',
          ]),
      ...(recovery ? ['  Denied --> Recover[Offer account recovery]'] : []),
    ],
    (limit === '1'
      ? 'One attempt. A failed check denies access.'
      : 'At most ' +
        limit +
        ' attempts, including the first try. Failure ' +
        limit +
        ' denies access.') + (recovery ? ' Recovery does not grant access.' : ''),
  );
}

export function generateArchitecture(input: unknown): Result<ArchitectureFields> {
  if (!hasFields(input, architectureDefaults))
    return { kind: 'invalid', errors: { browser: resetMessage } };
  const browser = label(input.browser);
  const gateway = label(input.gateway);
  const provider = label(input.provider);
  const errors: Errors<ArchitectureFields> = {};
  if (!browser) errors.browser = labelMessage;
  if (!gateway) errors.gateway = labelMessage;
  if (!provider) errors.provider = labelMessage;
  if (!browser || !gateway || !provider) return { kind: 'invalid', errors };

  return diagram(
    'Sign-in architecture',
    [
      'flowchart LR',
      '  Browser["' + browser + '"]',
      '  subgraph App[Application boundary]',
      '    Gateway["' + gateway + '"] --- Service[Application service]',
      '  end',
      '  Provider["' + provider + '"]',
      '  Browser --- Gateway',
      '  Gateway --- Provider',
    ],
    gateway +
      ' is inside the application boundary. ' +
      provider +
      ' sits outside it. Lines show connections, not message order.',
  );
}

export function generateSession(input: unknown): Result<SessionFields> {
  if (!hasFields(input, sessionDefaults))
    return { kind: 'invalid', errors: { minutes: resetMessage } };
  const { minutes, renewal, signOut } = input;
  const errors: Errors<SessionFields> = {};
  const length =
    typeof minutes === 'string' && /^[1-9]\d{0,3}$/u.test(minutes) && Number(minutes) <= 1440
      ? minutes
      : undefined;
  if (!length) errors.minutes = 'Use 1 to 1440 whole minutes.';
  if (typeof renewal !== 'boolean') errors.renewal = 'Choose whether sessions can renew.';
  if (typeof signOut !== 'boolean') errors.signOut = 'Choose whether to show sign-out.';
  if (!length || errors.renewal || errors.signOut) return { kind: 'invalid', errors };
  const duration = length + (length === '1' ? ' minute' : ' minutes');
  return diagram(
    'Session lifecycle',
    [
      'stateDiagram-v2',
      '  [*] --> SignedOut',
      '  SignedOut --> Active: sign in',
      ...(renewal
        ? ['  Active --> ResetTimer: renew before expiry', '  ResetTimer --> Active']
        : []),
      '  Active --> Expired: ' + duration + (renewal ? ' without renewal' : ' elapsed'),
      '  Expired --> SignedOut: request new sign-in',
      ...(signOut ? ['  Active --> SignedOut: sign out'] : []),
    ],
    'The session expires after ' +
      duration +
      (renewal ? ' without renewal.' : '.') +
      (signOut ? ' Signing out requires a new sign-in to regain access.' : ''),
  );
}
