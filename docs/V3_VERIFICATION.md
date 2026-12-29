# V3 verification record

## V3-01 reference

The local reference uses the application at `b6f212f`, Node 24.16.0, pnpm 10.34.5, and Chromium 149.0.7827.55. This is the default static noindex build with advertising and telemetry off.

- Lockfile SHA-256: `58d52d8daaaf1a443339894c7f53fea03f0bcb2246eb57f7f46dcad4d61d9058`.
- Artifact manifest SHA-256: `c8e6a47df9566e5b7cd063578e9132e8a193e92b869e01ea0bf83978d9a018de`.
- `pnpm build` and `pnpm test:metadata` passed. The build had 63 pages, 48 static examples, and 212 artifact records. The catalogue script used 2,777 gzip bytes.
- `pnpm performance:editor --smoke` passed. One desktop Gantt starter trial took 1,798 ms to source and 2,746 ms to live preview cold. The warm trial took 103 ms and 426 ms. These single samples are not a release comparison or field evidence.
- A separate local Chromium navigation to `/editor/?template=release-gantt-recipe` after browsing the catalogue found the title control at 203 ms and the ready render state at 522 ms. This measures DOM availability, not first paint.

To reproduce the search check, serve the reference with `pnpm preview`. Enter each phrase in **Search the catalogue** on `/templates/` without filters. Compare the visible card slugs.

| Query             | Original result     | Reason to revisit                                                |
| ----------------- | ------------------- | ---------------------------------------------------------------- |
| project timeline  | gantt-starter       | A more specific release plan exists.                             |
| approval workflow | None                | A flowchart can help until the purchase recipe exists.           |
| API retry         | api-retry-recipe    | Preserve this match.                                             |
| order items       | order-schema-recipe | Preserve this match.                                             |
| sign in           | None                | Distinguish the related authorization example from a login flow. |
| relese schedule   | None                | Recover a one-letter deletion.                                   |
| chess tournament  | None                | Keep an honest no-match result.                                  |

The [V3 plan](V3_IMPLEMENTATION_PLAN.md) requires independent trials and manual review. No participant results, deployment, or production acceptance are recorded here.

## First integrated pilot

The pilot covers 40 existing examples and one guided recipe. Search, Diagram Finder, comparison and source-matched previews work in both the catalogue and the editor picker. The release form opens in a temporary session and exports editable source or creates a new document. It does not create a form binding in saved source.

- The noindex build with both optional services off has 64 HTML files, 49 static examples and 226 artifact records. Manifest SHA-256: `8faf795830d9300992b50462788d3a0d41712f3f84cfe48c686e24bb4e9f9ea6`. The eager catalogue script graph uses 13,604 raw and 5,573 gzip bytes. `pnpm build`, `pnpm test:metadata` and `pnpm test:independence` passed.
- During integration, Chromium and Firefox passed 64 selected browser checks with six project-specific skips. The cancellation regression reproduced in Firefox and WebKit: a late picker close cancelled the new form import. Each form load now owns its cancellation signal. After extracting the versioned registry, WebKit and mobile WebKit passed all 12 tests in `studio-pilot`, `studio-library` and `guided-geometry`. WebKit used pinned binaries and temporary local runtime libraries. Emulation does not establish iOS Safari acceptance.
- The integration coverage run passed at 86.55% statements, 81.32% branches, 85.71% functions and 88.20% lines for the configured scope. The default coverage directory was not writable. Use a fresh directory with `pnpm test:coverage --maxWorkers=2 --coverage.reportsDirectory=<directory>`.

**Open:** Run the [first-time user trial](V3_PILOT.md) before multiplying the forms. No participants have been scored. Complete the remaining browser, manual accessibility, performance and deployment rehearsals before a release decision. Keep production unchanged.
