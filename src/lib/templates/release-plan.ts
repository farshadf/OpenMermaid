import { isRecord, validateDocumentSource, validateDocumentTitle } from '../documents/validation';

export interface ReleaseFields {
  title: string;
  freeze: string;
  tests: string;
  notes: string;
  weekdays: boolean;
}

export const releaseDefaults: Readonly<ReleaseFields> = Object.freeze({
  title: 'Release window',
  freeze: '2027-03-01',
  tests: '4',
  notes: '2',
  weekdays: false,
});

export const supportsWeekdays = true;
type FieldErrors = Partial<Record<keyof ReleaseFields, string>>;
type ReleaseResult =
  | { kind: 'invalid'; errors: FieldErrors }
  | { kind: 'valid'; title: string; source: string; explanation: string };

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  weekday: 'long',
  timeZone: 'UTC',
});
const dayName = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' });
const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' });

function isWeekend(date: Date) {
  return date.getUTCDay() === 0 || date.getUTCDay() === 6;
}

function parseFreeze(value: unknown) {
  if (typeof value !== 'string' || !/^(?:19|20)\d{2}-\d{2}-\d{2}$/u.test(value)) return;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value) ? date : undefined;
}

function parseDuration(value: unknown) {
  return typeof value === 'string' && /^(?:[1-9]|[12][0-9]|30)$/u.test(value)
    ? Number(value)
    : undefined;
}

// Gantt consumes the rest of the title line. Accept plain text only, with no
// line separators, directive punctuation, markup, or bidirectional controls.
function parseTitle(value: unknown) {
  if (
    typeof value !== 'string' ||
    value.length > 24 ||
    !/^[\p{L}\p{M}\p{N} ()'’.,+_-]+$/u.test(value) ||
    !/[\p{L}\p{N}]/u.test(value)
  )
    return;
  const title = value.trim();
  // Allow extra space for wide glyphs in the renderer's 300 px Gantt viewBox.
  const wide = title.match(/[MW@]|[^\p{Script=Latin}\p{M}\p{N} ()'’.,+_-]/gu)?.length ?? 0;
  return title.length + wide * 0.7 <= 24 ? title : undefined;
}

// Use UTC as a civil calendar. Local midnight may jump during a clock change.
function advance(start: Date, duration: number, weekdays: boolean) {
  const result = new Date(start);
  for (let remaining = duration; remaining > 0;) {
    result.setUTCDate(result.getUTCDate() + 1);
    if (!weekdays || !isWeekend(result)) remaining--;
  }
  return result;
}

export function generateRelease(input: unknown): ReleaseResult {
  if (!isRecord(input) || Object.keys(input).some((key) => !Object.hasOwn(releaseDefaults, key))) {
    return {
      kind: 'invalid',
      errors: { title: 'Unknown release fields. Reset the example and try again.' },
    };
  }
  const title = parseTitle(input.title);
  const freeze = parseFreeze(input.freeze);
  const tests = parseDuration(input.tests);
  const notes = parseDuration(input.notes);
  const { weekdays } = input;
  const errors: FieldErrors = {};
  if (!title)
    errors.title =
      'Use a short plain title with a letter or number. Wide characters need more room.';
  if (!freeze) errors.freeze = 'Choose a valid date between 1900 and 2099.';
  else if (weekdays === true && isWeekend(freeze))
    errors.freeze = 'Choose a weekday or include weekends.';
  if (!tests) errors.tests = 'Enter 1 to 30 whole days.';
  if (!notes) errors.notes = 'Enter 1 to 30 whole days.';
  if (typeof weekdays !== 'boolean') errors.weekdays = 'Choose whether to exclude weekends.';
  if (!title || !freeze || !tests || !notes || typeof weekdays !== 'boolean' || errors.freeze) {
    return { kind: 'invalid', errors };
  }

  const launch = advance(freeze, 1 + Math.max(tests, notes), weekdays);
  const reason =
    tests === notes
      ? 'Both checks finish together.'
      : tests > notes
        ? 'Testing finishes last.'
        : 'Release notes finish last.';
  const calendar = weekdays
    ? 'Weekends are excluded. Weekday holidays still count.'
    : 'Calendar days include weekends.';
  const sameMonth = freeze.getUTCMonth() === launch.getUTCMonth();
  const chartTitle =
    title === releaseDefaults.title && sameMonth
      ? title + ' (' + monthName.format(freeze) + ')'
      : title;
  // Fit the axis into the small export. Anchor weekly ticks on the launch day
  // so the final tick always labels the milestone.
  const span = (launch.getTime() - freeze.getTime()) / 86_400_000;
  const weekly = span > (sameMonth ? 9 : 5);
  const axis = sameMonth ? '%d' : '%m/%d';
  const lines = [
    'gantt',
    '  title ' + chartTitle,
    '  dateFormat YYYY-MM-DD',
    '  axisFormat ' + axis,
    ...(weekly
      ? ['  weekday ' + dayName.format(launch).toLowerCase(), '  tickInterval 1week']
      : ['  tickInterval 1day']),
    ...(weekdays ? ['  excludes weekends'] : []),
    '  todayMarker off',
    '  section Build',
    '  Freeze :freeze, ' + freeze.toISOString().slice(0, 10) + ', 1d',
    '  section Checks',
    '  Tests :tests, after freeze, ' + String(tests) + 'd',
    '  Notes :notes, after freeze, ' + String(notes) + 'd',
    '  section Ship',
    '  Launch :milestone, launch, after tests notes, 0d',
  ];
  return {
    kind: 'valid',
    title: validateDocumentTitle(title),
    source: validateDocumentSource(lines.join('\n')),
    explanation: 'Earliest launch: ' + dateFormat.format(launch) + '. ' + reason + ' ' + calendar,
  };
}
