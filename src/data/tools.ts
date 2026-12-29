const source = 'flowchart LR\n  A[Draft] --> B[Review]';

export const tools = [
  {
    id: 'validate',
    title: 'Mermaid syntax validator',
    action: 'Validate Mermaid',
    summary:
      'Check a diagram against the Mermaid parser and locate syntax errors before publishing.',
    sample: source,
    result:
      'The preview shows Draft pointing to Review. Remove the last bracket and run again to see a parser error instead.',
    steps:
      'Paste one diagram and confirm a new local draft. Check the preview status, then correct the source in place. The preview updates as you type.',
    limit:
      'The parser checks syntax, not whether the diagram describes the right process. Review each arrow and label.',
    guide: 'troubleshoot-mermaid',
  },
  {
    id: 'clean',
    title: 'Mermaid source cleaner',
    action: 'Review pasted source',
    summary: 'Remove a Markdown wrapper or accidental line numbers from a pasted diagram.',
    sample: ['```mermaid', source, '```'].join('\n'),
    result:
      'The opening and closing fences disappear. The two lines of Mermaid remain, including the Draft and Review labels.',
    steps:
      'Paste the complete block and preview the proposed changes. Compare the result with the original. Apply the cleanup only if it matches your intent. You can undo before opening a new draft.',
    limit:
      'Choose one block if the paste contains multiple diagrams. Cleanup cannot infer missing syntax or safely reformat every Mermaid grammar.',
    guide: 'troubleshoot-mermaid',
  },
  {
    id: 'svg',
    title: 'Mermaid to SVG converter',
    action: 'Convert to SVG',
    summary: 'Create a scalable vector diagram for documentation or a slide deck.',
    sample: source,
    result:
      'The SVG contains two labeled nodes and one connecting arrow. Zoom in to inspect the vector edges.',
    steps:
      'Paste your source, confirm a new draft and check the live diagram. Choose Export, then Sanitized SVG. Keep a copy of the Mermaid source for future edits.',
    limit:
      'Interactive actions and external resources are not preserved. Check fonts and contrast in the application that will display the SVG.',
    guide: 'exporting-diagrams',
  },
  {
    id: 'png',
    title: 'Mermaid to PNG converter',
    action: 'Convert to PNG',
    summary: 'Export a raster image for a document or app that cannot display SVG.',
    sample: source,
    result:
      'The PNG shows Draft and Review connected from left to right. At 2×, the same drawing uses twice the width and height in pixels as 1×.',
    steps:
      'Paste the source, confirm a new draft and check the preview. Choose Export, select a scale and background, then download the PNG.',
    limit:
      'A larger scale needs more memory. Reduce the scale for very large diagrams and check transparency against the destination background.',
    guide: 'exporting-diagrams',
  },
] as const;

export type Tool = (typeof tools)[number];
