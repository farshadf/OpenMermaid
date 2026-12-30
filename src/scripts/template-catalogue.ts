import { attemptHint, TEMPLATE_QUERY_MAX_LENGTH } from '../lib/templates/search.ts';
import {
  defaultCatalogueState,
  selectCatalogueItems,
  extraFacets,
  catalogueCategories,
  catalogueKinds,
  catalogueMaturities,
  parseCatalogueState,
  resultGrouping,
  validateTemplateUsageSnapshot,
  writeCatalogueState,
  type CatalogueItem,
  type CatalogueState,
} from '../lib/templates/catalogue.ts';
import { TEMPLATE_USAGE_COUNTS_EVENT } from '../lib/templates/usage-event.ts';

import type { FinderItem } from '../lib/templates/finder.ts';

interface CatalogueCard
  extends CatalogueItem, Omit<FinderItem, 'maturity' | 'slug' | 'name' | 'recommendedRank'> {
  element: HTMLElement;
  usageElement: HTMLElement;
}

interface CatalogueWindow extends Window {
  __openMermaidTemplateUsageCountsV1?: unknown;
}

const usageFormatter = new Intl.NumberFormat('en');

function requiredElement<T extends Element>(
  parent: ParentNode,
  selector: string,
  constructor: abstract new (...arguments_: never[]) => T,
): T {
  const element = parent.querySelector(selector);
  if (!(element instanceof constructor)) throw new Error(`Missing catalogue element: ${selector}`);
  return element;
}

function stringData(element: HTMLElement, key: string): string {
  const value = element.dataset[key];
  if (value === undefined) throw new Error(`Missing catalogue card data: ${key}`);
  return value;
}

function allowedData<T extends string>(
  element: HTMLElement,
  key: string,
  allowed: readonly T[],
): T {
  const value = allowed.find((item) => item === element.dataset[key]);
  if (!value) throw new Error('Unknown catalogue facet: ' + key);
  return value;
}

// Keep the existing order when narrowing a search. Detaching the whole grid
// discards layout for every thumbnail, even if the same cards still match.
function reconcileChildren(parent: HTMLElement, ordered: HTMLElement[]): void {
  if (!parent.firstElementChild) {
    parent.append(...ordered);
    return;
  }
  const keep = new Set<Element>(ordered);
  let child: Element | null = parent.firstElementChild;
  while (child) {
    const next: Element | null = child.nextElementSibling;
    if (!keep.has(child)) child.remove();
    child = next;
  }
  let cursor: Element | null = parent.firstElementChild;
  for (const child of ordered) {
    if (cursor === child) cursor = child.nextElementSibling;
    else parent.insertBefore(child, cursor);
  }
}

