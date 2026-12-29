import { editorExamples, readExample } from '../../lib/site/editor-examples';
import type { EditorExample } from '../../features/editor/launch';

export function getStaticPaths() {
  const unique = new Map(editorExamples.map((entry) => [entry.digest, entry]));
  return Array.from(unique, ([digest, example]) => ({ params: { digest }, props: { example } }));
}

export async function GET({ props }: { props: { example: EditorExample } }) {
  return new Response(await readExample(props.example), {
    headers: { 'Content-Type': 'image/svg+xml' },
  });
}
