import { describe, expect, it } from 'vitest';
import { customizerVersions } from '../../../src/data/template-taxonomy';
import { guides } from '../../../src/data/guides.ts';
import { diagramTemplates, type DiagramTemplate } from '../../../src/data/templates.ts';
import { validateTemplateCatalogue } from '../../../src/data/template-validation.ts';

const change = (patch: Partial<DiagramTemplate>) =>
  diagramTemplates.map((template) =>
    template.slug === 'release-gantt-recipe' ? { ...template, ...patch } : template,
  );

describe('template authoring contract', () => {
  it('checks guide references, starter coverage, task uniqueness and registered forms', () => {
    expect(() => validateTemplateCatalogue(diagramTemplates, guides)).not.toThrow();
  });

  it('rejects deletion of a referenced slug', () => {
    expect(() =>
      validateTemplateCatalogue(
        diagramTemplates.filter(({ slug }) => slug !== 'class-starter'),
        guides,
      ),
    ).toThrow(/Missing template class-starter/u);
  });

  it('rejects a missing family even if other templates still reference it', () => {
    const recipesOnlyForGantt = diagramTemplates.map((template) =>
      template.slug === 'gantt-starter' ? { ...template, kind: 'recipe' as const } : template,
    );
    expect(() => validateTemplateCatalogue(recipesOnlyForGantt, guides)).toThrow(
      /Missing starter for gantt/u,
    );
  });

  it.each([
    [{ slug: 'flowchart-starter' }, /Duplicate template slug/u],
    [{ relatedSlugs: ['missing'] }, /Invalid related template/u],
    [{ relatedSlugs: ['release-gantt-recipe'] }, /Invalid related template/u],
    [{ relatedGuide: 'fiction' }, /Missing guide/u],
    [{ publishedOn: '2025-02-29' }, /Invalid publication date/u],
    [{ recommendedRank: 0 }, /Invalid or duplicate rank/u],
    [{ recommendedRank: 2 }, /Invalid or duplicate rank/u],
    [{ focusIds: [] }, /Missing or duplicate tags/u],
    [{ customizerVersion: 2 }, /mismatched customizer/u],
    [{ exercise: '   ' }, /Incomplete editorial metadata/u],
    [{ question: 'WHEN is a draft ready to export!' }, /duplicate task/u],
    [{ source: '  info\n' }, /duplicate source/u],
  ] satisfies [Partial<DiagramTemplate>, RegExp][])('rejects %o', (patch, error) => {
    expect(() => validateTemplateCatalogue(change(patch), guides)).toThrow(error);
  });

  it('requires matching customizer registrations in both directions', () => {
    expect(() => validateTemplateCatalogue(diagramTemplates, guides, {})).toThrow(
      /Unknown or mismatched customizer/u,
    );
    expect(() =>
      validateTemplateCatalogue(diagramTemplates, guides, {
        ...customizerVersions,
        missing: 1,
      }),
    ).toThrow(/Orphan customizer/u);
  });
});
