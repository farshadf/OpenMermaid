# Performance and Web Vitals measurement

Open Mermaid measures performance in three layers. Each layer answers a different question and none is presented as a substitute for the others.

## 1. Lab regression gates

### Templates Studio

After building the default noindex profile, run the following sequentially with other builds and tests stopped:

```sh
pnpm performance:studio --entries=actual
pnpm performance:studio --entries=100
pnpm performance:studio --entries=200
```

The harness verifies the manifest and serves the build on loopback. The actual run uses the unmodified HTML, picker chunk and images. The other runs repeat existing cards with distinct test IDs and image URLs, preserving the browser cache. These exercise layout and matching cost, not the editorial quality or download weight of distinct new diagrams. No run modifies the built site. The default is still 200 entries. Do not substitute a smaller run for the expansion test.

Compare reports with the same manifest, browser, slowdown and entry count. Each report records how many results each search produced, checks that clearing restores the full inventory, and lists searches exceeding 100 ms with dispatch and total time. Their difference includes browser scheduling and rendering, not just layout. Retain failed runs alongside passing repeats.

Chromium runs at 1440 × 900 and 4× CPU slowdown. The script replays the same 50 queries, including corrections and clears, in the public catalogue and the editor picker in separate browser contexts. Nonempty queries must agree on the full ordered list of template IDs. Clearing must restore each surface's own default order. The script also cycles through 50 first-question Finder answers, returning to the start between choices. Two animation frames approximate the next paint. Each warm p95 (catalogue search, picker search and Finder answers) must stay at or below 100 ms. Cold Finder and picker opening times are separate. The release measurement waits for the live renderer and the expected date after each of four edits. It does not count a cached example image as a render.

`samples.leaderReady` and `editorSearch.leaderReady` record whether the leading image was unhidden, loaded and had positive natural width just after each timing sample. This does not establish when pixels appeared. After timing and network collection, the harness replays the ten query strings on each surface, waits for the leading image to decode, checks its viewport position and compares its selected URL with the fixture's thumbnail for that template. See `checked` for the verified leaders. This replay tests correctness, not cold loading or speed.

Picker samples are in `editorSearch`; see `slowPickerSearches` for outliers. Synchronous dispatch can end before Preact updates the picker. Use the full `p95Ms.pickerSearch` to assess responsiveness. Reports without this field did not measure picker search.

`picker.images` counts image requests through the initial picker sample. `picker.searchImages` counts additional thumbnail and preview requests observed by the loopback server between that sample and completion of the 50 searches, including late initial loads. Sum the two to compare opening and searching together. Neither number counts decoded images or unique templates. Do not interpret an absent field in older reports as zero. Verify the visible images separately by running the “picker reuses thumbnails” browser test, which scrolls through the restored collection and checks each image against its template.

Run on an otherwise idle machine. Review raw milliseconds, browser, workload and artifact hash in `reports/v3-performance/`. Pair each `searchDispatch` or `answerDispatch` sample with the same index in `search` or `answers`. Dispatch measures the synchronous event work. The remaining time includes queued work, browser layout and frame scheduling, not just paint. Use `dispatchP95Ms` for diagnosis only. Keep the 100 ms gate on `p95Ms` and do not subtract percentiles. Do not substitute this synthetic test for field INP, task completion trials, or a release benchmark of the actual expanded catalogue.

### Editor comparisons

Run `pnpm performance:editor` on each verified default artifact, in separate worktrees on the same quiet machine. Keep the benchmark code, browser version, fixtures and hardware fixed. Run the V2 harness from the artifact's working directory; use `--legacy` only for the V1 reference that opens the wrong guide. Keep the Git revision of the built source alongside the manifest digest, especially if the harness lives in a different checkout. The script does not rebuild. The default run writes raw cold/warm samples to `reports/v2-performance/` for all three profiles, twelve scenarios and five repetitions each (360 observations). Check the final count before accepting either report.

Use `pnpm performance:compare reference.json candidate.json --release` to print median, worst, sample count and median delta. Comparison rejects incompatible profiles, scenarios and incomplete repeat sets. Release mode additionally requires the full 360-sample matrix and the applicable timings for every successful case. Omit `--release` for paired subsets. It reports errors separately and returns nonzero on candidate failures. Timings are milliseconds; renderer transfer is gzip bytes. For a split renderer, summed resource durations can overlap and must not be read as elapsed time. Use the live metric for the end-to-end comparison. V1 explicit launches include a manual action, so also inspect the separate click-to-live interval.

