import { diagramTemplates } from '../data/templates';
import { guides } from '../data/guides';
import { tools } from '../data/tools';
import { editorHref } from '../lib/site/origins';

export function GET() {
  const link = (title: string, path: string, summary: string) =>
    `- [${title}](${path}): ${summary}`;
  const sections = [
    '# Open Mermaid',
    '> A standalone, local-first browser workspace for creating, validating, organizing, sharing and exporting Mermaid diagrams. No account, API key or application backend is required.',
    'This supplemental index does not replace canonical metadata, semantic HTML, robots policy or the sitemap. It makes no ranking promise.',
    '## Product',
    [
      link('Open Mermaid home', '/', 'Workspace overview.'),
      link('Editor', editorHref(), 'Local documents and sandboxed preview.'),
      link('Performance and Web Vitals', '/performance/', 'Local diagnostics.'),
      link('About', '/about/', 'Scope and non-affiliation notice.'),
      link('Privacy', '/privacy/', 'Storage, optional aggregate reporting and sharing.'),
      link('Security', '/security/', 'Renderer isolation, sanitization and reporting.'),
    ].join('\n'),
    '## Tools',
    [
      link('All tools', '/tools/', 'Choose a task.'),
      ...tools.map((tool) => link(tool.title, `/tools/${tool.id}/`, tool.summary)),
    ].join('\n'),
    '## Templates',
    [
      link('All templates', '/templates/', 'Search and filter examples.'),
      ...diagramTemplates.map((template) =>
        link(template.name, `/templates/${template.slug}/`, template.summary),
      ),
    ].join('\n'),
    '## Guides',
    [
      link('All guides', '/guides/', 'Browse worked examples.'),
      ...guides.map((guide) => link(guide.title, `/guides/${guide.slug}/`, guide.description)),
    ].join('\n'),
    '## Important constraints',
    'Diagram content stays on this device unless you explicitly share or export it. Fragment links are compressed but not encrypted. Check diagram accessibility before publishing. Beta and experimental grammars can change between releases. Open Mermaid is independent and not affiliated with the Mermaid project or OpenAI.',
  ];
  return new Response(sections.join('\n\n') + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
