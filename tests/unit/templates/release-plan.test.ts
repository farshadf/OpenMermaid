import { describe, it, expect } from 'vitest';
import { getTemplate } from '../../../src/data/templates';
import {
  generateRelease,
  releaseDefaults,
  type ReleaseFields,
} from '../../../src/lib/templates/release-plan';

function valid(change: Partial<ReleaseFields> = {}) {
  const result = generateRelease({ ...releaseDefaults, ...change });
  if (result.kind !== 'valid') throw new Error(JSON.stringify(result.errors));
  return result;
}

describe('release plan', () => {
  it('opens with the exact reviewed example and a calendar-day explanation', () => {
    const result = valid();
    expect(result.source).toBe(getTemplate('release-gantt-recipe')?.source);
    expect(result.explanation).toContain('Saturday, March 6, 2027');
    expect(result.explanation).toContain('Testing finishes last');
  });
  it('changes the controlling task only when the longer check changes', () => {
    expect(valid({ notes: '3' }).explanation).toContain('March 6, 2027');
    expect(valid({ notes: '4' }).explanation).toContain('Both checks finish together');
    const later = valid({ notes: '6' });
    expect(later.explanation).toContain('March 8, 2027');
    expect(later.explanation).toContain('Release notes finish last');
    expect(later.source).toContain('Notes :notes, after freeze, 6d');
    expect(later.source).toContain('Launch :milestone, launch, after tests notes, 0d');
  });
  it('handles dates across month and calendar boundaries', () => {
    expect(valid({ freeze: '2028-02-27', tests: '1', notes: '1' }).explanation).toContain(
      'February 29, 2028',
    );
    expect(valid({ freeze: '2027-03-06' }).explanation).toContain('March 11, 2027');
    expect(valid({ freeze: '2027-03-05', weekdays: true }).explanation).toContain('March 12, 2027');
    expect(valid({ freeze: '2027-12-31', weekdays: true, notes: '30' }).explanation).toContain(
      'February 14, 2028',
    );
    expect(valid({ weekdays: true }).source).toContain('excludes weekends');
    expect(valid({ freeze: '2027-04-01' }).source).toContain('title Release window (April)');
  });
  it('allows multilingual plain text without changing the dependency IDs', () => {
    const result = valid({ title: 'Prêt à livrer 東京' });
    expect(result.title).toBe('Prêt à livrer 東京');
    expect(result.source).toContain('title Prêt à livrer 東京\n');
    expect(result.source).toContain('after tests notes');
  });
  it('requires exactly the declared fields on the supplied object', () => {
    const inherited: unknown = Object.create(releaseDefaults);
    const hidden = Object.defineProperty({ ...releaseDefaults }, 'extra', { value: true });
    const symbol = { ...releaseDefaults, [Symbol('extra')]: true };
    for (const fields of [inherited, hidden, symbol]) {
      expect(generateRelease(fields).kind).toBe('invalid');
    }
  });
  it.each([
    null,
    {},
    [],
    true,
    'wrong',
    { ...releaseDefaults, extra: 'forged' },
    { ...releaseDefaults, weekdays: 1 },
  ])('rejects malformed fields %j', (input) => {
    expect(generateRelease(input)).toMatchObject({ kind: 'invalid' });
  });
  it.each([
    '',
    'x'.repeat(25),
    'W'.repeat(24),
    '     ',
    '%%{init}%%',
    'a\u2028b',
    'x\ry',
    'x\u0000y',
    'x\nclick',
    'x\u202ey',
    '<b>title</b>',
    '"quoted"',
    'x; y',
    'https://example.org',
    'x #59;',
  ])('rejects unsafe or invalid labels %j', (title) => {
    expect(generateRelease({ ...releaseDefaults, title })).toHaveProperty('errors.title');
  });
  it.each([
    '2027-02-29',
    '2027-13-01',
    '1900-02-29',
    '2100-01-01',
    '2027-3-1',
    '2027-01-01\n',
    '2027-03-06',
  ])('rejects invalid or excluded freezes %s', (freeze) => {
    expect(generateRelease({ ...releaseDefaults, weekdays: true, freeze })).toHaveProperty(
      'errors.freeze',
    );
  });
  it.each(['', '01', '-1', '0', '1d', '31', '2.5', '1e1', '1\nclick', '9'.repeat(300)])(
    'rejects invalid durations %j',
    (duration) => {
      const result = generateRelease({ ...releaseDefaults, tests: duration, notes: duration });
      expect(result).toHaveProperty('errors.tests');
      expect(result).toHaveProperty('errors.notes');
    },
  );
});
