import { MAX_DOCUMENT_SOURCE_LENGTH, MAX_DOCUMENT_TITLE_LENGTH } from '@lib/documents/constants';

export type EditorTool = 'validate' | 'clean' | 'svg' | 'png';
type ExampleKind = 'guide' | 'template';
interface RequestedExample {
  kind: ExampleKind;
  slug: string;
}
export type EditorLaunch =
  | { kind: 'plain' | 'share' | 'invalid' }
  | { kind: 'customize'; slug: string }
  | { kind: 'tool'; tool: EditorTool }
  | RequestedExample;
export type EditorExample = RequestedExample & {
  title: string;
  source: string;
  /** SHA-256 of the published SVG bytes, not the Mermaid source. */
  digest: string;
};

const launchKeys = ['guide', 'template', 'tool', 'customize'];

export function parseLaunch(url: URL): EditorLaunch {
  if (/^#v\d+:/u.test(url.hash)) return { kind: 'share' };
  const params = url.searchParams;
  const count = launchKeys.reduce((total, key) => total + params.getAll(key).length, 0);
  if (count === 0) return { kind: 'plain' };
  if (count !== 1) return { kind: 'invalid' };
  const tool = params.get('tool');
  if (tool !== null) {
    return tool === 'validate' || tool === 'clean' || tool === 'svg' || tool === 'png'
      ? { kind: 'tool', tool }
      : { kind: 'invalid' };
  }
  const kind = params.has('customize') ? 'customize' : params.has('guide') ? 'guide' : 'template';
  const slug = params.get(kind);
  return slug && slug.length <= 120 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug)
    ? { kind, slug }
    : { kind: 'invalid' };
}

export function consumedLaunch(url: URL): string {
  const clean = new URL(url);
  for (const key of launchKeys) clean.searchParams.delete(key);
  if (parseLaunch(url).kind === 'share') clean.hash = '';
  return clean.pathname + clean.search + clean.hash;
}

function isExample(value: unknown): value is EditorExample {
  return (
    typeof value === 'object' &&
    value !== null &&
    'kind' in value &&
    (value.kind === 'template' || value.kind === 'guide') &&
    'slug' in value &&
    typeof value.slug === 'string' &&
    'title' in value &&
    typeof value.title === 'string' &&
    value.title.trim().length > 0 &&
    value.title.length <= MAX_DOCUMENT_TITLE_LENGTH &&
    'source' in value &&
    typeof value.source === 'string' &&
    value.source.length <= MAX_DOCUMENT_SOURCE_LENGTH &&
    'digest' in value &&
    typeof value.digest === 'string' &&
    /^[0-9a-f]{64}$/u.test(value.digest)
  );
}

export function resolveExample(
  request: RequestedExample,
  index: unknown,
): EditorExample | undefined {
  if (!Array.isArray(index) || !index.every(isExample)) throw new Error('Invalid example index');
  const exact = index.find(({ kind, slug }) => kind === request.kind && slug === request.slug);
  if (exact || request.kind === 'guide') return exact;
  return index.find(({ kind, slug }) => kind === 'template' && slug === request.slug + '-starter');
}
