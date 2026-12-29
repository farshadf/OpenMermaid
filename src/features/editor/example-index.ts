import type { EditorExample } from './launch';

// Replaced at build time. This module is fetched only for explicit example launches.
declare const __EDITOR_EXAMPLES__: readonly EditorExample[];
export const exampleIndex = __EDITOR_EXAMPLES__;
