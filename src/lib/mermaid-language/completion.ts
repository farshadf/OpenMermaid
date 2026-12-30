import type { Completion, CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import { snippetCompletion } from '@codemirror/autocomplete';

import type { MermaidDiagramCatalogEntry } from './catalog';
import { mermaidDirectiveKeywords } from './directives';

const directives = new Set(
  [...mermaidDirectiveKeywords, 'graph', 'stateDiagram'].map((name) => name.toLowerCase()),
);

declare const __MERMAID_SNIPPETS__: readonly Omit<
  MermaidDiagramCatalogEntry,
  'description' | 'slug'
>[];

const accessible: readonly Completion[] = [
  { label: 'accTitle', type: 'keyword', detail: 'Accessible title', apply: 'accTitle: ' },
  { label: 'accDescr', type: 'keyword', detail: 'Accessible description', apply: 'accDescr: ' },
];

const snippet = (label: string, detail: string, source: string) => ({
  ...snippetCompletion(source, { label, detail, type: 'snippet', boost: 5 }),
  source,
});

const flow = [
  snippet('connect', 'Connect two steps', '${A}[${Start}] --> ${B}[${Finish}]'),
  snippet('decision', 'Branch on a question', '${A}{${Ready?}} -->|Yes| ${B}\n${A} -->|No| ${C}'),
  snippet('subgraph', 'Group related steps', 'subgraph ${Group}\n\t${A} --> ${B}\nend'),
  { label: 'direction', apply: 'direction LR', type: 'keyword' },
  { label: 'end', type: 'keyword' },
  { label: 'classDef', type: 'keyword' },
  { label: 'style', type: 'keyword' },
];
const sequence = [
  snippet('participant', 'Name a participant', 'participant ${API} as ${Service}'),
  snippet('actor', 'Add a person', 'actor ${User}'),
  snippet('message', 'Send a request', '${User}->>${API}: ${Request}'),
  snippet('reply', 'Return a response', '${API}-->>${User}: ${Response}'),
  snippet('loop', 'Repeat a message', 'loop ${Retry}\n\t${User}->>${API}: ${Request}\nend'),
  { label: 'end', type: 'keyword' },
];
const byType: ReadonlyMap<string, readonly Completion[]> = new Map<string, readonly Completion[]>([
  ['flowchart', flow],
  ['graph', flow],
  ['sequencediagram', sequence],
  [
    'gantt',
    [
      snippet('section', 'Group tasks', 'section ${Planning}'),
      snippet('task', 'Schedule a task', '${Draft} :${draft}, ${2026-01-01}, ${3d}'),
    ],
  ],
  [
    'classdiagram',
    [snippet('class', 'Define a class', 'class ${Account} {\n\t+${String} ${name}\n}')],
  ],
  [
    'erdiagram',
    [snippet('relationship', 'One to many', '${CUSTOMER} ||--o{ ${ORDER} : ${places}')],
  ],
  ['statediagram-v2', [snippet('transition', 'Change state', '${Idle} --> ${Active} : ${start}')]],
  ['pie', [snippet('slice', 'Add a value', '"${Category}" : ${2:10}')]],
  ['timeline', [snippet('event', 'Add a milestone', '${2026} : ${Launch}')]],
]);

const diagramCompletions: readonly Completion[] = __MERMAID_SNIPPETS__.map((diagram) =>
  snippetCompletion(diagram.source, {
    label: diagram.id.endsWith('-recipe') ? diagram.id : diagram.directive,
    displayLabel: diagram.label,
    detail: `${diagram.stability} diagram starter`,
    type: 'keyword',
  }),
);

export const mermaidCompletionCatalog = [...diagramCompletions, ...accessible];

export function mermaidCompletionSource(context: CompletionContext): CompletionResult | null {
  const word = context.matchBefore(/[\w-]*/);
  if (word === null || (word.from === word.to && !context.explicit)) {
    return null;
  }

  const { doc } = context.state;
  const line = doc.lineAt(context.pos);
  const prefix = line.text.slice(0, word.from - line.from).trim();
  if (line.text.trimStart().startsWith('%%') || (!context.explicit && prefix)) return null;
  const frontmatter = /^\s*---[ \t]*\n[\s\S]*?\n---[ \t]*\n/u.exec(doc.toString())?.[0].length ?? 0;
  if (line.from < frontmatter) return null;
  const header = /^[ \t]*([\w-]+)/mu.exec(doc.sliceString(frontmatter, line.to));
  const directive = header?.[1]?.toLowerCase() ?? '';
  const first = !header || header.index + frontmatter >= line.from;
  if (first && /^(?:flowchart|graph)$/iu.test(prefix) && !word.text) {
    return {
      from: word.from,
      options: [
        { label: 'LR', detail: 'Left to right' },
        { label: 'TD', detail: 'Top to bottom' },
        { label: 'RL', detail: 'Right to left' },
        { label: 'BT', detail: 'Bottom to top' },
      ],
    };
  }
  const body = [...(byType.get(directive) ?? []), ...accessible];
  if (
    context.explicit &&
    directives.has(directive) &&
    line.text.trim() &&
    (prefix ||
      first ||
      line.to !== context.pos ||
      !body.some((item) => item.label.startsWith(word.text)))
  ) {
    // Offer a new statement without changing the document just to open the menu.
    const indent = first ? '\t' : '';
    return {
      from: context.pos,
      filter: false,
      options: body.map((option) => {
        const source =
          'source' in option && typeof option.source === 'string'
            ? option.source
            : typeof option.apply === 'string'
              ? option.apply
              : option.label;
        const insert = snippetCompletion(
          '\n' +
            source
              .split('\n')
              .map((part) => indent + part)
              .join('\n'),
          option,
        );
        return {
          ...insert,
          apply(view, completion) {
            if (typeof insert.apply === 'function')
              insert.apply(view, completion, line.to, line.to);
          },
        };
      }),
    };
  }
  if (prefix) return null;
  return {
    from: word.from,
    options: first ? mermaidCompletionCatalog : body,
    validFor: /^[\w-]*$/,
  };
}
