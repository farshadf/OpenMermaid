import { createRequire } from 'node:module';
import { expect, it } from 'vitest';

// Exercise the exact transitive resolution and API used by Mermaid's math path.
// The scoped KaTeX override deliberately selects a newer security-patched minor.
it('renders mathematical labels with the KaTeX build resolved by Mermaid', () => {
  const installed = createRequire(import.meta.url);
  const fromMermaid = createRequire(installed.resolve('mermaid/package.json'));
  const katex = fromMermaid('katex') as {
    renderToString(
      expression: string,
      options: { displayMode: boolean; throwOnError: boolean; output: string },
    ): string;
  };
  for (const output of ['mathml', 'htmlAndMathml']) {
    const render = (expression: string) =>
      katex.renderToString(expression, { displayMode: true, throwOnError: true, output });
    expect(render('a^{2}')).toContain('<msup><mi>a</mi><mn>2</mn></msup>');
    expect(() => render('a^{')).toThrow();
  }
});