function initializeCatalogue(root: HTMLElement): void {
  const form = requiredElement(root, '[data-template-controls]', HTMLFormElement);
  const results = requiredElement(root, '[data-template-results]', HTMLElement);
  const resultStatus = requiredElement(root, '#template-results', HTMLElement);
  const noResults = requiredElement(root, '[data-no-results]', HTMLElement);
  const sortSelect = requiredElement(form, '[data-template-sort]', HTMLSelectElement);
  const usageNote = requiredElement(root, '[data-template-usage-note]', HTMLElement);
  const usageDate = requiredElement(usageNote, '[data-template-usage-date]', HTMLElement);
  const cardElements = [...root.querySelectorAll<HTMLElement>('[data-template-card]')];
  const search = requiredElement(form, '#template-query', HTMLInputElement);
  const chips = requiredElement(form, '[data-active-filters]', HTMLElement);
  const suggestion = requiredElement(root, '[data-correction]', HTMLElement);
  const alternative = requiredElement(root, '[data-alternative]', HTMLElement);
  const boxes = [...form.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
  const choices = Object.fromEntries(
    extraFacets.map((name) => [
      name,
      boxes.filter((box) => box.name === name).map((box) => box.value),
    ]),
  );
  const cards: CatalogueCard[] = cardElements.map((element) => {
    const image = requiredElement(element, 'img', HTMLImageElement);
    const objectiveIds = stringData(element, 'objectives').split(' ');
    const difficulty = stringData(element, 'difficulty');
    const familyId = stringData(element, 'family');
    const guided = element.dataset.guided === 'true';
    return {
      element,
      slug: stringData(element, 'slug'),
      name: stringData(element, 'name'),
      searchText: stringData(element, 'search'),
      category: allowedData(element, 'category', catalogueCategories),
      maturity: allowedData(element, 'maturity', catalogueMaturities),
      kind: allowedData(element, 'kind', catalogueKinds),
      directive: stringData(element, 'directive'),
      aliases: stringData(element, 'aliases').split('|').filter(Boolean),
      question: requiredElement(element, '[data-question]', HTMLElement).textContent,
      image: image.src,
      thumbnail: image.srcset.split(' ')[0] ?? image.src,
      tradeoff: stringData(element, 'tradeoff'),
      objectiveIds,
      scenarioIds: stringData(element, 'scenarios').split(' '),
      focusIds: stringData(element, 'focus').split(' '),
      guided,
      familyId,
      difficulty,
      ...(element.dataset.published && { publishedOn: element.dataset.published }),
      facets: {
        objective: objectiveIds,
        guided: guided ? ['yes'] : [],
        difficulty: [difficulty],
        family: [familyId],
        collection: stringData(element, 'collections').split(' '),
        industry: stringData(element, 'industries').split(' '),
      },
      recommendedRank: Number(stringData(element, 'rank')),
      usageElement: requiredElement(element, '[data-template-usage]', HTMLElement),
    };
  });
  const knownSlugs = new Set(cards.map((card) => card.slug));
  // Native lazy loading can fetch several screens of images for each transient
  // result set. Keep the first rows native and reveal other images one row
  // ahead of scrolling. Observe the reserved card box, never the hidden image.
  if (typeof IntersectionObserver !== 'undefined') {
    const nearby = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          requiredElement(target, 'img', HTMLImageElement).hidden = false;
          nearby.unobserve(target);
        }
      },
      { rootMargin: '360px 0px' },
    );
    for (const element of cardElements.slice(8)) {
      const image = requiredElement(element, 'img', HTMLImageElement);
      if (image.complete) continue;
      nearby.observe(element);
      image.hidden = true;
    }
  }
  let usageAvailable = false;
  let usePopularWhenAvailable = false;

  const stateFromForm = (): CatalogueState => {
    const parameters = new URLSearchParams();
    for (const [name, value] of new FormData(form)) {
      if (typeof value === 'string') parameters.append(name, value);
    }
    parameters.set('q', search.value);
    return parseCatalogueState(parameters, choices);
  };

  const applyStateToForm = (requestedState: CatalogueState): CatalogueState => {
    const state =
      requestedState.sort === 'popular' && !usageAvailable
        ? { ...requestedState, sort: defaultCatalogueState.sort }
        : requestedState;
    search.value = state.query;
    const filters = writeCatalogueState(new URL(location.href), state).searchParams;
    for (const box of boxes) box.checked = filters.getAll(box.name).includes(box.value);
    requiredElement(form, 'select[name="sort"]', HTMLSelectElement).value = state.sort;
    requiredElement(form, 'select[name="group"]', HTMLSelectElement).value = state.group;
    return state;
  };

  const labelText = (box: HTMLInputElement) => box.nextElementSibling?.textContent ?? box.value;
  const renderChips = () => {
    const selected = boxes.filter((box) => box.checked);
    if (!selected.length && !chips.firstChild) return;
    const buttons = selected.map((box) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'button-secondary';
      const label = labelText(box);
      button.textContent = label + ' ×';
      button.setAttribute('aria-label', 'Remove ' + label);
      button.addEventListener('click', () => {
        box.checked = false;
        search.focus();
        renderFromForm();
      });
      return button;
    });
    chips.replaceChildren(...buttons);
  };

  const render = (state: CatalogueState, updateUrl: boolean): void => {
    const {
      matches: visibleCards,
      correction,
      attempts,
      alternative: fallback,
    } = selectCatalogueItems(cards, state);
    suggestion.toggleAttribute('hidden', !correction);
    suggestion.textContent = correction ? 'Showing results for “' + correction + '”.' : '';
    alternative.toggleAttribute('hidden', !fallback);
    if (fallback) {
      const link = document.createElement('a');
      link.href = '/templates/' + fallback.slug + '/';
      link.textContent = fallback.name;
      alternative.replaceChildren('A related starting point: ', link);
    }
    if (!chips.contains(document.activeElement)) renderChips();
    // Reparenting cards drops keyboard focus when late aggregate counts arrive.
    const focused = results.contains(document.activeElement) ? document.activeElement : null;
    const sections: HTMLElement[] = [];
    const previous = new Map(
      [...results.querySelectorAll<HTMLElement>('[data-template-group]')].map((section) => [
        section.dataset.templateGroup,
        section,
      ]),
    );

    const grouping = resultGrouping(state);
    const groups =
      grouping === 'none'
        ? [{ value: 'all', label: state.query ? 'Search results' : 'All templates' }]
        : boxes
            .filter((box) => box.name === grouping)
            .map((box) => ({ value: box.value, label: labelText(box) }));
    for (const { value: groupValue, label } of groups) {
      const groupCards = visibleCards.filter(
        (card) => grouping === 'none' || card[grouping] === groupValue,
      );
      if (groupCards.length === 0) continue;

      // Keep the first grid mounted when switching between categories and
      // ranked matches. Cards still in the first group can retain their layout.
      const first = results.firstElementChild;
      const reuseFirst =
        !sections.length &&
        first instanceof HTMLElement &&
        (groupValue === 'all' || first.dataset.templateGroup === 'all');
      const section =
        previous.get(groupValue) ?? (reuseFirst ? first : document.createElement('section'));
      if (section.dataset.templateGroup !== groupValue) section.dataset.templateGroup = groupValue;
      if (!section.hasChildNodes()) {
        section.className = 'catalogue-group';
        const row = document.createElement('div');
        row.className = 'catalogue-group__heading';
        row.append(document.createElement('h2'), document.createElement('span'));
        const grid = document.createElement('div');
        grid.className = 'catalogue-grid';
        section.append(row, grid);
      }
      const heading = requiredElement(section, 'h2', HTMLElement);
      const count = requiredElement(section, '.catalogue-group__heading span', HTMLElement);
      if (heading.textContent !== label) heading.textContent = label;
      if (count.textContent !== String(groupCards.length))
        count.textContent = String(groupCards.length);
      const grid = requiredElement(section, '.catalogue-grid', HTMLElement);
      reconcileChildren(
        grid,
        groupCards.map((card) => card.element),
      );
      sections.push(section);
    }

    reconcileChildren(results, sections);
    // The leading search result is known before the observer's next frame.
    if (state.query) {
      const first = results.querySelector<HTMLImageElement>('[data-template-card] img');
      if (first?.hidden) {
        first.hidden = false;
        first.loading = 'eager';
      }
    }
    results.toggleAttribute('hidden', visibleCards.length === 0);
    noResults.toggleAttribute('hidden', visibleCards.length !== 0);
    if (focused instanceof HTMLElement) {
      if (focused.isConnected) focused.focus();
      else search.focus();
    }
    const hasCriteria =
      state.query.length > 0 ||
      state.categories.length > 0 ||
      state.maturities.length > 0 ||
      state.kinds.length > 0 ||
      Object.keys(state.facets).length > 0;
    resultStatus.textContent = hasCriteria
      ? `${String(visibleCards.length)} of ${String(cards.length)} templates match.`
      : `Showing all ${String(cards.length)} templates.`;
    if (attempts) resultStatus.append(' ' + attemptHint(attempts));

    const stateIsDefault =
      !hasCriteria &&
      state.sort === defaultCatalogueState.sort &&
      state.group === defaultCatalogueState.group;
    for (const button of root.querySelectorAll<HTMLButtonElement>('[data-template-clear]')) {
      if (button.disabled !== stateIsDefault) button.disabled = stateIsDefault;
    }

    if (updateUrl) {
      const nextUrl = writeCatalogueState(new URL(window.location.href), state);
      if (nextUrl.href !== location.href)
        window.history.replaceState(
          null,
          '',
          `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`,
        );
    }
  };

  const renderFromForm = (): void => {
    render(stateFromForm(), true);
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    renderFromForm();
    // Skip the filter controls on explicit submission, never while typing.
    if (document.activeElement === search && !results.hidden)
      results.querySelector<HTMLAnchorElement>('[data-preview]')?.focus();
  });
  sortSelect.addEventListener('change', () => {
    usePopularWhenAvailable = false;
  });
  search.addEventListener('input', renderFromForm);
  form.addEventListener('change', (event) => {
    // Blurring search fires change between pointerdown and click. Reparenting
    // the results here would discard the first click on a matching card.
    if (event.target !== search) renderFromForm();
  });

  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-template-clear]')) {
    button.addEventListener('click', () => {
      usePopularWhenAvailable = false;
      const state = applyStateToForm(defaultCatalogueState);
      render(state, true);
      search.focus();
    });
  }

  window.addEventListener('popstate', () => {
    const requestedState = parseCatalogueState(new URL(window.location.href).searchParams, choices);
    usePopularWhenAvailable = requestedState.sort === 'popular' && !usageAvailable;
    const state = applyStateToForm(requestedState);
    render(state, requestedState.sort === 'popular' && state.sort !== 'popular');
  });

  const applyUsageSnapshot = (value: unknown): void => {
    const snapshot = validateTemplateUsageSnapshot(value, knownSlugs);
    if (snapshot === undefined) return;

    usageAvailable = true;
    for (const card of cards) {
      const count = snapshot.counts[card.slug];
      if (count === undefined) delete card.usageCount;
      else card.usageCount = count;
      card.usageElement.hidden = count === undefined;
      card.usageElement.textContent =
        count === undefined ? '' : `${usageFormatter.format(count)}+ reported uses`;
    }
    if (!sortSelect.querySelector('option[value="popular"]')) {
      const option = document.createElement('option');
      option.value = 'popular';
      option.textContent = 'Most reported';
      sortSelect.append(option);
    }
    const generatedDate = new Date(snapshot.generatedAt);
    usageDate.textContent = ` Snapshot generated ${generatedDate.toLocaleDateString('en', { dateStyle: 'medium' })}.`;
    usageNote.hidden = false;
    const currentState = stateFromForm();
    const nextState = usePopularWhenAvailable
      ? { ...currentState, sort: 'popular' as const }
      : currentState;
    usePopularWhenAvailable = false;
    sortSelect.value = nextState.sort;
    if (currentState.sort !== nextState.sort || nextState.sort === 'popular')
      render(nextState, true);
  };

  const usageEventListener = (event: Event): void => {
    if (event instanceof CustomEvent) applyUsageSnapshot(event.detail);
  };
  window.addEventListener(TEMPLATE_USAGE_COUNTS_EVENT, usageEventListener);
  document.addEventListener(TEMPLATE_USAGE_COUNTS_EVENT, usageEventListener);

  const preview = requiredElement(root, '.catalogue-preview', HTMLDialogElement);
  const openLink = requiredElement(preview, '[data-edit-example]', HTMLAnchorElement);
  const customizeLink = requiredElement(preview, '[data-customize-example]', HTMLAnchorElement);
  const editor = new URL(openLink.href);
  function destination(slug: string, customize: boolean) {
    const url = new URL(editor);
    url.searchParams.set(customize ? 'customize' : 'template', slug);
    return url.href;
  }
  requiredElement(preview, 'button', HTMLButtonElement).addEventListener('click', () =>
    preview.close(),
  );
  for (const card of cards) {
    const link = requiredElement(card.element, '[data-preview]', HTMLAnchorElement);
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const image = new Image();
      image.alt = '';
      image.src = card.image;
      requiredElement(preview, '[data-preview-image]', HTMLElement).replaceChildren(image);
      requiredElement(preview, '#preview-heading', HTMLElement).textContent = card.name;
      requiredElement(preview, '[data-description]', HTMLElement).textContent = requiredElement(
        card.element,
        '.match-description',
        HTMLElement,
      ).textContent;
      requiredElement(preview, '[data-view-example]', HTMLAnchorElement).href =
        '/templates/' + card.slug + '/';
      openLink.href = destination(card.slug, false);
      customizeLink.hidden = !card.guided;
      if (card.guided) customizeLink.href = destination(card.slug, true);
      preview.showModal();
      preview.scrollTop = 0;
    });
  }

  const finder = requiredElement(root, '#finder-view', HTMLElement);
  const error = requiredElement(root, '#finder-error', HTMLElement);
  const browser = requiredElement(root, '[data-browser]', HTMLElement);
  const trigger = requiredElement(root, '[data-open-finder]', HTMLButtonElement);
  let unmount: (() => void) | undefined;
  function closeFinder(opener: HTMLButtonElement) {
    unmount?.();
    unmount = undefined;
    finder.replaceChildren();
    finder.hidden = true;
    browser.hidden = false;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.hidden = false;
    opener.focus();
    if (document.activeElement !== opener) trigger.focus();
  }
  async function showFinder(opener = trigger) {
    if (unmount || trigger.disabled) return;
    trigger.disabled = true;
    error.hidden = true;
    try {
      const { mountFinder } = await import('./diagram-finder');
      finder.hidden = false;
      browser.hidden = true;
      trigger.setAttribute('aria-expanded', 'true');
      trigger.hidden = true;
      unmount = mountFinder(finder, cards, {
        close: () => closeFinder(opener),
        open: (slug, customize) => {
          if (knownSlugs.has(slug)) location.assign(destination(slug, customize));
        },
      });
    } catch {
      trigger.disabled = false;
      closeFinder(opener);
      error.hidden = false;
    } finally {
      trigger.disabled = false;
    }
  }
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-open-finder]')) {
    button.addEventListener('click', () => void showFinder(button));
  }
  search.disabled = false;
  const requestedInitialState = parseCatalogueState(
    new URL(window.location.href).searchParams,
    choices,
  );
  const fromHome = location.hash === '#task-search';
  if (fromHome) {
    history.replaceState(null, '', location.pathname + location.search);
    try {
      const key = 'openmermaid:task-search';
      const phrase = sessionStorage.getItem(key);
      sessionStorage.removeItem(key);
      if (phrase) requestedInitialState.query = phrase.slice(0, TEMPLATE_QUERY_MAX_LENGTH);
    } catch {
      // The catalogue remains usable if the tab loses storage access.
    }
  }
  usePopularWhenAvailable = requestedInitialState.sort === 'popular';
  const initialState = applyStateToForm(requestedInitialState);
  render(initialState, true);
  applyUsageSnapshot((window as CatalogueWindow).__openMermaidTemplateUsageCountsV1);
  if (location.hash === '#finder') {
    history.replaceState(null, '', location.pathname + location.search);
    void showFinder();
  } else if (fromHome || location.hash === '#template-query') {
    if (fromHome && search.value) {
      resultStatus.tabIndex = -1;
      resultStatus.focus({ preventScroll: true });
    } else search.focus({ preventScroll: true });
    // On entry the results are already interactive. Do not animate them under the pointer.
    form.scrollIntoView({ behavior: 'instant' });
  }
}

const root = document.querySelector('[data-template-catalogue]');
if (root instanceof HTMLElement) initializeCatalogue(root);
