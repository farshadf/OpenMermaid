import type { DiagramTemplate } from '../../data/templates.ts';
import type { FinderItem } from './finder';
import { normalizeCatalogueText, type SearchItem } from './search.ts';

const directives: Readonly<Record<string, readonly string[]>> = {
  flowchart: ['graph', 'flowchart-elk'],
  class: ['classDiagram-v2'],
  state: ['stateDiagram'],
  sankey: ['sankey-beta'],
  xychart: ['xychart-beta'],
  block: ['block-beta'],
  packet: ['packet-beta'],
  c4: ['C4Container', 'C4Component', 'C4Dynamic', 'C4Deployment'],
};

export type DiscoveryItem = SearchItem &
  Omit<FinderItem, 'image'> & {
    industryIds: readonly string[];
    collectionIds: readonly string[];
    publishedOn?: string;
  };

// Build only: identical terms for static cards and the deferred editor picker.
export function describeTemplate(template: DiagramTemplate): DiscoveryItem {
  const {
    slug,
    name,
    familyId,
    objectiveIds,
    scenarioIds,
    focusIds,
    difficulty,
    maturity,
    recommendedRank,
    question,
    tradeoff,
    industryIds,
    collectionIds,
    publishedOn,
  } = template;
  const directive = template.source.trimStart().split(/\s/u, 1)[0] ?? '';
  const aliases = [...new Set([...template.aliases, ...(directives[familyId] ?? [])])];
  // Only the name, directive and aliases can match a whole phrase. Ship the
  // remaining words once, in first-seen order for stable spelling suggestions.
  const known = new Set(normalizeCatalogueText([name, directive, ...aliases].join(' ')).split(' '));
  const extra = normalizeCatalogueText(
    [
      template.diagramType,
      template.summary,
      question,
      ...template.keywords,
      maturity,
      template.kind,
    ].join(' '),
  );
  const words = new Set(extra.split(' '));
  return {
    slug,
    name,
    question,
    tradeoff,
    familyId,
    objectiveIds,
    scenarioIds,
    focusIds,
    difficulty,
    maturity,
    recommendedRank,
    industryIds,
    collectionIds,
    directive,
    aliases,
    guided: template.customizerId !== undefined,
    ...(publishedOn ? { publishedOn } : {}),
    searchText: [...words].filter((word) => !known.has(word)).join(' '),
  };
}
