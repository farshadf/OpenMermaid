# Renderer comparison (V2-06 and V2-07)

The release control is the content-addressed classic script produced by `pnpm build`. The prototype runs only in the comparison harness. No experiment flag is accepted by the site, and nothing in the experiment replaces files in `dist/`.

## Reproduce

Use Node 24 and the pinned pnpm and browser versions from the release checkout. Start with an ad-off, telemetry-off build. Do not run other builds or timing jobs on this machine during measurement.

```sh
pnpm build
pnpm test:artifact-contract
pnpm test:build-reproducibility
node scripts/compare-renderers.mjs smoke
node scripts/compare-renderers.mjs chromium
node scripts/compare-renderers.mjs chromium slow
node scripts/report-renderer.mjs
node scripts/compare-renderers.mjs firefox
node scripts/compare-renderers.mjs webkit
node scripts/compare-renderers.mjs contracts
node scripts/compare-renderers.mjs contracts firefox
node scripts/compare-renderers.mjs contracts webkit
```

The harness verifies the manifest before serving any files, listens only on fresh loopback ports and closes each server when the test exits. Both variants use the same editor shell, revision protocol, opaque sandbox, frame bootstrap hash and CSP. Browser contracts run in a single worker. `full` or `split` restricts the comparison to one variant for debugging.

The Chromium runs alternate variant order for five samples per maintained example with a fresh context for each navigation. The desktop viewport is 1440 × 900. The slower profile adds 100 ms per request and limits each response separately to 4 Mbps, with a 4× Chromium CPU slowdown. HTTP/1.1 connection limits, the local machine and response-level throttling affect results. These are not field metrics. Firefox and WebKit run one functional pass per variant.

Inspect `reports/renderer-*.json` for raw timing and byte samples. `live` is navigation through a visible fitted SVG with the expected label, ready status, enabled fit control and a two-frame paint opportunity. `taskMs` is a Chromium CDP TaskDuration delta, a main-thread work proxy rather than process CPU time. `gzip` counts renderer JavaScript response bodies including the entry and all dynamically loaded code; the identical application shell is excluded. `totalBytes` counts through a flowchart → sequence → Gantt → flowchart switch. The harness checks duplicate requests, invalid syntax, graph aliases, comments, frontmatter, unknown input, recovery and a deliberately missing chunk. Console output distinguishes the fallback run.

## Prototype implementation

Mermaid 11.16.x exposes its ESM core through the package root. Its own detectors already load lazy diagram definitions. The prototype keeps those detectors, with no parser copy, source-derived asset paths or private package imports. esbuild's split ESM output is converted into classic-script factories because module loading in an opaque sandbox would require a separate CORS contract. Static dependencies of the root are packaged with the entry, and dependencies used by identical sets of lazy consumers share one script. A private build-generated registry resolves each literal import to an allowlisted set of local digest paths.

The experimental loader requests the complete Mermaid API once when detection fails or a required script is unavailable. Recognized but invalid syntax still returns a parse error. This is a separate copy of the pinned SDK, so fallback may transfer more than the full control. Converting esbuild's output requires a toolchain-specific transform and a second module loader. Evaluate these maintenance costs together with timing and compatibility before considering any production change.

The warm navigation uses the same browser context and fresh application and frame documents. The harness checks actual renderer requests and records `warm` separately. `complex` is the time to replace the active flowchart with a 70-edge tree. `unknown` measures a switch from a valid alias to unrecognized syntax, including any fallback load. A final forced 404 removes a required flowchart asset. The resulting recovery timing is a single diagnostic observation. The report generator rejects missing fallback samples and mismatched commits, manifests, browser builds, sample counts or profiles.
