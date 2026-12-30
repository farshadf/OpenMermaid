import { readFile } from 'node:fs/promises';
import type { FullConfig } from '@playwright/test';

// A developer may already be previewing another worktree on the default port.
// Check the manifest and entry pages before any browser can produce evidence.
export default async function verifyPreview(config: FullConfig): Promise<void> {
  const origin = config.webServer?.url;
  if (!origin || !/^http:\/\/127\.0\.0\.1:\d+$/u.test(origin))
    throw new Error('Expected a loopback preview server.');
  for (const path of ['/openmermaid-artifact-manifest.json', '/', '/templates/', '/editor/']) {
    const file = path.endsWith('/') ? path + 'index.html' : path;
    const expected = await readFile(new URL('../dist' + file, import.meta.url));
    const response = await fetch(origin + path, {
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok || !expected.equals(new Uint8Array(await response.arrayBuffer()))) {
      throw new Error(
        'Preview mismatch at ' +
          origin +
          path +
          '. Serve this checkout’s dist or choose an unused OM_PREVIEW_PORT.',
      );
    }
  }
}
