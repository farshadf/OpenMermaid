import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { attemptHint, searchTemplates, TEMPLATE_QUERY_MAX_LENGTH } from '@lib/templates/search';

import { en } from '../../i18n/en';
import { Icon } from './Icon';
import type { PickerItem } from './picker-index';
import { clearList, readLists, toggleFavorite } from './template-preferences';
import './template-picker.css';

interface PickerProps {
  readonly items: readonly PickerItem[];
  readonly onSelect: (slug: string, customize: boolean) => Promise<boolean>;
}

const lists = ['all', 'favorites', 'recent'] as const;
type List = (typeof lists)[number];
const labels = {
  ...en.editor.templateDialog,
  all: 'All templates',
  favorites: 'Favorites',
  recent: 'Recently used',
  clearFavorites: 'Clear favorites',
  clearRecent: 'Clear recent',
  clearSearch: 'Clear filters',
  finder: 'Help me choose',
  loadingFinder: 'Loading Diagram Finder…',
  finderError: 'Could not load Diagram Finder. Return to the catalogue to retry.',
  chooseError: 'Could not open the template. Try again or choose another example.',
  return: 'Back to templates',
  customize: 'Customize visually',
  guided: 'Guided',
  open: 'Open in editor',
  preview: (name: string) => 'Enlarge preview: ' + name,
  favorite: (name: string) => 'Favorite: ' + name,
  correction: (phrase: string) => 'Showing results for “' + phrase + '”.',
  emptyFavorites: 'Use the star on a template to save it here.',
  emptyRecent: 'Templates you use in this browser will appear here.',
  alternative: 'Try this starter instead:',
  count: (n: number) => (n === 1 ? '1 template' : String(n) + ' templates'),
};

interface FinderProps {
  items: readonly PickerItem[];
  open: (slug: string, customize: boolean) => void;
  close: () => void;
}

