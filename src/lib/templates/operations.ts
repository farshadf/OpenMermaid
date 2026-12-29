import { isRecord, validateDocumentSource, validateDocumentTitle } from '../documents/validation';

export interface GateFields {
  gate: string;
  failure: string;
  rollback: boolean;
}

export interface TriageFields {
  severity: string;
  lead: string;
  responder: string;
  escalate: boolean;
}

export interface RetryFields {
  attempts: string;
  delay: string;
  fallback: string;
}

export interface OrderFields {
  drafts: boolean;
  repeated: boolean;
}

export const gateDefaults = Object.freeze<GateFields>({
  gate: 'all',
  failure: 'rebuild',
  rollback: true,
});

export const triageDefaults = Object.freeze<TriageFields>({
  severity: 'impact',
  lead: 'incident lead',
  responder: 'responder',
  escalate: false,
});

export const retryDefaults = Object.freeze<RetryFields>({
  attempts: '3',
  delay: '1',
  fallback: 'error',
});

export const orderDefaults = Object.freeze<OrderFields>({ drafts: false, repeated: false });

type Errors<Fields> = Partial<Record<keyof Fields, string>>;
type Result<Fields> =
  | { kind: 'invalid'; errors: Errors<Fields> }
  | { kind: 'valid'; title: string; source: string; explanation: string };

const resetMessage = 'Unexpected form fields. Reset the example and try again.';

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

const checks = {
  all: { pass: 'all gates pass', fail: 'a gate fails', rule: 'All gates must pass.' },
  tests: { pass: 'tests pass', fail: 'tests fail', rule: 'Automated tests must pass.' },
  review: {
    pass: 'review approved',
    fail: 'review rejected',
    rule: 'A reviewer must approve the candidate.',
  },
};

export function generateGate(input: unknown): Result<GateFields> {
  if (!hasFields(input, gateDefaults)) return { kind: 'invalid', errors: { gate: resetMessage } };
  const { gate, failure, rollback } = input;
  const check = gate === 'all' || gate === 'tests' || gate === 'review' ? checks[gate] : undefined;
  const errors: Errors<GateFields> = {};
  if (!check) errors.gate = 'Choose a release check.';
  if (failure !== 'rebuild' && failure !== 'stop')
    errors.failure = 'Choose a response to a failed check.';
  if (typeof rollback !== 'boolean') errors.rollback = 'Choose whether to show rollback.';
  if (!check || errors.failure || errors.rollback) return { kind: 'invalid', errors };

  const stop = failure === 'stop';
  return diagram(
    'Release gate',
    [
      'stateDiagram-v2',
      '  [*] --> Candidate',
      '  Candidate --> Verified: ' + check.pass,
      '  Candidate --> Blocked: ' + check.fail,
      stop ? '  Blocked --> [*]: stop release' : '  Blocked --> Candidate: fix and rebuild',
      '  Verified --> Released: promote artifact',
      ...(rollback ? ['  Released --> RolledBack: critical regression'] : []),
      '  Released --> [*]: stable',
      ...(rollback ? ['  RolledBack --> Candidate: prepare correction'] : []),
    ],
    [
      check.rule,
      stop ? 'A failure stops this release.' : 'A blocked build must return for another check.',
      rollback
        ? 'A rollback sends the correction back for verification.'
        : 'Rollback is not shown.',
    ].join(' '),
  );
}

function owner(value: unknown) {
  if (
    typeof value !== 'string' ||
    value.length > 24 ||
    !/^[\p{L}\p{M}\p{N} -]+$/u.test(value) ||
    !/[\p{L}\p{N}]/u.test(value)
  )
    return undefined;
  return value.trim();
}

export function generateTriage(input: unknown): Result<TriageFields> {
  if (!hasFields(input, triageDefaults))
    return { kind: 'invalid', errors: { severity: resetMessage } };
  const { severity, escalate } = input;
  const lead = owner(input.lead);
  const responder = owner(input.responder);
  const errors: Errors<TriageFields> = {};
  const ownerMessage = 'Use 1 to 24 characters with letters, numbers, spaces or hyphens.';
  if (!lead) errors.lead = ownerMessage;
  if (!responder) errors.responder = ownerMessage;
  if (severity !== 'priority' && severity !== 'impact') errors.severity = 'Choose a severity rule.';
  if (typeof escalate !== 'boolean')
    errors.escalate = 'Choose whether to escalate unresolved incidents.';
  if (!lead || !responder || errors.severity || errors.escalate) return { kind: 'invalid', errors };

  const priority = severity === 'priority';
  const high = priority ? 'P1' : 'High';
  const low = priority ? 'P2' : 'Low';
  const page = lead === triageDefaults.lead ? 'Page incident lead' : '"Page ' + lead + '"';
  const assign =
    responder === triageDefaults.responder ? 'Assign responder' : '"Assign ' + responder + '"';
  return diagram(
    'Incident triage',
    [
      'flowchart TD',
      '  Alert([Alert received]) --> Confirm{Real incident?}',
      '  Confirm -->|No| Close[Document and close]',
      priority
        ? '  Confirm -->|Yes| Severity{Priority?}'
        : '  Confirm -->|Yes| Severity{User impact?}',
      '  Severity -->|' + high + '| Page[' + page + ']',
      '  Severity -->|' + low + '| Queue[' + assign + ']',
      '  Page --> Mitigate[Mitigate and communicate]',
      ...(escalate
        ? [
            '  Queue --> Check{Resolved?}',
            '  Check -->|No| Page',
            '  Check -->|Yes| Report[Communicate resolution]',
            '  Report --> Review',
          ]
        : ['  Queue --> Mitigate']),
      '  Mitigate --> Review[Schedule follow-up review]',
    ],
    (priority ? 'P1' : 'High impact') +
      ' pages ' +
      lead +
      '. ' +
      (priority ? 'P2' : 'Low impact') +
      ' goes to ' +
      responder +
      '. ' +
      (escalate
        ? 'Unresolved cases escalate to ' + lead + '.'
        : 'Both paths lead to mitigation and review.'),
  );
}

