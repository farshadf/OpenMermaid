import { isRecord, validateDocumentSource, validateDocumentTitle } from '../documents/validation';

export interface DeploymentFields {
  staging: string;
  production: string;
  check: string;
  approval: boolean;
}
export interface RollbackFields {
  trigger: string;
  owner: string;
  verification: string;
  escalation: string;
}
export interface ImportFields {
  source: string;
  rule: string;
  accepted: string;
  rejected: string;
}
export interface TeamFields {
  manager: string;
  first: string;
  second: string;
  nested: boolean;
}
export interface MilestonesFields {
  first: string;
  firstDate: string;
  firstOwner: string;
  second: string;
  secondDate: string;
  secondOwner: string;
  third: string;
  thirdDate: string;
  thirdOwner: string;
}

export const deploymentDefaults = Object.freeze<DeploymentFields>({
  staging: 'Staging',
  production: 'Production',
  check: 'Smoke tests',
  approval: true,
});
export const rollbackDefaults = Object.freeze<RollbackFields>({
  trigger: 'High error rate',
  owner: 'On-call engineer',
  verification: 'Health check',
  escalation: 'Incident lead',
});
export const importDefaults = Object.freeze<ImportFields>({
  source: 'CSV file',
  rule: 'Has order ID',
  accepted: 'Orders',
  rejected: 'Review queue',
});
export const teamDefaults = Object.freeze<TeamFields>({
  manager: 'Director',
  first: 'Design lead',
  second: 'Engineering lead',
  nested: false,
});
export const milestonesDefaults = Object.freeze<MilestonesFields>({
  first: 'Kickoff',
  firstDate: '2027-03-01',
  firstOwner: 'Product',
  second: 'Demo',
  secondDate: '2027-03-08',
  secondOwner: 'Design',
  third: 'Launch',
  thirdDate: '2027-03-15',
  thirdOwner: 'Engineering',
});

type Errors<Fields> = Partial<Record<keyof Fields, string>>;
type Result<Fields> =
  | { kind: 'invalid'; errors: Errors<Fields> }
  | { kind: 'valid'; title: string; source: string; explanation: string };

const resetMessage = 'Unexpected form fields. Reset the example and try again.';
const labelMessage = 'Use 1 to 18 characters with letters, numbers, spaces or hyphens.';
const roleMessage = 'Choose a different role for each position.';

