# Open Mermaid V2 strategy and service review

Reviewed 2026-12-28 against repository revision `2666d43`. This document records the review and proposed V2 outcomes. The [V2 implementation plan](V2_IMPLEMENTATION_PLAN.md) breaks the work into independently testable changes. V1 remains the implementation baseline. Advertising and aggregate telemetry default to off.

## Product direction

Make Open Mermaid the fastest convenient path from finding an example to editing, sharing, or exporting a working diagram. A visitor should see the right example, select **Use this template** or **Edit this example**, and immediately recognize the same diagram in the editor. Returning users should be able to go straight to their local work.

Keep diagram processing free, local, and independent of accounts, third-party APIs, and advertising availability. Fund the service through useful public content with measured agency advertising. Someone who bookmarks the editor may never generate an ad impression. The business depends on repeat demand for guides, examples, and tools. Never force a detour through an ad page.

## Service assessment

| Area              | Finding                                                       | V2 priority                     |
| ----------------- | ------------------------------------------------------------- | ------------------------------- |
| Architecture      | Strong separation between static content and local work       | Preserve                        |
| Static pages      | Small bundles and good historical lab results                 | Maintain and cover detail pages |
| Editor startup    | Fast path to editable source                                  | Protect                         |
| First render      | Full Mermaid download dominates a cold preview                | Critical                        |
| Subsequent edits  | Fixed wait dominates small changes                            | High                            |
| User experience   | Actions require scrolling and examples lose context           | High                            |
| Privacy           | Host separation is sound, preferences and migration need work | Critical                        |
| Advertising       | Partial adapter and deployment checks, no live evidence       | Critical before activation      |
| SEO and discovery | Good metadata, limited task coverage                          | High                            |
| Measurement       | Shell tests leave interaction and field gaps                  | High                            |
| Infrastructure    | Appropriate for low operating costs                           | Maintain                        |
| Revenue           | No evidence yet for viewability or earnings                   | Validate before expanding       |

## Architecture to retain

| Owner                                                | Responsibilities                                                                               | External traffic                                                                                                     |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Public hostname, for example `openmermaid.<tld>`     | Prerendered home, catalogue, guides, examples, reference, tutorials, policy pages              | Approved agency and consent code only on eligible detail pages. Optional aggregate counts on the catalogue           |
| Editor hostname, for example `app.openmermaid.<tld>` | Source, preview, storage, snapshots, cleanup, import, export, and interactive utilities        | Local assets and optional first-party, opted-in template reports only. Zero advertising or consent-provider requests |
| Optional aggregate collector                         | Accept a narrow event schema, deduplicate, retain bounded totals, and publish coarsened counts | Loopback service behind exact same-origin routes. No diagram processing                                              |
| Agency dashboard                                     | Requests, fill, viewability, clicks, adjustments, and revenue                                  | Provider reporting remains separate from product telemetry                                                           |

The TLD is undecided. Keep Astro static output, strict TypeScript, a Preact editor island, native text input with optional CodeMirror, IndexedDB, and local Mermaid rendering. Package the tested `dist/` in the hardened static Docker image. Host Caddy owns HTTPS, compression, and routing for both hostnames. No application server is needed for the editor.

[Browser storage belongs to an origin](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy). A path split alone would let scripts on a monetized page access documents saved on that origin. If the editor has ever run on the proposed public origin, preserve access to the old library and keep agency code away from that origin. A redirect cannot migrate IndexedDB.

Keep the sandbox at `allow-scripts`, strict Mermaid configuration, revision checks, bounded work, and both SVG sanitization boundaries. Preserve the full pinned diagram catalogue, source fidelity, last-valid preview, export safety, and accessible interaction. Keep shared snapshots on the editor origin. No document content, titles, filenames, identifiers, queries, or fragments belong in advertising or telemetry.

## Evidence from the review

### Artifact and existing reports

The reviewed ad-off, telemetry-off artifact had 146 manifest entries and 5,795,825 bytes across all routes and assets. The SHA-256 of `dist/openmermaid-artifact-manifest.json` was `c9372592fc55ae96b195bc4e50c7da75c2d3891ce2dc204264679a6cfb92a989`. This identifies the local artifact. Its manifest does not establish a source commit.

