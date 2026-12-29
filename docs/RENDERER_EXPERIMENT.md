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

## Tested revision and scope

The [raw results](evidence/renderer-samples.json) identify the engine version, profile, harness checkout and verified manifest for each run. The application was built at `c315cf4` using Node 24.16.0, pnpm 10.34.5, Mermaid 11.16.1, DOMPurify 3.5.2 and esbuild 0.28.1. Only experiment tools, tests and documentation changed through the timing checkout `4892474`.

- Lockfile SHA-256: `58d52d8daaaf1a443339894c7f53fea03f0bcb2246eb57f7f46dcad4d61d9058`.
- Artifact manifest SHA-256: `e8a70badf60037719fc47394ec202ddb0cb1846ad65454778c36c1e7c4d6fb6d` (212 files). The prototype checks the control digest against the built frame and serves its own assets from memory. Neither the prototype nor these measurements certify subsequent release builds.

Both variants passed the opaque-origin smoke checks in Chromium 149.0.7827.55, Firefox 151.0 and WebKit 26.5. Warm navigation requested **no renderer JavaScript**, and switching families did not fetch a digest twice. An incomplete but recognizable flowchart stayed on the selected parser. The split prototype loaded one full API for unrecognized input, then rendered the next valid input without a second fallback. The same production frame meta CSP applied throughout. The loopback server does not exercise deployed reverse-proxy headers.

Chromium also ran the contract suite on each variant: 49 passed and one mobile-WebKit-only case skipped per variant. Coverage included all 40 template fixtures, malicious input, interaction and exports, a missing entry during rollout and restoring a draft after rollback. The optional extended Firefox and WebKit contract commands above are not included in this result. Their single smoke passes are functional checks, not comparative timing samples.

## Results and decision

Chromium, five trials per cell, **median / worst** milliseconds. Byte totals are compressed renderer response bodies, not all page transfers. The first table is cold startup; the second follows the same flowchart through three edits. The third separates warm navigation from complex and unknown edits.

| Variant | Family    |  Bytes | Requests | Local live | Local task |   Slow live |   Slow task |
| ------- | --------- | -----: | -------: | ---------: | ---------: | ----------: | ----------: |
| full    | flowchart | 964693 |        1 |  571 / 598 |  407 / 436 | 4165 / 5069 | 1907 / 2761 |
| full    | sequence  | 964693 |        1 |  518 / 581 |  325 / 389 | 4038 / 5266 | 1676 / 2768 |
| full    | gantt     | 964693 |        1 |  468 / 850 |  303 / 396 | 3922 / 4233 | 1642 / 1985 |
| split   | flowchart | 247474 |       11 |  514 / 536 |  418 / 433 | 3092 / 7155 | 1948 / 4662 |
| split   | sequence  | 227785 |        4 |  514 / 578 |  400 / 469 | 2805 / 3024 | 1753 / 1944 |
| split   | gantt     | 211952 |        2 |  452 / 526 |  335 / 405 | 2527 / 2865 | 1473 / 1700 |

| Variant | Profile | To sequence |   To Gantt | To flowchart | Total bytes |
| ------- | ------- | ----------: | ---------: | -----------: | ----------: |
| full    | local   |   245 / 321 |  230 / 299 |    231 / 348 |      964693 |
| full    | slow    |   651 / 805 |  840 / 877 |    798 / 919 |      964693 |
| split   | local   |   258 / 296 |  231 / 297 |    215 / 333 |      296459 |
| split   | slow    |   786 / 970 | 914 / 1062 |    831 / 949 |      296459 |

| Variant | Profile | Warm flowchart | Warm sequence | Warm Gantt |     Complex |     Unknown |
| ------- | ------- | -------------: | ------------: | ---------: | ----------: | ----------: |
| full    | local   |      359 / 462 |     356 / 426 |  300 / 493 |   862 / 964 |   213 / 244 |
| full    | slow    |    1267 / 2595 |   1030 / 1161 | 865 / 1051 | 3397 / 4247 |   376 / 392 |
| split   | local   |      229 / 297 |     220 / 280 |  256 / 412 |   865 / 933 |   331 / 355 |
| split   | slow    |    1163 / 3480 |    915 / 1292 | 845 / 1096 | 3511 / 3967 | 2467 / 3196 |

**Cold start:** splitting saved 1,073–1,395 ms at the slow median, but only 4–57 ms locally. It reduced compressed bytes by 74–78% without consistently reducing main-thread work. The split flowchart needed eleven requests and took 7,155 ms in the slowest run. Small samples and machine load limit any inference about tail latency.

**Editing:** all three slow median family switches took longer with splitting. The unknown-type path added 2,091 ms at the slow median. The deliberately missing family recovered once in 994 ms locally (663 ms task time) and 5,263 ms throttled (2,789 ms task time). Each transferred 1,176,272 bytes across seven successful script responses plus the empty 404. The forced 404 returned immediately, so this is not a timeout simulation.

**Decision:** [ADR-019](DECISIONS.md#adr-019-keep-the-fingerprinted-full-renderer) retains the cached full runtime. Only the experiment meets the 400,000 gzip-byte target for all three common examples. The control misses by 564,693 bytes at server compression (961,521 bytes total using the level-9 bundle check). Neither variant reached a 2,000 ms median under the slower desktop profile. This does not measure the separate cold mobile target or field performance.
