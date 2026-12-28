# Open Mermaid V2 implementation plan

Use the [V2 strategy and review](V2_PLAN.md) for the evidence, business assumptions, and performance targets. This is the engineering backlog for the V1 baseline at `2666d43`. All items start open. Proposed paths, interfaces, and test commands become available in the work item that creates them.

## Start with V2-01

Open the first change against the existing ad-off build. Add a browser benchmark that records the current behavior before changing any production code. Run it against the baseline and attach the results. Use the same fixtures and artifact checks for subsequent comparisons.

| Phase                              | Work items      | Start condition                                      | Deliverable                                         |
| ---------------------------------- | --------------- | ---------------------------------------------------- | --------------------------------------------------- |
| 1. Measurement and origin handling | V2-01 to V2-04  | Start now                                            | Reproducible reports and working dual-host controls |
| 2. Editor speed                    | V2-05 to V2-08  | V2-01                                                | Measured renderer and storage improvements          |
| 3. User journey                    | V2-09 to V2-11  | V2-01                                                | Direct paths to exact, usable examples              |
| 4. Agency readiness                | V2-12 to V2-15  | Start account and domain preparation now             | Reversible, validated agency candidate              |
| 5. Discovery                       | V2-16 to V2-18  | Research now, publish after route and content checks | First content batch, utility pages, search reports  |
| 6. Controlled monetization         | V2-19 and V2-20 | V2-15 and release checks                             | Launch evidence and placement decision              |

Work on independent rows in parallel. Merge changes to `EditorApp.tsx` in small steps. Land the example resolver before the preview handoff. Land the renderer asset contract before testing family-specific loading. Keep the ad-off release deployable throughout.

Record the change, test evidence, measured delta, remaining gaps, and rollback target for each completed ID. Assign work by role. One person can cover several roles.

## Phase 1. Measure the product and fix origin handling

### V2-01. Establish a repeatable browser baseline

**Owner** Performance engineering. **Depends on** the current checked artifact.

Start with `tests/e2e/performance.spec.ts` for the source selector and JavaScript budget. Use `tests/e2e/mermaid-render-contract.spec.ts` for the ready state and frame selector. Keep the plain startup test intact. Record explicit launches as separate scenarios.

1. Add a dedicated benchmark script, proposed `scripts/benchmark-editor.mjs`, and `pnpm performance:editor`. Reuse the installed Playwright browsers. Serve the verified artifact on loopback. Keep benchmarks separate from ordinary functional test timeouts.
2. Cover a new workspace, a returning user, template and guide links, a synthetic V1 share, and a large library. Until guide links work, record the wrong-example outcome. Include flowchart, sequence, Gantt, a complex valid fixture, invalid-to-valid recovery, and a near-limit import.
3. Run an unthrottled desktop at 1440 × 900 and a phone viewport at 390 × 844. For historical comparison, repeat the slower profile at desktop width. Use gzip, 100 ms added latency, 4 Mbps per response, and 4× CPU slowdown. Record the actual CPU and network settings. Check the iframe transfer separately. A parent-only throttle can miss it.
4. Run five clean contexts per case. Repeat navigation in each context for warm-cache results. Keep cold and warm samples separate. Save timings, resource bytes by frame, errors, and cache behavior in `reports/v2-performance/` with the commit, manifest digest, browser build, and device profile.
5. Report raw samples, median, and worst value. Report failures and timeouts explicitly. Run a small Chromium subset on pull requests and the full matrix before release. Compare candidate and baseline on the same runner. Start new timing checks as reports until repeated runs establish variance.

| Metric             | Start                                           | End                                                                         | Exclusions                           |
| ------------------ | ----------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------ |
| Source ready       | Navigation start                                | Correct draft in an enabled source control                                  | Loading text and empty shell         |
| Example visible    | Navigation start                                | Matching static image decoded and visible or first correct live SVG painted | Skeletons, unrelated welcome diagram |
| First live preview | Navigation start for a requested example        | Current revision ready with visible, fitted SVG and usable controls         | Static image, prior revision         |
| Explicit preview   | Render click or Preview tab                     | Same live result                                                            | User reading time                    |
| Update latency     | Last input in a burst                           | Next paint with the latest valid revision and ready status                  | Earlier queued responses             |
| Import and export  | Synthetic file selection or export confirmation | Correct draft ready or validated download complete                          | Human picker delay                   |
| Library load       | Navigation start                                | Active draft editable, then separately the complete searchable list         | Fixture seeding                      |

