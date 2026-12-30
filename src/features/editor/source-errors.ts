import { en } from '../../i18n/en';

export function sourceProblem(source: string, message: string) {
  const labels = en.editor.previewPane;
  if (!source.trim()) return { message: labels.empty };
  if (/^\s*(?:```|~~~)/mu.test(source)) return { message: labels.wrappedSource };
  if (/^(?:no diagram type|unknown diagram)/iu.test(message))
    return { message: labels.unknownType, line: 1 };
  const lines = source.split('\n');
  const match = /^(?:parse|lexical|syntax) error (?:on |at )?line\s+(\d+)(?::(\d+))?/iu.exec(
    message,
  );
  if (!match) return { message: labels.renderFailure };
  const line = Math.min(lines.length, Math.max(1, Number(match[1])));
  const location = { line, ...(match[2] ? { column: Math.max(0, Number(match[2]) - 1) } : {}) };
  const flow = /^\s*(?:flowchart|graph)\b/mu.test(source);
  if (flow) {
    for (const index of [line - 1, line - 2]) {
      const text = lines[index]?.trim();
      if (!text || text.startsWith('%%')) continue;
      const bare = text.replace(/"[^"]*"/gu, '');
      if (bare.includes('"')) return { message: labels.quote, line: index + 1 };
      for (const [open, close] of [
        ['[', ']'],
        ['(', ')'],
        ['{', '}'],
      ] as const) {
        if (bare.split(open).length > bare.split(close).length)
          return { message: labels.bracket(close), line: index + 1 };
      }
    }
  }
  if (/\bEOF\b/u.test(message) && /^\s*(?:subgraph|loop|alt|opt|par|critical)\s/mu.test(source)) {
    return { message: labels.block, ...location };
  }
  if (/^\s*sequenceDiagram\b/mu.test(source)) return { message: labels.sequence, ...location };
  return { message: flow ? labels.flow : labels.checkSyntax, ...location };
}

export class SourceError extends Error {
  readonly diagnostic;
  constructor(source: string, details: string) {
    const issue = sourceProblem(source, details);
    super(issue.message);
    this.diagnostic = { ...issue, details };
  }
}
