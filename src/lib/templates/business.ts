import { isRecord, validateDocumentSource, validateDocumentTitle } from '../documents/validation';

export interface PurchaseFields {
  amount: string;
  threshold: string;
  first: string;
  second: string;
}
export interface OnboardingFields {
  start: string;
  equipment: string;
  paperwork: string;
  equipmentOwner: string;
  paperworkOwner: string;
  parallel: boolean;
}
export interface SupportFields {
  billing: string;
  technical: string;
  fallback: string;
  priority: boolean;
}
export interface RefundFields {
  purchase: string;
  days: string;
  request: string;
  excluded: boolean;
}
export interface JourneyFields {
  first: string;
  middle: string;
  last: string;
  actor: string;
  firstScore: string;
  middleScore: string;
  lastScore: string;
}

export const purchaseDefaults = Object.freeze<PurchaseFields>({
  amount: '500',
  threshold: '500',
  first: 'Manager',
  second: 'Finance',
});
export const onboardingDefaults = Object.freeze<OnboardingFields>({
  start: '2027-03-01',
  equipment: '2',
  paperwork: '3',
  equipmentOwner: 'IT',
  paperworkOwner: 'HR',
  parallel: true,
});
export const supportDefaults = Object.freeze<SupportFields>({
  billing: 'Accounts',
  technical: 'Help desk',
  fallback: 'Service desk',
  priority: true,
});
export const refundDefaults = Object.freeze<RefundFields>({
  purchase: '2027-03-01',
  days: '14',
  request: '2027-03-14',
  excluded: false,
});
export const journeyDefaults = Object.freeze<JourneyFields>({
  first: 'Browse',
  middle: 'Pay',
  last: 'Receive',
  actor: 'Customer',
  firstScore: '4',
  middleScore: '2',
  lastScore: '5',
});

type Errors<Fields> = Partial<Record<keyof Fields, string>>;
type Result<Fields> =
  | { kind: 'invalid'; errors: Errors<Fields> }
  | { kind: 'valid'; title: string; source: string; explanation: string };

const resetMessage = 'Unexpected form fields. Reset the example and try again.';
const labelMessage = 'Use 1 to 18 characters with letters, numbers, spaces or hyphens.';
const dateMessage = 'Choose a valid date between 1900 and 2099.';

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

function label(value: unknown, max = 18) {
  if (
    typeof value !== 'string' ||
    value.length > max ||
    !/^[\p{L}\p{N}\p{M} -]+$/u.test(value) ||
    !/[\p{L}\p{N}]/u.test(value)
  )
    return undefined;
  return value.trim();
}

function whole(value: unknown, max: number) {
  if (typeof value !== 'string' || !/^[1-9]\d{0,5}$/u.test(value)) return undefined;
  const n = Number(value);
  return n <= max ? n : undefined;
}

const calendar = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

function iso(date: Date) {
  return date.toISOString().slice(0, 10);
}

function dateOnly(value: unknown) {
  if (typeof value !== 'string' || !/^(?:19|20)\d{2}-\d{2}-\d{2}$/u.test(value)) return undefined;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && iso(date) === value ? date : undefined;
}

