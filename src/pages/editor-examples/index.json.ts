import { editorExamples } from '../../lib/site/editor-examples';

export function GET() {
  return Response.json(editorExamples);
}