Keep manual click time separate during the V1 comparison. Use public UI events and test-only observers. Do not add a runtime reporting endpoint. Use synthetic documents only. Never store raw source, fragment contents, or document titles in benchmark output.

**Done when** the report distinguishes shell, static example, and live SVG. A deliberately delayed renderer changes the live metric without changing the source metric. A missing SVG fails the test even if the shell loads.

For the initial timing comparison, use the median for each flowchart, sequence, and Gantt fixture separately. Apply the [V2 targets](V2_PLAN.md#what-determines-v2-success) to the cold phone profile. Measure warm typing with the renderer already active. Pick the first three small, deterministic inputs from the corresponding starter sources and keep them fixed across runs. Compare the latest valid revision after a single label change and a burst of edits. Report the large fixtures separately. Keep field p75 independent of these lab samples.

### V2-02. Cover public content, field reports, and local diagnostics

**Owner** Performance engineering. **Depends on** V2-01 for comparison.

- Extend `lighthouserc.static.json` with `/guides/flowcharts/`, `/templates/gantt-starter/`, and a complex example. Keep the editor and diagnostics suite. Check robots and canonical behavior separately on an indexed test build.
- In `src/layouts/BaseLayout.astro`, distinguish route eligibility from active agency inventory. Restore opt-in local measurement on ad-off and inert detail pages. Keep the bootstrap off active inventory. Omitting a script does not isolate already-stored public-origin data. Minimize retained records and keep editor metrics on the editor origin.
- Provide an editor-local history control, summary, and clear action. Keep the public diagnostics page scoped to its own origin. Reuse `src/lib/performance/` on demand. Retain the bounded V1 schema and off default.
- Pass `PUBLIC_EDITOR_ORIGIN` through `.github/workflows/field-vitals.yml` to `scripts/report-crux.mjs`. Derive the editor URL from it. Fall back to the public origin only for a single-host build. Query the public origin and representative detail URLs separately where available. Keep `CRUX_API_KEY` in CI.
- Update [performance documentation](PERFORMANCE_MEASUREMENT.md). Distinguish missing data, per-URL results, origin-wide results, and simulated ad states.

**Done when** mocked CrUX requests use the correct phone and desktop URLs. Missing data produces an explicit unavailable result. Both origins can enable and clear their own local records. No Web Vitals leave the browser.

### V2-03. Prove hostname separation and protect existing libraries

**Owner** Platform engineering. **Depends on** no external domain for local tests.

1. Use two distinct test hostnames with the same verified artifact. Extend `scripts/verify-deployment.sh`, `scripts/check-deployed-browser.mjs`, and both Caddy profiles. Cover direct navigation and links generated by `src/lib/site/origins.ts`.
2. Check the routing table below. Exercise legacy public editor links with a query and a synthetic snapshot fragment. Verify the final browser URL, correct import, and cleanup. The fragment stays client-side.
3. Inventory prior editor origins before assigning the public hostname. For a new installation, use the isolated editor from day one. For an existing installation, prefer keeping its origin as the editor and choosing a fresh public origin. Otherwise keep legacy access free of provider scripts. Offer explicit local export and import, with document counts and content checks. Never silently delete the old store.
4. Test with an existing document, unsaved recovery record, two tabs, and a returning user after rollback. Avoid cross-origin storage bridges, parent-domain cookies, and a permanent redirect until the migration path is verified.

| Request                             | Public host                   | Editor host                               |
| ----------------------------------- | ----------------------------- | ----------------------------------------- |
| Guide or template HTML              | 200                           | 404                                       |
| `/editor/`                          | 308 preserving path and query | 200                                       |
| `/renderer/` and runtime            | 404                           | 200                                       |
| Approved preview images             | 200                           | Only the exact assets introduced in V2-10 |
| Advertising manifest and `/ads.txt` | 200 only in agency build      | 404                                       |
| Optional template-count GET         | Aggregate mode only           | Unavailable in split mode                 |
| Optional template-use POST          | Unavailable in split mode     | Aggregate mode only, strict origin        |

**Done when** an editor-origin canary stays inaccessible to public JavaScript, no agency resource runs on the editor, and previously saved work remains recoverable. Check the actual browser origins, storage, cookies, outgoing requests, and route status codes.

### V2-04. Correct optional template reporting

**Owner** Editor and collector engineering. **Depends on** V2-03.

- Move the opt-in from `src/pages/privacy.astro` to editor settings for split deployments. Link to those settings from public privacy information. Keep the preference, queue, and flush on the editor origin. Preserve opt-out, Global Privacy Control, and local clearing. Never infer consent from the public origin.
- Reuse `src/lib/telemetry/` and the V1 event schema. Emit once after a successful template creation. Do not count views, guide launches, failed saves, refreshes, or retries as new uses.
- Split the Caddy telemetry handlers by hostname. Set `OPEN_MERMAID_TELEMETRY_ORIGIN` to the actual editor origin for POST. Retain the collector's exact origin comparison, API limits, deduplication, thresholds, and prior-day rounding. Keep both endpoints on the same host for the supported single-host, ad-off profile.
- Update `.env.example`, [aggregate deployment instructions](AGGREGATE_TELEMETRY.md), `scripts/verify-telemetry-deployment.sh`, and `tests/e2e/telemetry.spec.ts`. Test a public GET and an opted-in editor POST through the real dual-host proxy.

**Done when** the public toggle cannot enable the editor, opt-out clears queued events, and the editor stays usable through collector failure. Wrong-origin POST fails. The catalogue hides stale or sparse counts. The off artifact contains no telemetry runtime.

## Phase 2. Reduce time to a working diagram

### V2-05. Schedule renders by user intent

**Owner** Editor engineering. **Depends on** V2-01.

1. Update `PreviewPane.tsx` and `EditorApp.tsx`. Submit explicit render, document selection, and requested example work immediately when the frame is ready. Keep the plain source-first entry lightweight.
2. Compare a short typing delay of 80 to 120 ms with the existing 280 ms. Treat these as experiment settings. Suppress incomplete IME composition. Back off for large or slow renders. Keep autosave timing independent.
3. Coalesce superseded render requests while retaining one serialized Mermaid operation. Preserve viewport commands. Invalidate exports at edit time. Ignore stale results and errors, including responses received during the debounce window or sanitizer import.
4. Profile `frame-runtime.ts` parse, render, sanitize, and layout separately. Profile the parent sanitization in `client.ts`. Preserve authoritative validation, strict settings, and both sanitizers. Overlap independent work only after render intent.

**Done when** small updates meet the 200 ms median goal in the agreed fixture profile. Rapid typing ends on the newest revision. Invalid edits preserve the prior image and disable stale exports. Timeout, reset, pan, fit, fullscreen, and touch tests still pass.

### V2-06. Cache the renderer safely

**Owner** Build and platform engineering. **Depends on** V2-01 and V2-03 routing tests.

- Replace the stable runtime URL in `src/pages/renderer/runtime.js.ts` and `src/pages/renderer/index.astro` with a build-generated, content-hashed classic script under a renderer-specific path. Keep the sandboxed loader and revalidating frame HTML. Resolve assets from the build output only.
- Update CSP injection, artifact verification, bundle accounting, Nginx, portable headers, both deployment checks, and the deployed browser smoke. Apply immutable caching only to successful fingerprinted responses. Preserve renderer-specific response headers and public-host denial.
- Test an unchanged rebuild, a changed runtime, an old open tab during a deployment, missing chunks, and rollback. Retain old assets through the transition or reload the frame once against fresh HTML. Never discard the draft on failure.

**Done when** an unchanged warm navigation reuses cached bytes. A runtime change changes the filename and reference. A missing asset gets a real uncached 404 and a recoverable UI. Two identical builds produce identical manifests.

### V2-07. Compare full and family-specific renderer builds

**Owner** Rendering engineering. **Depends on** V2-05 and V2-06.

- Use the optimized full classic runtime as the control. Prototype a smaller common entry plus locally hosted family chunks for flowchart, sequence, and Gantt. Inspect the pinned Mermaid package's supported entry points and any shared layout cost first.
- Keep family selection inside the sandbox. Resolve only fixed local assets. Do not derive a script URL from arbitrary text. Preserve support for frontmatter, comments, aliases, experimental types, and unknown directives. Fall back once to the full runtime when selection or loading fails. Surface real syntax errors.
- Test opaque-origin loading and CSP in Chromium, Firefox, and WebKit. Compare cold bytes including shared dependencies, CPU, timing, duplicate loading, and family switching. Run every template fixture, security corpus, and export test on both paths.
- Record the decision in [the ADR log](DECISIONS.md). Adopt splitting only if it improves end-to-end timing with equivalent behavior. Reject a prototype that needs weaker isolation, a runtime CDN, or unmaintainable Mermaid internals.

**Done when** the comparison and decision are recorded. Report the 400 KB target separately from actual time. If splitting loses, ship the full cached runtime with scheduling and visual improvements. Report any remaining target miss.

### V2-08. Keep large libraries responsive

**Owner** Storage engineering. **Depends on** V2-01.

- Seed 1, 100, and 1,000 synthetic documents with mixed source sizes. Measure startup, search, switching, per-keystroke blocking, autosave, and recovery. Include a near-50,000-character draft. Measure `repository.list()`, list rendering, and `writeRecoveryJournal()` separately.
- If reading all sources dominates, add an optional local summary query ordered by updated time and ID. Fetch the selected source first. Retain V1 `DiagramRepository` compatibility and full-source search through bounded, cancellable batches. Test both IndexedDB and volatile storage.
- If journal writes dominate, reduce redundant serialization first. Preserve exact recovery on immediate navigation, reload, storage denial, and tab conflict. Require a tested upgrade and rollback path before a database version change.

**Done when** before-and-after reports show the cost at each size. New and recovered drafts survive switching, shutdown, deletion undo, and concurrent edits. Keep the simpler implementation wherever measurement shows no benefit.

## Phase 3. Open the exact example immediately

### V2-09. Resolve public examples into editor drafts

**Owner** Editor and content engineering. **Depends on** V2-01 and the host contract in V2-03.

1. Preserve `/editor/?template=<slug>` and legacy starter IDs. Add `/editor/?guide=<slug>` using `editorHref`. Resolve an allowlisted slug to a reviewed example with kind, slug, title, source, and preview asset. Generate this deferred lookup from `src/data/templates.ts` and `src/data/guides.ts`. Keep guide prose out of the editor bundle.
2. Give a versioned share fragment precedence over query parameters. On invalid shares, report the error without falling through to an example. Treat conflicting or unknown example parameters as invalid. Never parse source, HTML, or remote URLs from public query parameters.
3. Create a new local document through the existing bootstrap save path. Preserve the selected draft on failure. Remove consumed parameters with `history.replaceState` only after success. Preserve deferred-load retry. Count a successful template use only through V2-04 when enabled.
4. Update both detail routes under `src/pages/`. Put the primary action near the title and keep a second action by the source for readers who scroll. Rename **Open a blank editor** if it reopens the last document.

**Done when** every guide and template opens a new document with byte-identical source. Reload never duplicates it. Test URL precedence, failed loads, unavailable storage, and existing work. Verify the primary action fits in the first 844 px at both review widths without obscuring the diagram.

### V2-10. Hand off from static image to live preview

**Owner** Editor and platform engineering. **Depends on** V2-05 and V2-09.

- On an explicit example launch, start the local renderer as soon as practical alongside document setup. Wait for the correct revision before submitting source. Preserve deferred startup on a plain editor visit.
- Reuse the release-generated example SVG as an image, never inline markup. Serve only reviewed assets from the editor origin through a generated asset list or dedicated fingerprinted asset directory. Update both Caddy profiles and [static example checks](../scripts/check-static-examples.mjs). Avoid requests to the public advertising hostname.
- Show the image only while the matching maintained source and appearance are unchanged. Use the build-time source digest to prevent mismatches. Remove it on edit, theme change, or document switch. Label the temporary view **Example preview**. Keep live controls, SVG copy, and image export unavailable until the current live revision succeeds.
- Replace the image in the same reserved area once the fitted interactive diagram is visible. If the image fails, continue rendering. If the renderer fails, preserve source and expose retry. Keep user-authored snapshots out of the static image path.
- On narrow screens, open requested examples in Preview with an obvious Source action. Keep ordinary typing in Source. Avoid moving focus or reopening the keyboard when rendering finishes.

**Done when** slow, missing, and cached assets never display an unrelated example. Test editing during load, stale results, manual retry, and a second template. The first-live metric never counts the static image. Recheck the 2-second objective on the cold profile.

### V2-11. Improve reading, navigation, and recovery

**Owner** Frontend and accessibility engineering. **Depends on** V2-09. Verify final interaction after V2-10.

- In `StaticDiagramExample.astro`, reserve the real aspect ratio from generated dimensions. Test eager loading for the leading example when it is an LCP candidate. Leave related images and catalogue tiles lazy. Each catalogue tile retains its own thumbnail, including filtered, grouped, sorted, and JavaScript-disabled views.
- Keep the example near its action. Reduce excessive vertical space and move implementation details below the task. Preserve source selection, keyboard navigation, search URL state, and accessible descriptions. Keep ads away from editor actions.
- Map common syntax and pasted-wrapper failures to actionable messages. Preserve the original text, line information where available, and undo. Keep cleanup local and never send errors to third parties.
- Extend `editor-layout.spec.ts`, `source-cleanup.spec.ts`, `template-catalogue.spec.ts`, and `static-and-accessibility.spec.ts`. Cover 320 px, mobile touch, desktop splitter resizing, 400% zoom, reduced motion, forced colors, and keyboard and screen-reader use.

**Done when** a fresh visitor can find the example, edit it, recover from a syntax error, export, and reopen a share. No serious or critical axe findings, clipped controls, or unexpected layout movement remain in the tested flows.

## Phase 4. Prepare agency advertising

Use [the production runbook](PRODUCTION_ADS_ROLLOUT.md) for operator steps. Keep the editor fully usable with ads and telemetry off. A successful build does not activate inventory.

### V2-12. Prepare the account and verify ownership

**Owner** Account owner, privacy reviewer, and operations. **Depends on** V2-03 before production routing.

1. Select the canonical public and editor origins. Complete name, contact, domain, license, and launch-region review. Verify both HTTPS endpoints with the ad-off release. Archive the image digest and matching Caddy configuration.
2. Add an optional, separately validated AdSense ownership meta tag only to the canonical public home page. Use the account-provided value through controlled build configuration. Keep ordinary off builds byte-clean. Test the verification-only variant for zero scripts, placements, advertising requests, consent requests, or CSP relaxation. Remove the tag later only if provider instructions allow.
3. Use [AdSense site verification](https://support.google.com/adsense/answer/12131223). Resolve account tasks and policy issues. Record site approval before live serving. Create one manual responsive display unit. Disable Auto ads and refresh.
4. Compare the generated seller line with the account record. The [current generator](../scripts/write-advertising-manifest.mjs) hardcodes `DIRECT`. This describes control of the seller account, independently of who supplies the creative. If an intermediary controls it, follow [Google's seller relationship rules](https://support.google.com/adsense/answer/9785052) and update the generator and tests before promotion.

**Done when** ownership can be verified without serving ads. Record separate evidence for site approval, the authorized seller, and the public unit IDs. Keep reporting credentials outside the build.

### V2-13. Define one placement and policy contract

**Owner** Build and security engineering. **Depends on** V2-03. Use synthetic IDs locally.

- Consolidate route eligibility, origin validation, provider, seller record, and policy version across `src/lib/advertising/`, `AgencyAdSlot.astro`, `scripts/validate-release-env.mjs`, `scripts/inject-csp.mjs`, and manifest generation. Preserve independent negative tests. Reject invalid placeholder, hostname, account, and indexing combinations.
- Derive expected inventory independently from approved route data. Compare actual HTML and the advertising manifest with that list. Today both the writer and checker discover placements from rendered markers, so an omitted placement can go unnoticed. Fail on missing, duplicated, or extra placements. Verify IDs, account hash, origins, and mode against release inputs.
- Bind the ad mode and inventory digest to deployment provenance in `scripts/dist-manifest.mjs`. If the schema changes, update readers, tests, and deployment scripts together. Keep provider values out of the editor dependency graph.
- On active inventory pages only, align document and response referrer policies with [Google's guidance](https://support.google.com/adsense/answer/14660912). Test `strict-origin-when-cross-origin` in HTML, Docker, Caddy, and portable hosting. Preserve `no-referrer` elsewhere, including first-party telemetry.
- Compare the existing hashed loader with [Google's documented nonce policy](https://support.google.com/adsense/answer/16283098). Verify actual support before launch. If a per-response nonce is necessary, design a public-only edge option with fresh matching header and markup. Never embed a fixed nonce in static output. Keep the static ad-off path intact.

**Done when** the build matrix below passes, including negative mutations. The editor and renderer policies remain restrictive. Record any unresolved provider compatibility as an agency release blocker.

### V2-14. Verify consent, sizing, and provider failures

**Owner** Privacy reviewer and frontend engineering. **Depends on** V2-13 for integration.

- Configure one [consent management platform](https://support.google.com/adsense/answer/16918505) for the approved regions. Review European and US messages, purposes, vendors, retention, restricted processing, withdrawal, and privacy contact details. Update the actual public notice. Treat product telemetry consent as independent.
- Document the permitted requests and storage for each state before changing the loader. Distinguish CMP initialization from ad serving. Use the supported provider sequence, including any bootstrap needed to show the CMP. Prevent disallowed serving if consent is pending or unavailable. Verify actual behavior through network capture.
- Test the [automatic European revocation link](https://support.google.com/adsense/answer/10959060) and applicable US choices. Add a supported reopening control only where access is missing. Never load a CMP on the editor.
- Reserve the slot before the loader executes. Use [supported responsive sizes](https://support.google.com/adsense/answer/9183363) that fit the available article width. Review the current 90 px desktop and 100 px compact boxes. Avoid cropping creatives with hidden overflow. If no supported size fits, omit that request. Preserve reading position through no-fill and failure.
- Compare the current immediate load with provider-supported delayed loading for below-fold inventory. Preserve consent availability. Queue each approved unit at most once. Leave navigation and content functional on script failure.

**Done when** the consent matrix covers pending, accepted, denied, managed, withdrawn, restricted, blocked, no-fill, and outage states. Verify focus, reopening, layout, storage, and permitted network behavior in each applicable state.

### V2-15. Rehearse a candidate without live inventory

**Owner** QA and operations. **Depends on** V2-02, V2-10, V2-13, and V2-14.

1. Run `tests/e2e/advertising.spec.ts` in CI for placeholder and synthetic agency builds. Keep the wrong-origin test. Add an isolated matching-origin fixture that intercepts every external request before navigation. Fulfill only reviewed mocks locally. Fail on unhandled egress. Never direct automation at real ad units.
2. Simulate delayed consent, fill, oversized creative, rejection, no-fill, blocker, and script timeout. Measure bytes, long tasks, LCP, layout shifts, and viewability geometry. Label simulated results. Use matched ad-off pages as controls.
3. Capture synthetic editor canaries across navigation, sharing, and export. Check outgoing requests, headers, cookies, and messages for leakage. Verify zero ad or CMP requests on the editor and zero editor traffic to advertising hosts.
4. Package and verify both candidates through Docker and Caddy. Rehearse switching back to the immutable off image while keeping the editor origin and test documents intact.

**Done when** CI and deployment evidence cover both hostnames, all permitted route types, and rollback. Document which checks still require a real approved account. Mock success cannot establish provider approval or live compliance.

## Phase 5. Grow useful public content

### V2-16. Publish the first task-focused collection

**Owner** Content and frontend engineering. **Depends on** V2-09 for editor links. Research can start immediately.

1. Map existing slugs to reader questions. Identify gaps before adding pages. Start with a release Gantt recipe, OAuth sequence, and database relationship example. Update an existing page when it answers the same question. Add a troubleshooting guide for fenced, malformed, or tool-generated Mermaid input.
2. For each page, provide a specific problem, a tested diagram, accessible prose, visible source, editing steps, common errors, and related links. Include `accTitle` and `accDescr` guidance where useful. Review technical accuracy and originality.
3. Add catalogue entries to `src/data/templates.ts` and guides to `src/data/guides.ts`. Set stable slugs, maturity, facets, keywords, and rank. Keep `src/lib/mermaid-language/catalog.ts`, the telemetry allowlist in `src/lib/telemetry/catalog.ts`, and `services/telemetry/catalog.json` aligned. Coordinate the version with the collector when the allowlist changes. Verify mixed-version failures never block editing.
4. Build locally, regenerate with `pnpm examples:generate`, inspect the changed images, rebuild, then run `pnpm examples:check`. Verify every new tile at both theme extremes. Recheck bundle cost, search, filters, grouping, history, and sort fallback.
5. Review the new URLs against the inventory allowlist. V1 eligibility follows the route pattern. Avoid adding unreviewed monetized content when publishing new pages.

**Done when** the first collection passes the render contract, exact editor handoff, thumbnails, internal links, accessibility, and metadata checks. Select the next batch using the [content priorities](V2_PLAN.md#organic-acquisition-and-utility).

### V2-17. Reuse editor capabilities for utilities

**Owner** Editor and content engineering. **Depends on** V2-09 and V2-11.

- Start with a validator and a source cleaner. Follow with SVG and PNG conversion. Defer formatting until a source-preserving subset has demonstrated round-trip safety.
- Prerender explanatory public routes with sample input, expected output, limitations, and an editor action. Pass only an allowlisted tool name. Keep user input, files, and results on the editor origin. Do not include the editor runtime in public pages.
- Resolve the tool at startup without mutating an existing draft. Reuse the sandbox parse operation, normalization report, undo history, and current-revision export helpers. Require explicit confirmation for edits and downloads. Keep error input available when validation fails.
- Test malformed input, malicious labels, Markdown wrappers, Unicode, oversized payloads, and unsupported syntax. Preserve comments and semantics for supported formatting. Leave unsupported input unchanged.

**Done when** utilities work with both optional services disabled. No utility transmits input or creates an indexable user-specific URL. Every utility retains a clear way back to the full editor.

### V2-18. Verify discovery and choose the next batch

**Owner** Content and operations. **Depends on** V2-16, then repeat for V2-17.

- Check canonical and Open Graph URLs, visible breadcrumbs, truthful JSON-LD, sitemap, robots, and `llms.txt` against generated routes. Keep previews noindexed. Exclude private state and catalogue query variants from the sitemap. Honor the split editor origin.
- Check HTML without JavaScript, deep links, topic coverage, duplicate titles, and orphan pages. Keep legacy slugs working. Recheck accessibility and Lighthouse on one page per new layout.
- When the domain is verified, use aggregate search impressions, clicks, queries, and landing pages to identify unmet demand. Keep an editorial record of topic, URL, publication date, and observed outcome. Do not infer visits to the editor from search clicks.

**Done when** the report identifies pages to improve, consolidate, or expand. If field data is unavailable, document that and prioritize observed usability problems.

## Phase 6. Measure a controlled launch

### V2-19. Activate one approved placement in a controlled window

**Owner** Operations, privacy reviewer, and account owner. **Depends on** V2-12 through V2-15, approved content inventory, and the applicable [release checklist](RELEASE_CHECKLIST.md).

1. Follow the [production runbook](PRODUCTION_ADS_ROLLOUT.md). Record the two hostnames, image digests, provider approval, CMP configuration, accepted vendor list, expected seller line, inventory, monitoring owner, and rollback decision maker.
2. Use the actual approved public origin for controlled validation. Verify the public seller record, guide, template, and editor isolation after deploying the candidate. Check response headers and HTML. Inspect the effective CSP in a browser.
3. Verify consent behavior on targeted browsers, the ability to reopen choices, provider requests, and no diagram leakage. Use permitted provider testing tools and normal observations. Never click ads or generate automated live impressions.
4. Keep one manual stripe per approved guide or template page. Confirm the expected unit reports in the provider dashboard as real traffic arrives. Track site and seller status separately from revenue. Keep a dated record of failures and provider changes.

**Rollback immediately** for an unexpected recipient, missing privacy choice, editor provider request, clipped creative, policy incident, or material performance regression. Restore the previous ad-off image and compatible edge settings. Verify HTTP success before checking both page bodies for absent ad markers. Check that the advertising manifest and agency-only seller file return 404. Reopen the same local document and share. Inspect Caddy and container logs.

**Done when** the live checks are recorded, the decision to continue or revert is explicit, and the operations owner can reproduce the rollback.

### V2-20. Decide whether more inventory is worthwhile

**Owner** Product and account owner. **Depends on** V2-19 and sufficient comparable traffic.

- Capture the baseline by page group, device, reporting period, and available consent state. Compare matched periods with similar traffic mix. Record changes to content, layout, and vendor settings. Flag low volume or overlapping field windows.
- Track provider requests, fill, measurable and viewable impressions, CTR, invalid traffic adjustments, page RPM, and finalized earnings. Keep reporting aggregate. Never join product event IDs, browser IDs, or diagram data.
- Calculate revenue per 1,000 eligible visits only with an approved aggregate visit denominator. Otherwise use provider page RPM and mark the visit metric unavailable. Review hosting cost, task completion, search traffic, and performance alongside revenue.
- Change one placement at a time only after separate approval. Start with a long-guide desktop rail if warranted. Keep catalogue and home experiments for later. Compare against the single-stripe baseline and record whether to keep, revise, or remove the change.

**Done when** the decision cites comparable measurements, remaining uncertainty, and guardrails. Insufficient evidence leaves the single-placement policy unchanged.

## Verification and release handoff

### Reproduce the V1 reference

Use the pinned Node version from `.node-version` and pnpm from `package.json`. Use a clean checkout without deployment overrides. These commands rebuild local `dist/`. Preserve reviewed candidates separately.

```bash
corepack enable
pnpm install --frozen-lockfile --ignore-scripts
export PUBLIC_INDEX_SITE=false
export PUBLIC_AD_MODE=off
export PUBLIC_TELEMETRY_MODE=off
pnpm build
pnpm test:metadata
pnpm test:independence
pnpm test:artifact-contract
sha256sum dist/openmermaid-artifact-manifest.json pnpm-lock.yaml
node -e "const m=require('./dist/openmermaid-artifact-manifest.json'); for(const p of ['examples/templates/','examples/guides/']) console.log(p,m.files.filter(f=>f.path.startsWith(p)).length)"
```

The metadata command reports HTML count, static example count, and bundle sizes. Repeat V2-01 to obtain new browser timings. Never substitute stored Lighthouse scores for a fresh run.

### Select a build profile

Keep the same exported environment for build and checks. Use separate clean build directories or CI jobs per profile. Every build overwrites its own `dist/`. Reuse the tested artifact within each profile.

| Profile             | Inputs                                                                                        | Expected evidence                                                                           |
| ------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Default             | Both modes off, unindexed                                                                     | No provider, placement, telemetry, or relaxed policy                                        |
| Two-host foundation | Final origins, indexed, both modes off                                                        | Editor routing, storage continuity, correct canonical links, optional verification tag only |
| Layout preview      | `PUBLIC_AD_MODE=placeholder`, unindexed, telemetry off                                        | Reserved inert stripe, no provider traffic                                                  |
| Aggregate           | `PUBLIC_TELEMETRY_MODE=aggregate`, ads off                                                    | Opt-in POST, public counts, denied routes, queue recovery                                   |
| Synthetic agency    | Indexed, isolated origins, test IDs from the CI advertising job, provider network intercepted | Exact inventory, seller record, policy, consent simulations, negative cases                 |
| Combined            | Synthetic agency with aggregate telemetry                                                     | Both boundaries hold, no advertising data enters the collector                              |
| Live candidate      | Real release inputs supplied through the runbook                                              | Exact signed-off artifact, current operator evidence, reversible deployment                 |

Use `pnpm build` for unindexed profiles and `pnpm build:release` for indexed candidates. Verify invalid combinations fail. Test indexed placeholders, unindexed agency mode, malformed IDs, HTTP origins, a shared hostname with different ports, stale manifests, and missing slots.

### Run the checks for each change

| Scope                 | Existing commands and evidence                                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Source and contracts  | `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test:unit`, `pnpm test:ci-config`                                                  |
| Artifact              | `pnpm test:metadata`, `pnpm test:advertising`, `pnpm test:independence`, `pnpm test:artifact`                                                |
| Browser               | `pnpm exec playwright test` against the built default profile. Use the matching spec and environment for other profiles                      |
| Rendering             | `mermaid-render-contract.spec.ts`, `renderer-security.spec.ts`, `interaction-export.spec.ts`, and `editor-layout.spec.ts` under `tests/e2e/` |
| Privacy and ads       | Extend `telemetry.spec.ts` and `advertising.spec.ts` with the host and provider cases above                                                  |
| Lab and field         | `pnpm lighthouse` on controlled local artifacts, the proposed V2-01 benchmark, and `pnpm performance:crux` when configured                   |
| Delivery              | `pnpm test:deployment:browser`, `pnpm test:compliance`, and `pnpm audit --prod`. Retain the image scan and SBOM                              |
| Separate rebuild jobs | `pnpm test:build-reproducibility` and `pnpm test:telemetry-deployment`. These jobs may replace the current artifact                          |

Use Chromium for repeated timings. Check behavior in Firefox, WebKit, mobile WebKit, and current target browsers, including actual iOS Safari for touch and consent. Record manual coverage and unavailable cases separately. Keep the renderer hostile-input corpus, cross-tab conflicts, delete undo, sharing, and export dimensions in release testing.

### Record each release decision

For each artifact, retain its work item IDs, commit, lock digest, profile, manifest digest, image digest, browser versions, fixture versions, reports, unresolved issues, reviewer, and rollback reference. Store only redacted evidence. Keep the manifest-backed artifact as the deployment unit.

- **Ad-off V2** can ship independently when the applicable phase 1 to 3 checks and general release checks pass. Record performance exceptions explicitly. Keep unproven experiments out of the release.
- **Content batches** can ship independently after their checks. Collection goals are planning estimates.
- **Agency activation** requires the phase 4 evidence and the controlled phase 6 decision. If aggregate reporting is unavailable, leave it off. Editor use must continue through either service's failure.