function advance(start: Date, days: number) {
  const date = new Date(start);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

export function generatePurchase(input: unknown): Result<PurchaseFields> {
  if (!hasFields(input, purchaseDefaults))
    return { kind: 'invalid', errors: { amount: resetMessage } };
  const amount = whole(input.amount, 999999);
  const threshold = whole(input.threshold, 999999);
  const first = label(input.first);
  const second = label(input.second);
  const errors: Errors<PurchaseFields> = {};
  if (!amount) errors.amount = 'Use a whole amount from 1 to 999999.';
  if (!threshold) errors.threshold = 'Use a whole threshold from 1 to 999999.';
  if (!first) errors.first = labelMessage;
  if (!second) errors.second = labelMessage;
  if (!amount || !threshold || !first || !second) return { kind: 'invalid', errors };
  return diagram(
    'Purchase approval',
    [
      'flowchart TD',
      '  Request["Purchase ' + String(amount) + '"] --> First{"' + first + ' approves?"}',
      '  First -->|No| Reject[Decline]',
      '  First -->|Yes| Limit{At least ' + String(threshold) + '?}',
      '  Limit -->|No| Approve[Approve]',
      '  Limit -->|Yes| Second{"' + second + ' approves?"}',
      '  Second -->|Yes| Approve',
      '  Second -->|No| Reject',
    ],
    amount >= threshold
      ? first + ' and ' + second + ' approval are required.'
      : 'Only ' + first + ' approval is required.',
  );
}

// Unlike quoted flowchart labels, Gantt task names begin an instruction line.
function owner(value: unknown) {
  const name = label(value, 10);
  return name &&
    !/^(?:gantt|title|section|click|call|dateFormat|axisFormat|weekday|weekend|excludes|includes|topAxis|\d{4}-\d{2}-\d{2})\b/iu.test(
      name,
    )
    ? name
    : undefined;
}

export function generateOnboarding(input: unknown): Result<OnboardingFields> {
  if (!hasFields(input, onboardingDefaults))
    return { kind: 'invalid', errors: { start: resetMessage } };
  const start = dateOnly(input.start);
  const equipment = whole(input.equipment, 7);
  const paperwork = whole(input.paperwork, 7);
  const kitOwner = owner(input.equipmentOwner);
  const formsOwner = owner(input.paperworkOwner);
  const { parallel } = input;
  const errors: Errors<OnboardingFields> = {};
  if (!start) errors.start = dateMessage;
  if (!equipment) errors.equipment = 'Enter 1 to 7 whole days.';
  if (!paperwork) errors.paperwork = 'Enter 1 to 7 whole days.';
  const ownerMessage = 'Use a short role of up to 10 characters, without Mermaid commands.';
  if (!kitOwner) errors.equipmentOwner = ownerMessage;
  if (!formsOwner) errors.paperworkOwner = ownerMessage;
  if (typeof parallel !== 'boolean') errors.parallel = 'Choose whether tasks can run together.';
  if (!start || !equipment || !paperwork || !kitOwner || !formsOwner || errors.parallel)
    return { kind: 'invalid', errors };

  const days = parallel ? Math.max(equipment, paperwork) : equipment + paperwork;
  const access = advance(start, days);
  // Keep longer schedules legible by anchoring weekly ticks on the access date.
  const weekday = access
    .toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })
    .toLowerCase();
  return diagram(
    'Employee onboarding',
    [
      'gantt',
      '  title Onboarding',
      '  dateFormat YYYY-MM-DD',
      '  axisFormat %d',
      ...(days > 9 ? ['  weekday ' + weekday, '  tickInterval 1week'] : ['  tickInterval 1day']),
      '  todayMarker off',
      '  section Setup',
      '  ' + kitOwner + ' equipment :kit, ' + iso(start) + ', ' + String(equipment) + 'd',
      '  ' +
        formsOwner +
        ' paperwork :forms, ' +
        (parallel ? iso(start) : 'after kit') +
        ', ' +
        String(paperwork) +
        'd',
      '  section Start',
      '  Access :milestone, access, after kit forms, 0d',
    ],
    'Access starts on ' +
      calendar.format(access) +
      '. ' +
      (parallel ? 'Both tasks must finish.' : 'Paperwork starts after equipment is ready.') +
      ' Weekends count.',
  );
}

export function generateSupport(input: unknown): Result<SupportFields> {
  if (!hasFields(input, supportDefaults))
    return { kind: 'invalid', errors: { billing: resetMessage } };
  const billing = label(input.billing);
  const technical = label(input.technical);
  const fallback = label(input.fallback);
  const { priority } = input;
  const errors: Errors<SupportFields> = {};
  if (!billing) errors.billing = labelMessage;
  if (!technical) errors.technical = labelMessage;
  if (!fallback) errors.fallback = labelMessage;
  if (typeof priority !== 'boolean') errors.priority = 'Choose whether to flag urgent tickets.';
  if (!billing || !technical || !fallback || errors.priority) return { kind: 'invalid', errors };
  return diagram(
    'Support routing',
    [
      'flowchart TD',
      ...(priority
        ? [
            '  Start([Ticket]) --> Urgent{Urgent?}',
            '  Urgent -->|Yes| Flag[Flag priority]',
            '  Flag --> Topic{Topic?}',
            '  Urgent -->|No| Topic',
          ]
        : ['  Start([Ticket]) --> Topic{Topic?}']),
      '  Topic -->|Billing| Billing["' + billing + '"]',
      '  Topic -->|Technical| Tech["' + technical + '"]',
      '  Topic -->|Other| Fallback["' + fallback + '"]',
    ],
    'Billing goes to ' +
      billing +
      '. Technical tickets go to ' +
      technical +
      '. Other topics go to ' +
      fallback +
      '.',
  );
}

