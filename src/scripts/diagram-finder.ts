import { finderCopy as copy } from '../data/finder-prompts';
import { familyLabels, difficultyLabels } from '../data/template-taxonomy';
import {
  answerLabel,
  nextPrompt,
  recommend,
  type Answer,
  type FinderItem,
} from '../lib/templates/finder';
import '../styles/diagram-finder.css';

const families: Readonly<Record<string, string>> = familyLabels;
const levels: Readonly<Record<string, string>> = difficultyLabels;

interface FinderActions {
  close: () => void;
  open: (slug: string, customize: boolean) => void;
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, label = '') {
  const node = document.createElement(tag);
  node.textContent = label;
  return node;
}

function button(label: string, run: () => void, style = '') {
  const action = element('button', label);
  action.type = 'button';
  action.className = style;
  action.addEventListener('click', run);
  return action;
}

function picture(item: FinderItem) {
  const img = element('img');
  img.alt = '';
  img.width = 480;
  img.height = 270;
  img.decoding = 'async';
  if (item.thumbnail) img.srcset = item.thumbnail + ' 1x';
  img.src = item.image;
  return img;
}

function example(item: FinderItem, card: HTMLElement, grid: HTMLElement, heading: HTMLElement) {
  const image = picture(item);
  const originalHeading = heading.textContent;
  const label = element('span', copy.enlarge);
  const preview = button('', toggle, 'finder-preview');
  preview.setAttribute('aria-expanded', 'false');
  preview.append(image, label);
  function toggle() {
    const expanded = card.classList.toggle('finder-expanded');
    for (const sibling of grid.children) {
      if (sibling instanceof HTMLElement && sibling !== card) sibling.hidden = expanded;
    }
    preview.setAttribute('aria-expanded', String(expanded));
    heading.textContent = expanded ? copy.preview : originalHeading;
    if (expanded) heading.removeAttribute('aria-describedby');
    else heading.setAttribute('aria-describedby', 'finder-result-count');
    if (expanded) image.removeAttribute('srcset');
    else if (item.thumbnail) image.srcset = item.thumbnail + ' 1x';
    label.textContent = expanded ? copy.shrink : copy.enlarge;
    // Keep the same button mounted so keyboard focus survives both layouts.
    preview.focus({ preventScroll: true });
    card.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  return preview;
}

export function mountFinder(
  root: HTMLElement,
  items: readonly FinderItem[],
  actions: FinderActions,
): () => void {
  const panel = element('section');
  panel.className = 'diagram-finder';
  panel.setAttribute('aria-label', copy.title);
  panel.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    const expanded = panel.querySelector<HTMLButtonElement>('.finder-expanded .finder-preview');
    if (expanded) {
      event.preventDefault();
      expanded.click();
    }
  });
  root.replaceChildren(panel);
  const answers: Answer[] = [];
  let finished = false;
  let pair: FinderItem | undefined;

  function render() {
    const prompt = finished ? undefined : nextPrompt(items, answers);
    const header = element('header');
    const heading = element('h2');
    heading.tabIndex = -1;
    const nav = element('div');
    nav.className = 'finder-actions';
    const body = element('div');
    panel.replaceChildren(header);
    if (answers.length) {
      const trail = element('div');
      trail.className = 'finder-answers';
      trail.setAttribute('role', 'group');
      trail.setAttribute('aria-label', copy.answers);
      answers.forEach((answer, index) => {
        const label = answerLabel(answer, answers) ?? copy.skipped;
        const edit = button(label, () => {
          answers.length = index;
          finished = false;
          pair = undefined;
          render();
        });
        edit.setAttribute('aria-label', copy.edit(index + 1, label));
        trail.append(edit);
      });
      panel.append(trail);
    }
    panel.append(body);
    if (pair) {
      nav.append(
        button(copy.all, () => {
          pair = undefined;
          render();
        }),
      );
    } else if (finished || answers.length) {
      nav.append(
        button(copy.back, () => {
          if (!finished) answers.pop();
          finished = false;
          render();
        }),
      );
    }
    if (finished || answers.length) {
      nav.append(
        button(copy.restart, () => {
          answers.length = 0;
          finished = false;
          pair = undefined;
          render();
        }),
      );
    }
    nav.append(button(copy.browse, actions.close));
    header.append(heading, nav);

    if (prompt) {
      heading.append(element('small', copy.step(answers.length + 1)), prompt.question);
      const choose = (id: string | null) => {
        answers.push({ dimension: prompt.dimension, id });
        render();
      };
      const options = element('div');
      options.className = 'finder-options';
      for (const { id, label, example } of prompt.choices) {
        const choice = button(label, () => choose(id));
        choice.prepend(picture(example));
        options.append(choice);
      }
      const footer = element('div');
      footer.className = 'finder-actions';
      const show = () => {
        finished = true;
        render();
      };
      footer.append(
        button(copy.unsure, show),
        button(copy.skip, () => choose(null)),
        button(copy.matches, show, 'finder-primary'),
      );
      body.append(options, footer);
    } else {
      const { best, results } = recommend(items, answers);
      heading.textContent = pair
        ? copy.comparison
        : results.length
          ? best
            ? copy.best
            : copy.startingPoints
          : copy.none;
      body.className = 'finder-results';
      results.forEach(({ item, reason }, index) => {
        if (pair && index > 0 && pair !== item) return;
        const card = element('article');
        card.setAttribute('aria-label', item.name);
        const title = element('h3', item.name);
        const family = element('small', families[item.familyId] ?? item.familyId);
        const meta = element(
          'small',
          `${levels[item.difficulty] ?? item.difficulty} · ${item.maturity} ${copy.syntax}`,
        );
        meta.className = 'finder-meta';
        const row = element('div');
        row.className = 'finder-actions';
        row.append(button(copy.open, () => actions.open(item.slug, false), 'finder-primary'));
        if (item.guided) row.append(button(copy.guided, () => actions.open(item.slug, true)));
        if (index > 0 && !pair && results.length > 2) {
          row.append(
            button(copy.compare, () => {
              pair = item;
              render();
            }),
          );
        }
        if (best) {
          family.prepend((index ? copy.more : copy.best) + ' · ');
          if (!index) card.className = 'finder-best';
        }
        card.append(
          family,
          title,
          meta,
          example(item, card, body, heading),
          row,
          element('strong', item.question),
        );
        if (reason) card.append(element('p', copy.reason + ': ' + reason));
        card.append(element('p', item.tradeoff));
        body.append(card);
      });
      const count = element('small', copy.count(body.childElementCount));
      count.id = 'finder-result-count';
      heading.setAttribute('aria-describedby', count.id);
      heading.after(count);
      header.classList.add('finder-result-header');
    }
    heading.focus();
  }

  render();
  return () => panel.remove();
}