For a quick functional check run `pnpm performance:editor --smoke`. Compare with `--smoke --delay=1500` to isolate renderer latency. The negative control `--smoke --hide-svg` must fail at preview even if the source loads. Never mix these controls into the release comparison. For local library diagnostics see [V2-08](evidence/V2_LIBRARY.md).

The original V1 run reused the old document for warm fragment-only navigation. For this reference only, replay `--case=share` from the same checkout and pass `--reference-share=path/to/replay.json` to the comparison. Keep both raw reports. The replay must match the artifact, commit, browser settings and all cold/warm pairs. Replacement is rejected for a reference with warm share requests. The current harness navigates away first and checks that every case actually requested the editor.

If the process exits during the final slow profile, preserve the incomplete report. Only
when phone and desktop finished without errors, all recorded samples succeeded, and the
harness and artifact are unchanged, run `pnpm performance:editor --profile=slow`. Add
`--candidate-slow=path/to/replay.json` to the release comparison. The comparator checks
the digest, settings and interrupted prefix and replaces the **entire** slow profile.
Keep both revisions and reports. Do not use this to replace failures or select faster runs.

### Lighthouse

Run `pnpm lighthouse:desktop` to check the homepage, catalogue, release Gantt,
release dependencies guide and editor with the desktop preset. The gate uses
three samples per route, median category scores, and a median CLS ceiling of 0.1.
Visible control labels must also match their accessible names. This audit is
checked separately because it can fail even with an accessibility score of 100.
`pnpm lighthouse` runs this first and retains both existing matrices. The desktop
reports are separate in `reports/lighthouse-desktop/`; inspect the actual
`configSettings.formFactor` before comparing runs. Test the exact manifest you
plan to ship. A local score is not a live measurement.

Lighthouse CI runs repeated controlled builds for representative static routes, the editor, and the
interactive diagnostics page. Static content routes retain a hard performance floor of 98 with 100
Accessibility, Best Practices, and SEO. The editor and `/performance/` retain a performance floor
of 95 and 100 for the other categories. Bundle budgets, dependency boundaries, link/metadata
checks, and browser interaction tests provide additional regression evidence.

The static matrix includes `/guides/flowcharts/`, `/templates/gantt-starter/`, and
`/templates/architecture-starter/` in addition to the indexes. Unindexed builds skip
crawlability audits. Verify the robots directives and canonical URLs separately using
`pnpm test:metadata` on the indexed release artifact.

The editor also has a decoded startup-JavaScript ceiling of 145,000 bytes in Chromium. The gate
counts every same-origin JavaScript resource regardless of whether it was requested as a script or
module preload, and asserts that CodeMirror, the template catalog, sharing compression, SVG/PNG
export, SVG sanitization, the optional performance repository, and the Mermaid renderer stay
deferred until the feature that needs them is used. This is an initial-interactivity budget, not a
limit on the complete editor feature set.

The bundle check traverses the emitted Web Vitals bootstrap's import graph, counting each shared
chunk once. The initial graph may use up to 6,000 raw / 2,500 gzip bytes. Additional opt-in
dependencies (including the IndexedDB helper and measurement library) have a separate 25,000 raw /
8,000 gzip budget. Every page except the renderer and active ad inventory must have exactly one
bootstrap. The measurement library itself must remain deferred.

Lighthouse measures LCP and CLS in the lab and uses Total Blocking Time as an interaction proxy. It cannot measure real INP without user interaction, so a green lab run is necessary but not sufficient field evidence.

## 2. On-device diagnostics

The `/performance/` page loads the pinned official `web-vitals` package after primary content. Other routes with the bootstrap, including ad-off and inert placeholder guide/template details, do not request the measurement chunk on startup unless local history is already enabled. The package uses buffered performance entries, so deferred loading still captures earlier supported metrics.

Each origin owns its preference and IndexedDB. On a split deployment use **Editor settings → Web Vitals** to enable, review or clear editor history. The editor summary includes only editor measurements; the toggle and clear action apply to the entire current origin. The public diagnostics page has no access to the separate editor store. On a single host both controls operate on the same local history. Turning off history stops new writes. Use **Clear performance history** to erase previously recorded data without removing diagrams.

