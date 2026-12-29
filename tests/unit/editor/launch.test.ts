import { describe, expect, it } from 'vitest';
import { consumedLaunch, parseLaunch, resolveExample } from '../../../src/features/editor/launch';

const launch = (search: string) => new URL('https://example.test/editor/' + search);
const sample = {
  kind: 'template',
  slug: 'gantt-starter',
  source: 'gantt',
  title: 'Gantt',
  digest: 'a'.repeat(64),
};

describe('explicit editor launches', () => {
  it.each([
    '?template=gantt&guide=a',
    '?customize=gantt&template=gantt',
    '?customize=a&customize=b',
    '?customize=..%2Ffoo',
    '?guide=a&guide=b',
    '?template=',
    '?tool=svg&template=gantt',
    '?tool=svg&tool=png',
    '?tool=unknown',
    '?guide=https://example.test',
    '?template=%3Csvg%3E',
  ])('rejects %s', (search) => {
    expect(parseLaunch(launch(search))).toEqual({ kind: 'invalid' });
  });
  it('consumes only the guided launch and gives snapshots priority', () => {
    const url = launch('?customize=release-gantt-recipe&lang=en');
    expect(parseLaunch(url)).toEqual({ kind: 'customize', slug: 'release-gantt-recipe' });
    expect(consumedLaunch(url)).toBe('/editor/?lang=en');
    url.hash = '#v1:test';
    expect(parseLaunch(url)).toEqual({ kind: 'share' });
    expect(consumedLaunch(url)).toBe('/editor/?lang=en');
  });
  it('prioritizes a versioned share even when decoding will fail', () => {
    const url = launch('?lang=en&template=gantt&guide=a&tool=svg#v2:bad!');
    expect(parseLaunch(url)).toEqual({ kind: 'share' });
    expect(consumedLaunch(url)).toBe('/editor/?lang=en');
  });
  it('preserves unrelated URL state', () => {
    const url = launch('?lang=en&tool=validate#source');
    expect(parseLaunch(url)).toEqual({ kind: 'tool', tool: 'validate' });
    expect(consumedLaunch(url)).toBe('/editor/?lang=en#source');
    expect(parseLaunch(launch('?source=evil'))).toEqual({ kind: 'plain' });
  });
  it('requires exact slugs except legacy template starter IDs', () => {
    expect(resolveExample({ kind: 'template', slug: 'gantt' }, [sample])).toEqual(sample);
    expect(resolveExample({ kind: 'template', slug: 'gantt-starter' }, [sample])).toEqual(sample);
    expect(resolveExample({ kind: 'guide', slug: 'gantt' }, [sample])).toBeUndefined();
    expect(resolveExample({ kind: 'template', slug: 'unknown' }, [sample])).toBeUndefined();
    expect(() =>
      resolveExample({ kind: 'template', slug: 'gantt' }, [{ ...sample, digest: '../' }]),
    ).toThrow();
  });
});
