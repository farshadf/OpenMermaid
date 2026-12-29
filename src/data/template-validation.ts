import { DEFAULT_MERMAID_SOURCE } from './default-source.ts';
import type { DiagramGuide } from './guides.ts';
import type { DiagramTemplate } from './templates.ts';
import {
  objectiveLabels,
  scenarioLabels,
  focusLabels,
  difficultyLabels,
  familyLabels,
  industryLabels,
  collectionLabels,
  customizerVersions,
} from './template-taxonomy.ts';

function requireTags(slug: string, tags: readonly string[], labels: object) {
  if (tags.length === 0 || new Set(tags).size !== tags.length) {
    throw new Error(`Missing or duplicate tags on ${slug}`);
  }
  for (const tag of tags) {
    if (!Object.hasOwn(labels, tag)) throw new Error(`Unknown tag ${tag} on ${slug}`);
  }
}

function canonicalQuestion(question: string) {
  return question
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}

// Build-only. Keep source text, editorial copy, and guide references out of runtime validation.
export function validateTemplateCatalogue(
  templates: readonly DiagramTemplate[],
  guides: readonly DiagramGuide[],
  versions: Readonly<Record<string, number>> = customizerVersions,
): void {
  if (templates[0]?.source !== DEFAULT_MERMAID_SOURCE) {
    throw new Error('The catalogue must start with the default editor source');
  }
  const slugs = new Set(templates.map(({ slug }) => slug));
  if (slugs.size !== templates.length) throw new Error('Duplicate template slug');
  const guideIds = new Set(guides.map(({ slug }) => slug));
  for (const guide of guides) {
    for (const related of guide.relatedTemplates) {
      if (!slugs.has(related))
        throw new Error(`Missing template ${related} in guide ${guide.slug}`);
    }
  }
  const ranks = new Set<number>();
  const tasks = new Set<string>();
  const sources = new Set<string>();
  const families = new Set<string>();
  const customizers = new Set<string>();
  for (const template of templates) {
    const { slug, recommendedRank, familyId, customizerId, customizerVersion, publishedOn } =
      template;
    if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u.test(slug)) throw new Error(`Invalid slug ${slug}`);
    if (
      !Number.isSafeInteger(recommendedRank) ||
      recommendedRank < 1 ||
      ranks.has(recommendedRank)
    ) {
      throw new Error(`Invalid or duplicate rank for ${slug}`);
    }
    ranks.add(recommendedRank);
    requireTags(slug, template.objectiveIds, objectiveLabels);
    requireTags(slug, template.scenarioIds, scenarioLabels);
    requireTags(slug, template.focusIds, focusLabels);
    requireTags(slug, template.industryIds, industryLabels);
    requireTags(slug, template.collectionIds, collectionLabels);
    requireTags(slug, [familyId], familyLabels);
    requireTags(slug, [template.difficulty], difficultyLabels);
    if (template.kind === 'starter') {
      if (slug !== familyId + '-starter') throw new Error(`Starter family mismatch on ${slug}`);
      families.add(familyId);
    }
    const task = canonicalQuestion(template.question);
    if (!task || tasks.has(task)) throw new Error(`Empty or duplicate task on ${slug}`);
    tasks.add(task);
    const source = template.source.trim().replaceAll('\r\n', '\n');
    if (!source || sources.has(source)) throw new Error(`Empty or duplicate source on ${slug}`);
    sources.add(source);
    if (
      !template.exercise.trim() ||
      !template.tradeoff.trim() ||
      !template.aliases.length ||
      template.aliases.some((alias) => !alias.trim())
    ) {
      throw new Error(`Incomplete editorial metadata for ${slug}`);
    }
    if (!guideIds.has(template.relatedGuide)) throw new Error(`Missing guide for ${slug}`);
    if (
      template.relatedSlugs.length === 0 ||
      new Set(template.relatedSlugs).size !== template.relatedSlugs.length
    ) {
      throw new Error(`Missing or duplicate alternatives on ${slug}`);
    }
    for (const related of template.relatedSlugs) {
      if (!slugs.has(related) || slug === related)
        throw new Error(`Invalid related template ${related} on ${slug}`);
    }
    if (
      publishedOn !== undefined &&
      (!/^\d{4}-\d{2}-\d{2}$/u.test(publishedOn) ||
        !Number.isFinite(Date.parse(publishedOn)) ||
        new Date(publishedOn).toISOString().slice(0, 10) !== publishedOn)
    ) {
      throw new Error(`Invalid publication date on ${slug}`);
    }
    if (customizerId !== undefined || customizerVersion !== undefined) {
      if (
        !customizerId ||
        customizerId !== slug ||
        !Object.hasOwn(versions, customizerId) ||
        !Number.isSafeInteger(customizerVersion) ||
        versions[customizerId] !== customizerVersion
      ) {
        throw new Error(`Unknown or mismatched customizer on ${slug}`);
      }
      customizers.add(customizerId);
    }
  }
  for (const family of Object.keys(familyLabels)) {
    if (!families.has(family)) throw new Error(`Missing starter for ${family}`);
  }
  for (const id of Object.keys(versions)) {
    if (!customizers.has(id)) throw new Error(`Orphan customizer ${id}`);
  }
}