export function generateRefund(input: unknown): Result<RefundFields> {
  if (!hasFields(input, refundDefaults))
    return { kind: 'invalid', errors: { purchase: resetMessage } };
  const purchase = dateOnly(input.purchase);
  const days = whole(input.days, 365);
  const request = dateOnly(input.request);
  const { excluded } = input;
  const errors: Errors<RefundFields> = {};
  if (!purchase) errors.purchase = dateMessage;
  if (!days) errors.days = 'Use a whole number of days from 1 to 365.';
  if (!request) errors.request = dateMessage;
  else if (purchase && request < purchase)
    errors.request = 'Choose a request date on or after the purchase date.';
  if (typeof excluded !== 'boolean') errors.excluded = 'Choose whether the item is excluded.';
  if (!purchase || !days || !request || errors.request || errors.excluded)
    return { kind: 'invalid', errors };
  // This policy counts the purchase date as day one of the window.
  const cutoff = advance(purchase, days - 1);
  const outcome = excluded
    ? 'Excluded items are not eligible.'
    : request <= cutoff
      ? 'Eligible under this policy.'
      : 'Outside the return window.';
  return diagram(
    'Refund decision',
    [
      'flowchart TD',
      '  Request["' +
        (excluded ? 'Excluded item ' : 'Request ') +
        iso(request) +
        '"] --> Item{Excluded item?}',
      '  Item -->|Yes| Reject[Not eligible]',
      '  Item -->|No| Cutoff{By ' + iso(cutoff) + ' inclusive?}',
      '  Cutoff -->|Yes| Accept[Eligible]',
      '  Cutoff -->|No| Reject',
    ],
    outcome + ' The last day for eligible items is ' + calendar.format(cutoff) + '.',
  );
}

function stage(value: unknown) {
  const name = label(value, 14);
  return name && !/^(?:journey|title|section|accTitle|accDescr)\b/iu.test(name) ? name : undefined;
}

export function generateJourney(input: unknown): Result<JourneyFields> {
  if (!hasFields(input, journeyDefaults))
    return { kind: 'invalid', errors: { first: resetMessage } };
  const actor = label(input.actor, 14);
  const first = stage(input.first);
  const middle = stage(input.middle);
  const last = stage(input.last);
  const firstScore = whole(input.firstScore, 5);
  const middleScore = whole(input.middleScore, 5);
  const lastScore = whole(input.lastScore, 5);
  const errors: Errors<JourneyFields> = {};
  const stageMessage = 'Use up to 14 characters for the stage, without Mermaid commands.';
  const scoreMessage = 'Choose a whole number from 1 to 5.';
  if (!actor) errors.actor = 'Use up to 14 letters, numbers, spaces or hyphens.';
  if (!first) errors.first = stageMessage;
  if (!middle) errors.middle = stageMessage;
  if (!last) errors.last = stageMessage;
  if (!firstScore) errors.firstScore = scoreMessage;
  if (!middleScore) errors.middleScore = scoreMessage;
  if (!lastScore) errors.lastScore = scoreMessage;
  if (!actor || !first || !middle || !last || !firstScore || !middleScore || !lastScore)
    return { kind: 'invalid', errors };

  const stages = [
    { name: first, score: firstScore },
    { name: middle, score: middleScore },
    { name: last, score: lastScore },
  ];
  const minimum = Math.min(firstScore, middleScore, lastScore);
  const lowest = stages.filter((s) => s.score === minimum).map((s) => s.name);
  return diagram(
    'Customer journey',
    [
      'journey',
      '  title Customer experience',
      '  section Order',
      ...stages.map((s) => '    ' + s.name + ': ' + String(s.score) + ': ' + actor),
    ],
    'Lowest score: ' + lowest.join(', ') + ' (' + String(minimum) + ' of 5).',
  );
}