function Finder({ items, open, close }: FinderProps) {
  const root = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  // Parent renders must not reset answers or replace Finder's focused buttons.
  const actions = useRef({ open, close });
  actions.current = { open, close };
  useEffect(() => {
    let cancelled = false;
    let dispose: (() => void) | undefined;
    void import('../../scripts/diagram-finder')
      .then(({ mountFinder }) => {
        if (cancelled || !root.current) return;
        dispose = mountFinder(root.current, items, {
          open: (slug, customize) => actions.current.open(slug, customize),
          close: () => actions.current.close(),
        });
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('failed');
      });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [items]);
  return (
    <>
      {status !== 'ready' && (
        <div>
          <p role="status">{status === 'failed' ? labels.finderError : labels.loadingFinder}</p>
          <button type="button" class="button" onClick={close}>
            {labels.return}
          </button>
        </div>
      )}
      <div ref={root} />
    </>
  );
}

type View = { kind: 'browse' } | { kind: 'finder' } | { kind: 'preview'; item: PickerItem };

export function TemplatePicker({ items, onSelect }: PickerProps) {
  const [query, setQuery] = useState('');
  const [list, setList] = useState<List>('all');
  const [saved, setSaved] = useState(readLists);
  const [view, setView] = useState<View>({ kind: 'browse' });
  const [failed, setFailed] = useState(false);
  const opening = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const listButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLButtonElement>();
  const search = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const result = useMemo(() => {
    const rows =
      list === 'all'
        ? items
        : saved[list].flatMap((slug) => items.find((item) => item.slug === slug) ?? []);
    return searchTemplates(rows, query);
  }, [items, list, saved, query]);

  // Native lazy loading reaches several screens past the dialog. Keep the
  // first two rows native; request other thumbnails one row ahead of scrolling.
  useLayoutEffect(() => {
    const viewport = results.current;
    if (!viewport || typeof IntersectionObserver === 'undefined') return;
    const nearby = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting || target.hasAttribute('hidden')) continue;
          const image = target.querySelector('img');
          if (image) image.hidden = false;
          nearby.unobserve(target);
        }
      },
      { root: viewport, rootMargin: '320px 0px' },
    );
    // Observe the reserved layout box, not the image or its deferred content.
    const slots = viewport.querySelectorAll('.picker-slot');
    for (const slot of [...slots].slice(8)) {
      const image = slot.querySelector('img');
      if (!image || image.complete) continue;
      image.hidden = true;
      nearby.observe(slot);
    }
    return () => nearby.disconnect();
  }, [items]);

  // WebKit can ignore a scroll during the input event after preview focus
  // returns to a deep card. Reset the new ranking before its first paint.
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => results.current?.scrollTo(0, 0));
    return () => cancelAnimationFrame(frame);
  }, [query, list]);

  // Don't wait for intersection and native lazy loading on the top match.
  useLayoutEffect(() => {
    if (!query && list === 'all') return;
    const first = root.current?.querySelector<HTMLImageElement>('.picker-slot:not([hidden]) img');
    if (first?.hidden) {
      first.hidden = false;
      first.loading = 'eager';
    }
  }, [result]);

  function browse() {
    setView({ kind: 'browse' });
    setFailed(false);
  }

  useLayoutEffect(() => {
    if (view.kind === 'browse') {
      returnFocus.current?.focus();
      returnFocus.current = undefined;
      return;
    }
    const dialog = root.current?.closest('dialog');
    if (!dialog) return;
    root.current?.closest('.dialog-body')?.scrollTo(0, 0);
    back.current?.focus();
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        browse();
      }
    };
    dialog.addEventListener('keydown', escape);
    return () => dialog.removeEventListener('keydown', escape);
  }, [view]);

  // Wait for the modal to open on a cached visit; the first visit loads this
  // component after the modal has already taken focus.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const dialog = root.current?.closest('dialog');
      if (dialog?.open && dialog.querySelector('.dialog-header button') === document.activeElement)
        search.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  async function open(slug: string, customize = false) {
    if (opening.current) return;
    opening.current = true;
    setFailed(false);
    try {
      if (!(await onSelect(slug, customize))) setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      opening.current = false;
    }
  }
  function favorite(item: PickerItem) {
    toggleFavorite(item.slug);
    setSaved(readLists());
    if (list === 'favorites') listButton.current?.focus();
  }

  function renderCard(item: PickerItem) {
    const selected = saved.favorites.includes(item.slug);
    return (
      <article class="template-card" data-slug={item.slug}>
        <button
          class="picker-title"
          type="button"
          title={labels.open}
          onClick={() => open(item.slug)}
        >
          {item.name}
          <span class="sr-only"> — {labels.open}</span>
        </button>
        <button
          class="picker-thumbnail"
          type="button"
          aria-label={labels.preview(item.name)}
          onClick={(event) => {
            returnFocus.current = event.currentTarget;
            setView({ kind: 'preview', item });
          }}
        >
          <img
            src={item.image}
            srcSet={item.thumbnail + ' 1x'}
            alt=""
            width="480"
            height="270"
            loading="lazy"
            decoding="async"
          />
          <Icon name="fullscreen" size={16} />
        </button>
        <button
          class="icon-button picker-star"
          type="button"
          aria-label={labels.favorite(item.name)}
          aria-pressed={selected}
          onClick={() => favorite(item)}
        >
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill={selected ? 'currentColor' : 'none'}
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linejoin="round"
          >
            <path d="M12 2.5 15 9l7 .8-5.2 4.9 1.4 6.8L12 18l-6.2 3.5 1.4-6.8L2 9.8 9 9Z" />
          </svg>
        </button>
        <div class="picker-meta">
          <span>{item.difficulty}</span>
          {item.maturity !== 'stable' && <span class="template-card__badge">{item.maturity}</span>}
          {item.guided && <span class="template-card__badge">{labels.guided}</span>}
        </div>
        <p class="template-card__description">{item.question}</p>
        <p class="picker-tradeoff">{item.tradeoff}</p>
        <button type="button" class="button button--primary" onClick={() => open(item.slug)}>
          {labels.open}
        </button>
        {item.guided && (
          <button type="button" class="button" onClick={() => open(item.slug, true)}>
            {labels.customize}
          </button>
        )}
      </article>
    );
  }

  // Reuse the actual previews and controls while typing, including when a
  // cleared query restores the entire library. Only matching slots exchange
  // places so keyboard order follows rank without moving every hidden tile.
  const contents = useMemo(
    () => new Map(items.map((item) => [item, renderCard(item)])),
    [items, saved, list, onSelect],
  );
  const shown = result.alternative ? [result.alternative] : result.matches;
  const visible = new Set(shown);
  let rank = 0;

  return (
    <div class="template-picker" ref={root}>
      {failed && <p role="alert">{labels.chooseError}</p>}
      {view.kind === 'finder' && <Finder items={items} open={open} close={browse} />}
      {view.kind === 'preview' && (
        <div class="picker-preview">
          <button type="button" class="button button--quiet" ref={back} onClick={browse}>
            <Icon name="back" />
            {labels.return}
          </button>
          <h3>{view.item.name}</h3>
          <div class="picker-controls">
            <button
              type="button"
              class="button button--primary"
              onClick={() => open(view.item.slug)}
            >
              {labels.open}
            </button>
            {view.item.guided && (
              <button type="button" class="button" onClick={() => open(view.item.slug, true)}>
                {labels.customize}
              </button>
            )}
          </div>
          <p>{view.item.question}</p>
          <img width="960" height="540" alt={view.item.name} src={view.item.image} />
          <p>{view.item.tradeoff}</p>
        </div>
      )}
      <div class="picker-browser" hidden={view.kind !== 'browse'}>
        <div class="picker-controls picker-tools">
          <label class="search-field template-search">
            <span class="sr-only">{labels.search}</span>
            <Icon name="search" />
            <input
              class="text-input"
              ref={search}
              type="search"
              maxLength={TEMPLATE_QUERY_MAX_LENGTH}
              autoComplete="off"
              value={query}
              placeholder={labels.search}
              onInput={(event) => setQuery(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || event.isComposing || !result.matches.length) return;
                event.preventDefault();
                root.current
                  ?.querySelector<HTMLButtonElement>('.picker-slot:not([hidden]) .picker-thumbnail')
                  ?.focus();
              }}
            />
          </label>
          <button
            class="button button--primary picker-finder"
            type="button"
            onClick={(event) => {
              returnFocus.current = event.currentTarget;
              setView({ kind: 'finder' });
            }}
          >
            <Icon name="template" />
            {labels.finder}
          </button>
        </div>
        <div class="picker-results" ref={results}>
          <div class="picker-controls picker-lists">
            {lists.map((key) => (
              <button
                key={key}
                ref={list === key ? listButton : null}
                type="button"
                class="button button--quiet"
                aria-pressed={list === key}
                onClick={() => setList(key)}
              >
                {labels[key]}
              </button>
            ))}
            {list !== 'all' && saved[list].length > 0 && (
              <button
                class="button button--quiet picker-clear"
                type="button"
                onClick={() => {
                  clearList(list);
                  setSaved(readLists());
                  listButton.current?.focus();
                }}
              >
                {list === 'favorites' ? labels.clearFavorites : labels.clearRecent}
              </button>
            )}
          </div>
          <p class="picker-count" role="status">
            {result.correction && labels.correction(result.correction) + ' '}
            {result.matches.length
              ? labels.count(result.matches.length)
              : list === 'favorites' && !saved.favorites.length
                ? labels.emptyFavorites
                : list === 'recent' && !saved.recent.length
                  ? labels.emptyRecent
                  : labels.noMatches}
            {result.attempts && '. ' + attemptHint(result.attempts)}
          </p>
          {!result.matches.length && (
            <button
              type="button"
              class="button"
              onClick={() => {
                setQuery('');
                setList('all');
                search.current?.focus();
              }}
            >
              {labels.clearSearch}
            </button>
          )}
          {result.alternative && <p>{labels.alternative}</p>}
          <div class="template-grid" data-single={shown.length === 1 || undefined}>
            {items.map((item) => {
              const hidden = !visible.has(item);
              const entry = hidden ? item : (shown[rank++] ?? item);
              return (
                <div key={entry.slug} hidden={hidden} class="picker-slot">
                  {contents.get(entry)}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