| Inventory or bundle                                  |  Measured value |
| ---------------------------------------------------- | --------------: |
| Generated HTML pages                                 |              54 |
| Template pages with source-faithful examples         |              37 |
| Guides with worked examples                          |               7 |
| Application JavaScript across all asset chunks, gzip |   207,099 bytes |
| Application CSS, gzip                                |    11,506 bytes |
| Catalogue interaction JavaScript, gzip               |     2,730 bytes |
| Full isolated renderer, gzip                         |   957,374 bytes |
| Full isolated renderer, decoded                      | 3,458,197 bytes |

The application total includes deferred chunks. The renderer is separate. The Gantt deep link loaded 142,206 decoded parent JavaScript bytes before the render click. That path includes the requested template catalogue.

The stored July 2026 Lighthouse reports showed representative scores of 100 in all four categories on the home page, both indexes, about, privacy, security, editor, and performance pages. They predate the latest work, skip crawlability and robots audits, and contain no live agency evidence. The stored CrUX report had no configured canonical origin. Production field performance remains unknown.

### Browser experience

Fresh Chromium contexts opened `/editor/?template=gantt-starter` at 1440 × 900. Source time ran from navigation to the textarea appearing. Preview time ran from the manual render click to the application's ready state. It excludes the time a person spends finding the button.

| Measurement                            | Local desktop | Slower lab profile |
| -------------------------------------- | ------------: | -----------------: |
| Source appears, median of three        |        141 ms |           1,018 ms |
| Render click to ready, median of three |        368 ms |           2,513 ms |
| Small subsequent Gantt edit to ready   |  About 300 ms |         Unmeasured |

The slower profile used gzip, approximately 4 Mbps per response, 100 ms added latency, and 4× CPU throttling. It simulated a slow connection at desktop width. The renderer resource alone took about 2.1 seconds. The warm Gantt check used four newline edits at normal CPU speed. These small samples indicate where to investigate. They do not establish field percentiles or real mobile performance.

The first example-specific editor action fell below the initial viewport on all 44 detail pages at both tested sizes. Values are median distances from the document top after the image decoded.

| Page group   | 390 × 844 | 1440 × 844 |
| ------------ | --------: | ---------: |
| 37 templates |  1,572 px |   1,925 px |
| 7 guides     |  1,418 px |   1,459 px |

The [guide action](../src/pages/guides/%5Bslug%5D.astro) opens the generic editor. The [template action](../src/pages/templates/%5Bslug%5D.astro) passes a slug, but the desktop preview waits for an edit or click. The Gantt image was the largest contentful paint element at both widths. The [example component](../src/components/static/StaticDiagramExample.astro) marks every image lazy. Preserve lazy catalogue thumbnails while testing eager loading for prominent examples.

## What determines V2 success

The existing [startup test](../tests/e2e/performance.spec.ts) protects the source editor. It deliberately excludes the renderer. The [renderer build](../src/pages/renderer/runtime.js.ts) packages every family in one classic script. The [preview](../src/features/editor/PreviewPane.tsx) waits 280 ms even for an explicit first render. A large library also means reading every document before the editor becomes usable and writing a synchronous recovery journal during edits.

The lowest-risk improvements are a faithful static preview while the live renderer starts, parallel loading, faster edit feedback, and reusable immutable renderer assets. Family-specific loading deserves a measured prototype. A full-runtime fallback protects unsupported or ambiguous syntax. Security and compatibility take precedence over the prototype's size target.

