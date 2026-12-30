import { expect, test } from 'vitest';
import { indentationEdit, nextIndent, newlineEdit } from '@features/editor/indentation';
import { sourceProblem } from '@features/editor/source-errors';

test('Enter follows the current indentation and only deepens complete block starts', () => {
  expect(nextIndent('flowchart LR', true)).toBe('  ');
  expect(nextIndent('  subgraph Sales', true)).toBe('    ');
  expect(nextIndent('  subgraph Sales', false)).toBe('  ');
  expect(nextIndent('\tA --> B', true)).toBe('\t');
  expect(nextIndent('  %% comment {', true)).toBe('  ');
  expect(newlineEdit('  A --> B', 3, 9)).toMatchObject({ insert: '\n  ', start: 6, end: 6 });
});

test('source hints distinguish syntax, wrapping and unknown diagrams without interpreting user labels as locations', () => {
  const issue = sourceProblem('flowchart LR\n  A[Start\n  B', 'Parse error on line 3:');
  expect(issue.line).toBe(2);
  expect(issue.message).toContain('missing ]');
  expect(sourceProblem('sequenceDiagram\n A -> B', 'Parse error on line 2:').message).toContain(
    'User->>API',
  );
  expect(sourceProblem('~~~mermaid', 'No diagram type').message).toContain('Markdown');
  expect(
    sourceProblem(
      'line 79',
      'No diagram type detected matching given configuration for text: line 79',
    ).line,
  ).toBe(1);
});

function apply(source: string, start: number, end: number, outdent = false) {
  const edit = indentationEdit(source, start, end, outdent);
  return {
    source: source.slice(0, edit.from) + edit.insert + source.slice(edit.to),
    selection: [edit.start, edit.end],
  };
}

test('Tab inserts spaces at the caret without shifting the line', () => {
  expect(apply('A-->B', 1, 1)).toEqual({ source: 'A  -->B', selection: [3, 3] });
});

test('indentation preserves a partial block and excludes the next line at column zero', () => {
  const initial = 'AB\nCD\nEF';
  const indented = apply(initial, 1, 6);
  expect(indented).toEqual({ source: '  AB\n  CD\nEF', selection: [3, 10] });
  expect(apply(indented.source, 3, 10, true)).toEqual({ source: initial, selection: [1, 6] });
});

test('outdent handles imported tabs, blank lines and a caret inside indentation', () => {
  expect(apply('\n\tA\n B', 0, 6, true)).toEqual({ source: '\nA\nB', selection: [0, 4] });
  expect(apply('A\n  B', 3, 3, true)).toEqual({ source: 'A\nB', selection: [2, 2] });
  expect(apply('A', 0, 0, true)).toEqual({ source: 'A', selection: [0, 0] });
});
