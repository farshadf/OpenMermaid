export const english = {
  siteName: 'Open Mermaid',
  siteTagline: 'Private, fast Mermaid diagrams in your browser',
  siteDescription:
    'Search Mermaid templates by task, find a diagram with guided questions, or edit your own text. Share a link or export SVG and PNG for free.',
  navigation: {
    home: 'Home',
    editor: 'Editor',
    templates: 'Templates',
    guides: 'Guides',
    about: 'About',
  },
  actions: {
    openEditor: 'Open the editor',
    browseTemplates: 'Browse templates',
    readGuides: 'Read the guides',
    viewTemplate: 'View template',
    readGuide: 'Read guide',
  },
  privacyPromise: 'Diagram content stays on this device unless you explicitly share or export it.',
  footer: {
    project: 'Project',
    legal: 'Privacy and security',
    sourceNotice: 'Free to use. No account needed.',
    independence:
      'Open Mermaid is an independent project and is not affiliated with the Mermaid project.',
  },
} as const;

export type EnglishContent = typeof english;