| Metric                                        | V2 objective           | Meaning                                                                                      |
| --------------------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------- |
| Static Lighthouse performance                 | 100 goal, 98 floor     | Existing gate extended to representative details                                             |
| Editor and diagnostics Lighthouse performance | ≥95                    | Existing gate                                                                                |
| Accessibility, best practices, SEO            | 100 each               | Retain separate real indexing and manual accessibility checks                                |
| Initial source editor JavaScript              | ≤145,000 decoded bytes | Existing plain editor startup gate                                                           |
| Common diagram renderer                       | ≤400,000 gzip bytes    | Prototype target for all required first-render chunks                                        |
| Source ready                                  | ≤1,000 ms              | Proposed cold mobile lab target                                                              |
| First interactive preview                     | ≤2,000 ms              | Proposed cold mobile lab target for common maintained examples                               |
| Small diagram update                          | ≤200 ms                | Last input to current preview, including debounce                                            |
| Ad-attributed layout shift                    | ≤0.02                  | Proposed per-load limit, aim for zero unexpected movement                                    |
| Editor advertising and CMP requests           | 0                      | All modes, including failures                                                                |
| Field LCP, INP, CLS                           | ≤2.5 s, ≤200 ms, ≤0.1  | p75 separately for phone and desktop, per [Core Web Vitals](https://web.dev/articles/vitals) |

Track initial source, first live render, updates, heavy libraries, large documents, import, and export separately. Compare public content with ads off and with each provider state. Keep lab, optional on-device diagnostics, and population field data separate. A whole-origin aggregate cannot establish the impact of an individual slot.

## Measurement and privacy gaps

- The [base layout](../src/layouts/BaseLayout.astro) omits the Web Vitals bootstrap from eligible details even when ads are off. The [static lab suite](../lighthouserc.static.json) also skips them.
- The [CrUX script](../scripts/report-crux.mjs) builds the editor URL from the public origin. The split deployment redirects that URL. Its field report needs the actual editor origin.
- The [public privacy preference](../src/pages/privacy.astro) cannot opt the editor into template reporting across origins. The [collector](../services/telemetry/src/server.ts) checks one POST origin. Move the preference and event submission to the editor. Limit public access to aggregate counts. Local performance history needs origin-specific controls too.
- The [agency slot](../src/components/advertising/AgencyAdSlot.astro) starts the provider immediately on an origin match. Its fixed height and hidden overflow risk clipping a responsive creative. A configuration attribute alone cannot prove the consent manager works.
- Google documents a [cross-origin referrer requirement](https://support.google.com/adsense/answer/14660912) and a [nonce-based CSP](https://support.google.com/adsense/answer/16283098). The site currently uses `no-referrer` and static script hashes. Resolve compatibility on inventory pages without relaxing the editor policy.
- Use the [ownership meta tag](https://support.google.com/adsense/answer/12131223) to seek approval before serving ads. Verify the [automatic European consent revocation link](https://support.google.com/adsense/answer/10959060) before adding custom UI. Confirm applicable US opt-outs separately.

## Advertising and economics

Start with Google AdSense through one manually placed unit per eligible page. The provider owns measurement. Consent decisions, blocking, fill, and invalid traffic affect results. Preserve access to content when ads fail. Keep direct sales, automatic placements, refresh, overlays, popups, and interstitials out of scope.

| Placement                                      | Desktop   | Mobile              | Decision         |
| ---------------------------------------------- | --------- | ------------------- | ---------------- |
| Template detail stripe                         | Yes       | Yes                 | Initial          |
| Guide detail stripe                            | Yes       | Yes                 | Initial          |
| Long guide side rail                           | Candidate | No                  | Later experiment |
| Catalogue stripe                               | Candidate | Evaluate cautiously | Later experiment |
| Contextual home banner                         | Evaluate  | Evaluate            | Later experiment |
| Editor, snapshots, import, export, and dialogs | No        | No                  | Excluded         |

Only the first two rows are in the current inventory. Further placements need a separate decision under [ADR-018](DECISIONS.md#adr-018-agency-advertising-runs-only-on-a-storage-isolated-public-origin). Keep actions visible and well separated from advertisements.

Monthly revenue scenarios in USD use monetized page views divided by 1,000 times an assumed page RPM. These examples do not predict traffic or earnings.

| Monthly monetized public page views | $2 RPM | $5 RPM | $10 RPM |
| ----------------------------------: | -----: | -----: | ------: |
|                              10,000 |    $20 |    $50 |    $100 |
|                             100,000 |   $200 |   $500 |  $1,000 |
|                             500,000 | $1,000 | $2,500 |  $5,000 |
|                           1,000,000 | $2,000 | $5,000 | $10,000 |

For placement decisions, compare finalized revenue per 1,000 eligible public visits alongside viewability, usability, and performance. That denominator includes unfilled and blocked visits. The current service has no visit counter. Report provider page RPM under its own name until a privacy-reviewed denominator exists. Avoid user IDs and session tracking. Use task completion studies and aggregate search trends as directional evidence of usefulness. Geography, demand, traffic quality, consent, and blockers affect yield.

## Organic acquisition and utility

| Content category                | Directional collection goal |
| ------------------------------- | --------------------------: |
| Diagram guides                  |                    30 to 40 |
| Practical templates and recipes |                         100 |
| Troubleshooting articles        |                          40 |
| Industry and use-case examples  |                          30 |
| Reference and cheat sheets      |                          15 |

Prioritize distinct questions with evidence of demand. One strong page may cover multiple topics. These goals do not gate a V2 release.

Start with system design, AWS architecture, Kubernetes deployments, OAuth sequences, database relationships, GitHub Markdown, release Gantt charts, repairing ChatGPT-generated Mermaid, SVG and PNG conversion, and syntax errors. Each page needs an accurate rendered example, visible source, explanation, troubleshooting, related links, and a working editor action. Keep a source-faithful thumbnail on every catalogue tile.

Offer validator, formatter, source cleaner, and SVG and PNG conversion entry points that reuse the editor. The public explanation stays static. User input and output stay on the editor hostname. Keep metadata, canonical URLs, sitemap, structured data, internal links, and the supplemental `llms.txt` index consistent with the visible material.

## Delivery sequence

| Phase                           | Outcome                                                         | Exit evidence                                                                              |
| ------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 1. Measurement and architecture | Establish reproducible baselines and correct origin handling    | Cross-host tests, interaction timings, and separate advertising lab reports                |
| 2. Editor speed                 | Reduce time to the first diagram and subsequent updates         | Cold and warm comparisons with unchanged security, fidelity, and storage behavior          |
| 3. User journey                 | Reach the exact editable example without searching or scrolling | Every example opens correctly, desktop and mobile flows pass                               |
| 4. Agency readiness             | Prepare a reversible, consent-aware AdSense deployment          | Approved provider configuration, isolation, failure tests, and rollback rehearsal          |
| 5. Discovery                    | Grow useful guides, examples, and tools                         | Valid pages, verified sources, and aggregate discovery evidence where available            |
| 6. Controlled monetization      | Evaluate one placement before expanding                         | Comparable provider reports, performance evidence, and an explicit keep or revert decision |

Begin phases 1 and 2 with measurements first. Domain planning, account preparation, and content research can proceed in parallel. Release editor improvements with advertising off while external approval is pending. The [production rollout](PRODUCTION_ADS_ROLLOUT.md) governs live changes.

### Release statechart

The ad-off candidate can ship independently. A simulation cannot authorize a production launch. The [production runbook](PRODUCTION_ADS_ROLLOUT.md) governs the separate approval and rollback decisions.

```mermaid
---
title: "Open Mermaid V2 release gates"
---
stateDiagram-v2
  s0: V1 reference
  s1: Parallel development
  s2: Ad-off candidate
  s3: Simulation passed
  s4: Launch authorized
  s5: One stripe under observation
  s6: Matched reporting periods
  s7: Retain one stripe
  [*] --> s0
  s0 --> s1: Record verified baseline
  s1 --> s2: Pass release checks
  s2 --> s3: Verify isolation, consent and rollback
  s3 --> s2: Cancel or roll back and verify
  s3 --> s4: Obtain provider, privacy and owner approval
  s4 --> s2: Cancel or roll back and verify
  s4 --> s5: Activate in approved window
  s5 --> s2: Cancel or roll back and verify
  s5 --> s6: Obtain enough comparable traffic
  s6 --> s2: Cancel or roll back and verify
  s6 --> s7: Review comparable traffic
  s7 --> s2: Cancel or roll back and verify
```

[Open the Mermaid source](release-model/chart.mmd). The pstack statechart check with TLC 1.7.4 explored 8 states and 16 transitions. All four invariants held and no deadlock was found. Live inventory requires rehearsal and approval, only the three live phases serve ads, review requires traffic evidence, and rollback clears approval and evidence. Four waits in the candidate, simulation-passed, observation and retention states are omitted from the drawing.

This model treats approvals, traffic quality and verified rollback as operator inputs. It does not check provider behavior, actual reachability, consent implementation, or eventual progress. Reproduce from the repository root with `STATECHART` set to the pstack skill's `scripts/statechart` executable and Java and TLC configured:

```sh
scratch=$(mktemp -d)
cp docs/release-model/{Release.tla,Release.cfg,view.mjs} "$scratch/"
"$STATECHART" "$scratch/Release.tla" --config "$scratch/Release.cfg" --view "$scratch/view.mjs" --out "$scratch/result"
diff -u docs/release-model/chart.mmd "$scratch/result/chart.mmd"
```

## Deferred investments

Defer a Rust or Wasm rewrite unless profiling justifies it. Defer server rendering of diagrams, accounts, cloud synchronization, collaboration, owner-funded AI, ChatGPT integration, additional networks, a custom advertising reporting backend, Kubernetes hosting, and a native mobile app. Retain the online-first model. Avoid adding a service worker solely to cache renderer code.

The [detailed plan](V2_IMPLEMENTATION_PLAN.md) defines the first change, parallel work, acceptance tests, and rollback decisions.