function hasFields(input: unknown, defaults: object): input is Record<string, unknown> {
  const keys = Object.keys(defaults);
  return (
    isRecord(input) &&
    Reflect.ownKeys(input).length === keys.length &&
    keys.every((key) => Object.hasOwn(input, key))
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

// Only labels vary. Quotes, timeline separators, markup and line breaks stay out.
function label(value: unknown, max = 18) {
  if (
    typeof value !== 'string' ||
    value.length > max ||
    !/^[\p{L}\p{N}\p{M} -]+$/u.test(value) ||
    !/[\p{L}\p{N}]/u.test(value)
  )
    return undefined;
  return value.trim().replace(/ +/gu, ' ');
}

function same(a: string, b: string) {
  return a.normalize('NFKC').toLowerCase() === b.normalize('NFKC').toLowerCase();
}

export function generateDeployment(input: unknown): Result<DeploymentFields> {
  if (!hasFields(input, deploymentDefaults))
    return { kind: 'invalid', errors: { staging: resetMessage } };
  const staging = label(input.staging);
  const production = label(input.production);
  const check = label(input.check);
  const { approval } = input;
  const errors: Errors<DeploymentFields> = {};
  if (!staging) errors.staging = labelMessage;
  if (!production) errors.production = labelMessage;
  else if (staging && same(staging, production))
    errors.production = 'Choose a production environment different from the test environment.';
  if (!check) errors.check = labelMessage;
  if (typeof approval !== 'boolean') errors.approval = 'Choose whether to require approval.';
  if (!staging || !production || errors.production || !check || typeof approval !== 'boolean')
    return { kind: 'invalid', errors };

  return diagram(
    'Deployment pipeline',
    [
      'flowchart TD',
      '  Build[Build artifact] --> Stage["' + staging + '"]',
      '  Stage --> Check{"' + check + '"}',
      '  Check -->|Fail| Stop[Stop promotion]',
      ...(approval
        ? [
            '  Check -->|Pass| Approval{Manual approval?}',
            '  Approval -->|No| Stop',
            '  Approval -->|Yes| Live["' + production + '"]',
          ]
        : ['  Check -->|Pass| Live["' + production + '"]']),
    ],
    check +
      ' must pass before promotion to ' +
      production +
      '. ' +
      (approval ? 'A reviewer must also approve the artifact.' : 'No manual approval is required.'),
  );
}

export function generateRollback(input: unknown): Result<RollbackFields> {
  if (!hasFields(input, rollbackDefaults))
    return { kind: 'invalid', errors: { trigger: resetMessage } };
  const trigger = label(input.trigger);
  const owner = label(input.owner);
  const verification = label(input.verification);
  const escalation = label(input.escalation);
  const errors: Errors<RollbackFields> = {};
  if (!trigger) errors.trigger = labelMessage;
  if (!owner) errors.owner = labelMessage;
  if (!verification) errors.verification = labelMessage;
  if (!escalation) errors.escalation = labelMessage;
  else if (owner && same(owner, escalation))
    errors.escalation = 'Choose a different owner for escalation.';
  if (!trigger || !owner || !verification || !escalation || errors.escalation)
    return { kind: 'invalid', errors };
  return diagram(
    'Rollback decision',
    [
      'flowchart TD',
      '  Trigger["' + trigger + '"] --> Restore["' + owner + ' restores"]',
      '  Restore -->|Failed| Escalate',
      '  Restore -->|Restored| Verify{"' + verification + '"}',
      '  Verify -->|Fail| Escalate["Notify ' + escalation + '"]',
      '  Verify -->|Pass| Ready[Recovery confirmed]',
    ],
    owner +
      ' restores service. ' +
      verification +
      ' must pass to confirm recovery. A failed check goes to ' +
      escalation +
      '.',
  );
}

export function generateImport(input: unknown): Result<ImportFields> {
  if (!hasFields(input, importDefaults))
    return { kind: 'invalid', errors: { source: resetMessage } };
  const source = label(input.source);
  const rule = label(input.rule);
  const accepted = label(input.accepted);
  const rejected = label(input.rejected);
  const errors: Errors<ImportFields> = {};
  if (!source) errors.source = labelMessage;
  if (!rule) errors.rule = labelMessage;
  if (!accepted) errors.accepted = labelMessage;
  if (!rejected) errors.rejected = labelMessage;
  else if (accepted && same(accepted, rejected))
    errors.rejected = 'Send rejected rows to a separate destination.';
  if (!source || !rule || !accepted || !rejected || errors.rejected)
    return { kind: 'invalid', errors };

  return diagram(
    'Data import',
    [
      'flowchart TD',
      '  Read["' + source + '"] --> Check{"' + rule + '?"}',
      '  Check -->|Yes| Accept["' + accepted + '"]',
      '  Check -->|No| Review["' + rejected + '"]',
    ],
    'Only matching rows reach ' + accepted + '. Rejected rows go only to ' + rejected + '.',
  );
}

export function generateTeam(input: unknown): Result<TeamFields> {
  if (!hasFields(input, teamDefaults))
    return { kind: 'invalid', errors: { manager: resetMessage } };
  const manager = label(input.manager);
  const first = label(input.first);
  const second = label(input.second);
  const { nested } = input;
  const errors: Errors<TeamFields> = {};
  if (!manager) errors.manager = labelMessage;
  if (!first) errors.first = labelMessage;
  else if (manager && same(first, manager)) errors.first = roleMessage;
  if (!second) errors.second = labelMessage;
  else if ((manager && same(second, manager)) || (first && same(second, first)))
    errors.second = roleMessage;
  if (typeof nested !== 'boolean') errors.nested = 'Choose who manages the second role.';
  if (!manager || !first || !second || errors.first || errors.second || typeof nested !== 'boolean')
    return { kind: 'invalid', errors };

  return diagram(
    'Team structure',
    [
      'flowchart TD',
      '  Manager["' + manager + '"] --> First["' + first + '"]',
      (nested ? '  First' : '  Manager') + ' --> Second["' + second + '"]',
    ],
    first +
      ' reports to ' +
      manager +
      '. ' +
      second +
      ' reports to ' +
      (nested ? first : manager) +
      '.',
  );
}

function calendarDate(value: unknown) {
  if (typeof value !== 'string' || !/^(?:19|20)\d{2}-\d{2}-\d{2}$/u.test(value)) return undefined;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value)
    ? value
    : undefined;
}

export function generateMilestones(input: unknown): Result<MilestonesFields> {
  if (!hasFields(input, milestonesDefaults))
    return { kind: 'invalid', errors: { first: resetMessage } };
  const errors: Errors<MilestonesFields> = {};
  const shortLabel = 'Use 1 to 12 characters with letters, numbers, spaces or hyphens.';
  const read = (key: 'first' | 'second' | 'third') => {
    const name = label(input[key], 12);
    const date = calendarDate(input[`${key}Date`]);
    const owner = label(input[`${key}Owner`], 12);
    if (!name) errors[key] = shortLabel;
    if (!date) errors[`${key}Date`] = 'Choose a valid date between 1900 and 2099.';
    if (!owner) errors[`${key}Owner`] = shortLabel;
    return name && date && owner ? { name, date, owner } : undefined;
  };
  const first = read('first');
  const second = read('second');
  const third = read('third');
  if (!first || !second || !third) return { kind: 'invalid', errors };

  // ISO dates sort without time-zone conversions. Keep input order for ties.
  const events = [first, second, third].sort((a, b) => a.date.localeCompare(b.date));
  return diagram(
    'Project milestones',
    [
      'timeline',
      '  title Project milestones',
      ...events.map(({ date, name, owner }) => '  ' + date + ' : ' + name + ' - ' + owner),
    ],
    events.map(({ date, name, owner }) => name + ' (' + owner + ') on ' + date).join('; ') + '.',
  );
}
