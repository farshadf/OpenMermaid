import type { DiagramTemplate } from '../../data/templates.ts';
import type { FinderItem } from './finder';
import type { SearchItem } from './search';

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
    familyId: string;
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
    // The index already includes the name, directive and aliases separately.
    searchText: [
      template.diagramType,
      template.summary,
      question,
      ...template.keywords,
      maturity,
      template.kind,
    ].join(' '),
  };
}
