export const INDENT = '  ';

// Only increase indentation for clear block openers; never rewrite an existing line.
export function nextIndent(before: string, atLineEnd: boolean): string {
  const current = /^[ \t]*/u.exec(before)?.[0] ?? '';
  if (!atLineEnd) return current;
  const text = before.trim();
  const header =
    /^(?:(?:flowchart|graph)(?:\s+(?:LR|RL|TB|TD|BT))?|sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|gantt|journey|mindmap|timeline|gitGraph|pie)\s*;?$/iu;
  const block = /^(?:subgraph|loop|alt|opt|par|critical|break|rect|else|and)\s+\S|\{$/u;
  if ((!current && header.test(text)) || (!text.startsWith('%%') && block.test(text))) {
    return current + INDENT;
  }
  return current;
}

export function newlineEdit(source: string, from: number, to: number) {
  const lineStart = from === 0 ? 0 : source.lastIndexOf('\n', from - 1) + 1;
  const insert =
    '\n' + nextIndent(source.slice(lineStart, from), to === source.length || source[to] === '\n');
  const cursor = from + insert.length;
  return { from, to, insert, start: cursor, end: cursor };
}

// Work on whole lines for a selection, but insert at a lone caret like a text editor.
export function indentationEdit(source: string, start: number, end: number, outdent: boolean) {
  if (!outdent && start === end) {
    const cursor = start + INDENT.length;
    return { from: start, to: end, insert: INDENT, start: cursor, end: cursor };
  }

  const from = start === 0 ? 0 : source.lastIndexOf('\n', start - 1) + 1;
  // A selection ending at column zero doesn't include the next line.
  const last = end > start && source[end - 1] === '\n' ? end - 1 : end;
  const nextBreak = source.indexOf('\n', last);
  const to = nextBreak < 0 ? source.length : nextBreak;
  const block = source.slice(from, to);
  const insert = outdent ? block.replace(/^(?: {1,2}|\t)/gmu, '') : block.replace(/^/gmu, INDENT);
  const removed = outdent ? (/^(?: {1,2}|\t)/u.exec(block)?.[0].length ?? 0) : 0;
  return {
    from,
    to,
    insert,
    start: outdent ? Math.max(from, start - removed) : start + INDENT.length,
    end: Math.max(from, end + insert.length - block.length),
  };
}