History is **off by default**. Current-visit readings on `/performance/` are ephemeral unless the user explicitly enables “Save 30-day history in this browser.” Enabling history is a local preference, not permission to send data anywhere. Opting out hides saved history across same-origin diagnostics tabs and disables aggregate exports. Clearing is available even after opting out, without turning measurement history back on.

Agency-enabled guide/template detail pages form a separate performance cohort. They intentionally
omit the local Web Vitals bootstrap. This does not hide existing public-origin storage from
scripts on that origin. Never host a provider on an origin with editor storage. Measure
simulated ad states with isolated lab runs and review aggregate CrUX
evidence for the public origin. Compare ad-off, blocked, no-fill, consent-pending, restricted, and
filled cases; record provider transfer, request count, long tasks, console errors, and
ad-attributed layout-shift entries separately from the editor.

Persisted `LocalVitalSampleV1` records contain only:

- metric ID, name, numeric value, and rating;
- a fixed page-kind category rather than a URL;
- navigation type;
- small/large viewport class;
- measurement timestamp and schema version.

They never contain the raw pathname, query, fragment, referrer, user agent, IP address, diagram title/source, DOM node, selector, performance entry, resource URL, clipboard content, or account identifier. The application does not call `fetch`, XHR, WebSocket, or `sendBeacon` for local performance measurement. The default ad-off and telemetry-off profile uses `connect-src 'none'`.

Performance records use a separate `openmermaid-performance` IndexedDB database. Limits are:

- 30-day retention;
- 1,000 records;
- 1 MiB total estimated serialized data;
- 2 KiB per validated record;
- upsert by metric instance so repeat CLS/INP reports do not inflate counts.

Oldest, expired, oversized, and malformed records are pruned or ignored. Storage failure never blocks document editing. “Clear local data” in the editor removes both diagram data and optional performance history; the diagnostics page also has a performance-only clear action.

Local p75 uses nearest-rank aggregation. Fewer than 20 matching samples are labeled **directional**. “This browser only” is always visible because local history cannot represent the site's user population.

The top-level collector cannot inspect work inside the sandboxed Mermaid renderer iframe. This limitation is intentional and must remain visible in the diagnostics UI.

The separately optional aggregate template-use adapter is not a performance collector. It accepts
only the fixed template-application schema and never receives Web Vitals, timing entries, resource
URLs, page state, or local performance-history records.

## 3. Production field health

After the selected canonical origin has enough eligible traffic, Chrome UX Report (CrUX) supplies aggregated real-user distributions without adding an analytics service to the application. CrUX data is origin-specific and uses rolling 28-day collection windows; the History API exposes overlapping weekly time-series points.

The optional `pnpm performance:crux` command and weekly workflow read the public origin from `PUBLIC_SITE_URL`. Configure the workflow variable `PUBLIC_EDITOR_ORIGIN` to match the build in a split deployment. Leave it empty only when a single host serves both. Keep `CRUX_API_KEY` in CI secrets, separate from builds. The report queries each distinct origin and separately queries the editor URL and the three public detail URLs above for PHONE and DESKTOP. No document identifiers, search parameters or fragments enter these requests.

Read `reports/crux-history.json` for the latest observation and collection period per scope, or `reports/crux-history.md` for a summary. A partial row lacks one or more metrics; unavailable means no usable latest Core Web Vital or no matching record. A dash is not zero. Never substitute an origin-level observation for a missing URL result or treat simulated ad states as field evidence. Missing configuration produces `not-configured` without any requests. Run `node --test scripts/report-crux.test.mjs` for the mocked contract.

The workflow remains dormant until one canonical production origin is selected. PageSpeed Insights, Search Console, and CrUX Vis are valid manual views of the same broader field system.

## Objectives and response process

At the 75th percentile, segmented by mobile and desktop:

- LCP ≤ 2.5 seconds;
- INP ≤ 200 milliseconds;
- CLS ≤ 0.1.

FCP and TTFB are retained as diagnostic metrics, not additional Core Web Vitals claims.

When a regression appears:

1. confirm whether it is lab, one local browser, page-level CrUX, or origin-level CrUX evidence;
2. identify the affected release, route group, form factor, and collection window;
3. reproduce under controlled Lighthouse/DevTools conditions;
4. inspect bundle, request, main-thread, rendering, and layout evidence;
5. fix the smallest responsible seam and rerun all relevant gates;
6. monitor later field windows rather than declaring recovery from one lab run.

Ad-enabled performance, if ever authorized, must be measured as a separate configuration and cannot weaken the no-source-access boundary.