function whole(value: unknown, max: number) {
  if (typeof value !== 'string' || !/^[1-9][0-9]?$/u.test(value)) return undefined;
  const n = Number(value);
  return n <= max ? n : undefined;
}

export function generateRetry(input: unknown): Result<RetryFields> {
  if (!hasFields(input, retryDefaults))
    return { kind: 'invalid', errors: { attempts: resetMessage } };
  const attempts = whole(input.attempts, 5);
  const delay = whole(input.delay, 60);
  const { fallback } = input;
  const errors: Errors<RetryFields> = {};
  if (!attempts) errors.attempts = 'Use 1 to 5 attempts, including the first request.';
  if (!delay) errors.delay = 'Use a whole number of seconds from 1 to 60.';
  if (fallback !== 'error' && fallback !== 'queue')
    errors.fallback = 'Choose what happens after the last failure.';
  if (!attempts || !delay || errors.fallback) return { kind: 'invalid', errors };

  const last = fallback === 'error' ? 'Show error' : 'Queue for review';
  // A successful response exits the loop before either the delay or fallback.
  const lines = ['sequenceDiagram', '  participant Client', '  participant Service'];
  if (attempts === 1) {
    lines.push(
      '  Client->>Service: Request',
      '  alt Success',
      '    Service-->>Client: Return result',
      '  else Temporary failure',
      '    Client->>Client: ' + last,
      '  end',
    );
  } else {
    const waits = Array.from({ length: attempts - 1 }, (_, i) => String(delay * 2 ** i) + 's');
    lines.push(
      '  loop Up to ' + String(attempts) + ' attempts',
      '    Client->>Service: Request',
      '    break Success',
      '      Service-->>Client: Return result and stop',
      '    end',
      '    Service-->>Client: Temporary failure',
      '    alt Last attempt',
      '      Client->>Client: ' + last,
      '    else Retry available',
      '      Client->>Client: Retry waits ' + waits.join(', '),
      '    end',
      '  end',
    );
  }
  const rule =
    attempts === 1
      ? 'One request, no retries.'
      : 'At most ' + String(attempts) + ' attempts. Success stops retries.';
  return diagram('API retry sequence', lines, rule + ' ' + last + ' after the last failure.');
}

export function generateOrder(input: unknown): Result<OrderFields> {
  if (!hasFields(input, orderDefaults))
    return { kind: 'invalid', errors: { drafts: resetMessage } };
  const { drafts, repeated } = input;
  const errors: Errors<OrderFields> = {};
  if (typeof drafts !== 'boolean') errors.drafts = 'Choose whether drafts may have no lines.';
  if (typeof repeated !== 'boolean')
    errors.repeated = 'Choose whether a product can appear on multiple lines.';
  if (errors.drafts || errors.repeated) return { kind: 'invalid', errors };

  return diagram(
    'Order items',
    [
      'erDiagram',
      '  PURCHASE ||--' + (drafts ? 'o' : '|') + '{ LINE : includes',
      '  PRODUCT ||' + (repeated ? '..' : '--') + 'o{ LINE : appears_on',
      '  PURCHASE {',
      '    int id PK',
      '  }',
      '  PRODUCT {',
      '    int id PK',
      '    string name',
      '  }',
      '  LINE {',
      '    int purchase_id PK, FK',
      ...(repeated
        ? ['    int line_number PK', '    int product_id FK']
        : ['    int product_id PK, FK']),
      '    int quantity',
      '  }',
    ],
    (drafts ? 'Draft orders can be empty.' : 'Each purchase needs at least one line.') +
      ' ' +
      (repeated
        ? 'Line numbers let a product appear more than once.'
        : 'The purchase and product key allows only one line per product in each order.'),
  );
}
