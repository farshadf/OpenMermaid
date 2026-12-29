import { finderCopy as copy } from '../data/finder-prompts';
import { nextPrompt, recommend, type Answer, type FinderItem } from '../lib/templates/finder';
import '../styles/diagram-finder.css';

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

function example(item: FinderItem) {
  const image = picture(item);
  const preview = button(
    '',
    () => {
      const expanded = preview.getAttribute('aria-expanded') !== 'true';
      preview.setAttribute('aria-expanded', String(expanded));
      if (expanded) image.removeAttribute('srcset');
      else if (item.thumbnail) image.srcset = item.thumbnail + ' 1x';
      preview.lastElementChild?.replaceChildren(expanded ? copy.shrink : copy.enlarge);
      preview.closest('article')?.classList.toggle('finder-expanded', expanded);
    },
    'finder-preview',
  );
  preview.setAttribute('aria-expanded', 'false');
  preview.append(image, element('span', copy.enlarge));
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
    panel.replaceChildren(header, body);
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
      heading.textContent = results.length ? (best ? copy.best : copy.startingPoints) : copy.none;
      body.className = 'finder-results';
      results.forEach(({ item, reason }, index) => {
        if (pair && index > 0 && pair !== item) return;
        const card = element('article');
        const title = element('h3', item.name);
        const meta = element('small', `${item.difficulty} · ${item.maturity} ${copy.syntax}`);
        const row = element('div');
        row.className = 'finder-actions';
        if (item.guided)
          row.append(button(copy.guided, () => actions.open(item.slug, true), 'finder-primary'));
        row.append(button(copy.open, () => actions.open(item.slug, false)));
        if (index > 0 && !pair && results.length > 2) {
          row.append(
            button(copy.compare, () => {
              pair = item;
              render();
            }),
          );
        }
        if (index > 0 && best) card.append(element('small', copy.more));
        card.append(title, meta, example(item), element('strong', item.question));
        if (reason) card.append(element('p', copy.reason + ': ' + reason));
        card.append(element('p', item.tradeoff), row);
        body.append(card);
      });
    }
    heading.focus();
  }

  render();
  return () => panel.remove();
}
