# V3 verification record

## Current decision · December 29, 2026

**Local review only.** The application under test is `1769116`. Subsequent commits added tests and records, not changes to the application. The [implementation plan](V3_IMPLEMENTATION_PLAN.md) is the checklist. Older sections below describe earlier builds, not additional passes for this candidate.

| Items    | Evidence                                                                                                          | Remaining decision                                                                                                             |
| -------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| V3-01–10 | Catalogue, task matching, Finder, customization, save, recovery and export are implemented without an AI service. | Recheck the slower guide and import cases before expansion.                                                                    |
| V3-11–12 | [20 guided recipes](V3_TASK_REGISTER.md), 34 starters, 12 guides. The local review sheet covers all 20 defaults.  | Assign reviewers and record accuracy, counterexamples and appearance per batch.                                                |
| V3-13    | Simulations with 100 and 200 entries met the interaction budget.                                                  | No expansion approval. The actual count is 54.                                                                                 |
| V3-14    | 647 browser passes plus 12 fresh-profile file checks and one forced-colors keyboard check.                        | [Independent trials](V3_PILOT.md), [manual accessibility](ACCESSIBILITY.md) and physical iOS Safari still needed.              |
| V3-15–16 | Current-build measurements, default checks, local Hostinger packages and rollback inventories below.              | Repeat remaining CI and deployment rehearsals on the exact release revision. Obtain explicit release approval. No live change. |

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

## Pilot hardening

At `87eee10`, the first click after typing survived search blur. The usage event was split from the public catalogue so the editor package no longer pulled in the public UI when counts were enabled. All 32 focused pilot checks passed across Chromium, Firefox, WebKit and mobile WebKit, including failed saves, incoming snapshots and axe checks. Earlier broad Chromium and Firefox testing had 246 passes, 99 skips and one timeout opening a guide. That exhaustive test passed in isolation over all 49 examples. The full browser matrix still needs a clean release run.

Local release rehearsals used the application at `998237e` with the build, catalogue and Hostinger test changes included in `87eee10`. Both production-shaped builds passed metadata, independence, artifact validation and `node scripts/test-hostinger.mjs --apache --browser`. Each ID below is the SHA-256 of the package inventory covering both hosts. They are **not deployment approvals**.

| Profile                                          | Package inventory SHA-256                                          |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| Static, telemetry and advertising off            | `7399cb48c6bf24507eebe8107fd505cb84fc7d41baed291b9d0d6dd19ce9aee6` |
| Opt-in aggregate, ownership tag, advertising off | `03d6cfa7fe21f91752cec7026358a369d3dfa6458722d6d3d420fe2cd9965f21` |

Apache denied PHP execution on loopback. The browser rehearsal simulated unavailable counts and exercised search, preview, customization and saving across origins. The separate collector suite passed with a temporary PHP 8.5 CLI and PDO SQLite. The host PHP 8.4 CLI lacked the driver. Dependency licenses and SBOM generation passed. No upload, provider, DNS or dashboard changes were made.

## Catalogue stress test

The [Studio benchmark](PERFORMANCE_MEASUREMENT.md#templates-studio) initially measured 183 ms search p95 and 37.5 ms answer p95 with HTTP caching enabled. An earlier intercepted run disabled caching and is not comparable. Reusing normalized search tokens and deferring offscreen layout brought search below budget. The optimized noindex manifest is `6e549f55177d35c1c95cee030e5b88898da05bc319c175c1744670e513ee9db5`. The eager catalogue graph is 13,774 raw and 5,711 gzip bytes. Build, metadata, independence and 151 template unit tests passed.

Three runs measured search p95 of 83.2, 67.2 and 67.6 ms and answer p95 of 51.8, 49.3 and 34.4 ms. With the additional render timing checks, a fourth run measured 66.7 and 49.5 ms, respectively. Cold Finder opening took 137 ms. Guided preview was ready at 1,222 ms and four edits took 173 to 214 ms each at 4× slowdown. These are local measurements on repeated examples, not field evidence.

The earlier `87eee10` desktop Gantt smoke sample took 119 ms to source and 369 ms to live preview cold, then 54 ms and 295 ms warm. Do not infer a release improvement from individual samples. Rerun the full comparison, Lighthouse, complete browser suite, both package profiles and rollback rehearsal against the eventual candidate.

## Pilot lab scores

At `4cf512c`, a clean, frozen install and noindex build passed `pnpm lighthouse` (45 local runs). The build manifest SHA-256 was `a3b6b56479d44c7abf479a178fd01bb88e1047882807001518cadda5c2ca6e43`. Each route had three runs. Accessibility, best practices and SEO scored 100 on every run under the repository's preview configuration.

| Route group                                              | Performance scores | Highest measured CLS |
| -------------------------------------------------------- | ------------------ | -------------------- |
| Catalogue                                                | 99, 100, 100       | 0                    |
| Other 12 static routes, including release page and guide | 100 on every run   | 0                    |
| Editor                                                   | 95, 99, 99         | 0                    |
| Performance diagnostics                                  | 100, 100, 95       | 0.034 (rounded up)   |

These are lab checks of the pilot before the retry fixes. They do not measure field Web Vitals or user success.

## Recovery candidate

At `fec7514`, the default local build passed metadata, bundle, independence and artifact checks. Its manifest SHA-256 is `f9cc8b3e7b5607e1b232c503399092c407f9038e165d44a8dbe0793d08da048d`. All 368 unit tests passed during hardening. The focused `studio-pilot` and `studio-recovery` suites passed 45 checks across Chromium, Firefox, WebKit and mobile WebKit. The renderer timeout ran only on Chromium, accounting for three skips.

Before the fix, WebKit reused a failed form preload after a reload. A picker retry also reopened the catalogue instead of the chosen form. Both entry points now recover without changing the original document. A failed snapshot save keeps the edited form available for download. The focused runs do not replace the full browser suite, actual iOS Safari checks or the [five-person pilot](V3_PILOT.md). No participant results have been recorded.

## Browser and package qualification

At `fc84a8e`, the clean checkout passed a frozen offline install, `pnpm check`, `examples:check`, metadata, independence, licenses, and SBOM generation. Two builds in that checkout produced the same 227 records. The manifest digest was `72b7e6b357a764106f442812f962254474d25d0f9ed3b0b570898eedd0eb4f0b`. Build paths can change the editor island identifier. Compare repeated builds in the same checkout.

The original checkout served the recovery candidate for two full Playwright runs with two workers. Chromium and Firefox passed 264 checks and skipped 100. Desktop and mobile WebKit passed 205 and skipped 159. Neither run had failures. Skips include browser-specific checks and disabled advertising profiles. Mobile WebKit does not establish real iOS Safari support.

The [loopback rehearsal](HOSTINGER.md#rehearse-an-update-and-rollback) used the same application and the checks in `d5952a3`. Both candidate profiles passed metadata, independence, artifact, packaging, Apache, and Chromium checks. Each SHA-256 identifies the inventory for both roots.

| Package                                                          | Inventory SHA-256                                                  |
| ---------------------------------------------------------------- | ------------------------------------------------------------------ |
| Static candidate                                                 | `9f7c91f7001c2dae8245f8c5d640858a5a8450b46d13b49debfe76ba9250154b` |
| Aggregate candidate with ownership tag                           | `0c5355f752c12be5906b38d7f20b6eb97a8f6b3bff3166d771e4f69a8aa01e50` |
| Archived V2 pair from the local deployment receipt for `c7287fd` | `7668359839319dc54caa92fc6a9dd10db8076cc1cde812ed4949d756cbae7be0` |

The aggregate candidate passed an update and rollback against each other pair. The V2 rehearsal retained 27 older assets on update and 45 newer assets on rollback. Both hosts served the expected HTML. Open tabs loaded deferred controls, and the restored editor rendered the new local draft. The PHP collector passed separate CLI checks with SQLite. Apache denied PHP execution. These tests did not touch live hosts or private data.

## Search order

At `f6ae2e3`, automatic grouping keeps category sections for browsing and ranks search results across categories. Previously, **chart** put the swimlane starter before the pie chart in the catalogue but not in the editor. A visitor can still select a grouping.

The default build manifest is `6b393481e7685d91ccca4320a49b0b56b3d84382e9175baeaab02bcc299f09bd`. The build passed metadata, independence, and bundle checks. The catalogue script uses 13,842 raw bytes and 5,737 gzip bytes. All 158 template unit tests passed. The updated `template-catalogue.spec.ts` passed 61 checks with three skips across the four browser projects. On mobile, the test opens **Filters + sort** before it changes the group.

After the build completed, `pnpm performance:studio` measured 77 ms for search and 53.5 ms for Finder answers at p95. Cold Finder took 167 ms. Guided preview took 1,397 ms and four edits took 223 to 229 ms each. The test used 200 simulated entries at 4× CPU slowdown. An earlier invocation during the build stopped before measurement because the manifest did not exist yet.

The full browser and package results above predate the grouping change. Repeat them for the release candidate. No first-time participant results, manual screen reader review, physical iOS checks, or deployment approval are on record for V3.

## Batches A and B checkpoint, 2026-12-29

The owner considered the pilot passed and asked to continue. No participant count, files or timing records were supplied. This decision authorizes implementation only.

- `05db92e` and `e21534b` bring the local catalogue to 44 entries, including 10 guided tasks. The default build has 69 pages. Its 279-record manifest SHA-256 is `97f0c76b6716d6e35f4d3b4f1a481805aa22f211470dbce1b5b767bf144512c3`. Metadata, independence, PHP collector and artifact checks passed. The integration run passed 521 unit tests. The focused Finder rerun passed all six tests including the four real sign-in perspectives. Chromium and Firefox passed 49 catalogue, operations and identity checks with one skip.
- Before `eebdcb3`, V2 and the initial V3 pilot completed all 360 editor observations apiece. Slow cold median source time increased from 921.5 to 1,007 ms. The editor now defers three stylesheets and groups shared controls. Repeat the full comparison on the final build.
- With distinct image URLs, 200 simulated cards initially took 297.8 ms at search p95. Source-matched WebP thumbnails and deferred picker layout reduced that to 74.7 ms. Finder answers took 71 ms. At 100 entries the figures were 50.6 and 83.4 ms. These local tests used the 40-entry Batch A build and repeated content, not 200 published tasks.

## First collection, 2026-12-29

The two drafts from the pause are integrated. Do not reapply the earlier stash. Batch C (`89a6a66`) added purchase approval, onboarding, ticket routing, refunds and customer journeys. Batch D (`c335eb4`) added deployment, rollback, import, team structure and project milestones. The local site now has 34 starters, 20 guided recipes and 12 guides. All 66 SVG examples and 54 thumbnail bindings passed the static checks. The matching client, collector and dashboard catalogue is `11.16.1-v6`. No new routes were added to approved advertising inventory.

At the Batch D checkpoint all 638 unit checks passed. Chromium ran all 20 detail pages at 320 and 1280 CSS pixels, opened the visual editor from each page, matched generated source and saw the live SVG. The ten new changed examples passed download and library round trips across the two batch runs. The 320 px customer journey needed close inspection: the SVG fallback used the background fill on the section text. At `c923bea` the text inherits the diagram color and a 320 px wide preview has 296 px available before zoom. Chromium screenshots confirmed the Order heading is visible again. Fine labels still need zoom on small screens. These are engineering checks, not human sign-off.

### Catalogue stress test

The first 200-entry test took 214 ms at Finder answer p95. Finder now loads source-matched WebP choices and expands to SVG. Search also exceeded budget once (115.1 ms); the shared index no longer repeats names, aliases and directives, and ranked search avoids a redundant sort. The threshold is unchanged at 100 ms. Final local measurements for `c923bea` used 50 search and 50 answer actions per size in Chromium at 4× CPU slowdown. Synthetic cards repeat authored examples at distinct asset paths. They are not included in the shipped inventory.

| Simulated entries | Search p95 | Answer p95 | Cold Finder | Catalogue gzip | Picker index gzip | Max counts |
| ----------------- | ---------- | ---------- | ----------- | -------------- | ----------------- | ---------- |
| 100               | 66.6 ms    | 37.0 ms    | 83.3 ms     | 34,044 B       | 21,545 B          | 3,554 B    |
| 200               | 64.3 ms    | 35.9 ms    | 83.3 ms     | 58,110 B       | 43,728 B          | 7,670 B    |

The noindex, ads-off, counts-off build in the primary checkout has 81 pages and 328 manifest records. Manifest SHA-256: `645225dc26653d0598ecf2d0c814fe5f09fb1ec9ecd65d7e7704a672fb296791`. The two JSON reports under `reports/v3-performance/` have that prefix and timestamps `1798537136160` and `1798537147916`. Both sizes started with 28 requests including 16 images. The 200-entry picker used 31 requests including 26 images, and opened in 559 ms. First guided preview took 1,304 ms; four subsequent edits took 174–191 ms. The eager catalogue script graph is 13,914 raw and 5,772 gzip bytes. Metadata, independence, bundle and artifact checks passed. These lab measurements do not establish field vitals.

Keep expansion beyond 20 guided tasks and deployment on hold for the [review register](V3_TASK_REGISTER.md), [task trials](V3_PILOT.md), manual accessibility and device review, and remaining qualification. No production changes.

### Split form recovery, 2026-12-29

- A clean checkout at `c923bea` passed the frozen offline install and `pnpm check` (640 unit tests). The original desktop and mobile WebKit run had 142 passes, 23 skips and five failures. The new business and delivery round trips passed in both. Four failures were retries after deliberately aborting the shared form script. WebKit retained the failed preload. The other failure was a mobile test trying to click a deferred card before its layout settled.
- `b60bb7d` excludes the group and common form JavaScript from module preloading, retaining CSS loading. The focused run passed all ten WebKit checks: both entry points, both failure locations and the stylesheet journey on desktop and mobile. The mobile picker test now scrolls the card into view before clicking. Three additional consecutive mobile runs passed. This is browser emulation, not an actual iPhone.
- The revised default build passed 46 focused Chromium and Firefox checks for the ten new tasks, retry behavior, deferred JavaScript and CSS, catalogue ordering, Finder previews and thumbnail bindings. Metadata, bundle, integrity and independence passed. Primary checkout manifest SHA-256: `822557e332fe35bf35ffb1b59e80aa9166eeb58ef81e5fcca1482f379641f669`.

A repeat on the revised build passed at both simulated sizes. Search / Finder p95 was 87.1 / 41.4 ms at 100 and 78.8 / 35.0 ms at 200. Two guided edits in the 100-entry run took 401–429 ms; all four in the 200-entry run took 163–186 ms. Investigate the slower samples in the editor comparison before expanding the library.

## Hostinger rollback and V3 preview identity, 2026-12-29

Local only. The deployment receipt identifies `c7287fd` as the previous pair. No live inspection, upload or provider change. Candidate `f244d7e`, frozen offline install with scripts disabled, Node 24.16.0, pnpm 10.34.5, Apache 2.4.66 and Playwright Chromium. Ad serving off in every package. Release owner approval is pending.

| Profile               | Public / editor files | Artifact manifest SHA-256                                          | Paired inventory SHA-256                                           |
| --------------------- | --------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| V3 counts + ownership | 245 / 178             | `0a82af98194506bcc926a3064f2671c73721702c6a28a5d074ebafdd4f279881` | `7142633285bcf1a08c965194c916326bbb14409698ef624ddd0b9ca1998bc537` |
| V3 static fallback    | 234 / 168             | `406b0df0a4f0c276214590f3661db366c16d8179a8c4332b3a402d3c539065af` | `bdfdbc1c8b03a7f553c18ded7bcbee5c9e03a304d55d71c062c1e3512aea4ad4` |
| V3 private test       | 234 / 168             | `6ccc9cdc89c77d30dff5031929d37d8ed7aaf2519e634fe7a9628c13bc358854` | `a91f1cae04b1de88d2406fb23410b13cd0227c3b43b4a748f0217333694a5cb3` |
| V2 receipt (previous) | 151 / 99              | `1397aaae9bd6433ff7040cf4285d63d9050fc1165156e965f23482ed86d1e59e` | `7668359839319dc54caa92fc6a9dd10db8076cc1cde812ed4949d756cbae7be0` |

Each inventory covers both host roots, including hidden rules. Recomputed its SHA-256 and checked every listed file against its digest. Follow the [Hostinger runbook](HOSTINGER.md#rehearse-an-update-and-rollback) with the receipt inventory above, not the static fallback, for a production rollback rehearsal.

- The first rehearsal at `53d303b` rejected a WebP inventory record. `e401e86` requires matching content-addressed thumbnails on both hosts. The next rehearsal stopped on an immutable collision: the corrected journey heading had changed SVG bytes but retained its V2 source. `f244d7e` keys editor images by SVG bytes. The header still binds source and Mermaid version. Public example paths are unchanged.
- For each V3 profile, ran the runbook build, metadata, independence, artifact, `node scripts/test-hostinger.mjs --apache --browser` and package commands. Passed HTTP and HTTPS routing, headers, thumbnail caching, host separation, direct and guided launches, local save, reload, SVG/PNG downloads, fresh legacy share and deliberate tampering checks. The aggregate profile also passed the PHP collector harness with PDO SQLite.
- The receipt-to-aggregate browser test retained 87 previous files on update and 224 candidate files on restore. The old picker, the new picker, Finder, guided form and saved draft worked across the switches. This is a loopback test, not proof of provider caching, live PHP behavior or recovery of private production counts.
- A separate local stripe review used intercepted provider responses on the existing 44-route inventory. Routing, nonce rotation, consent changes, blocking, GPC, shutdown and byte-identical restoration passed. No provider measurement or approval was tested. Do not deploy the review artifact.

### Browser coverage by revision

The clean noindex checkout at `53d303b` passed the full Chromium and Firefox projects (366 passed, 136 skipped). After changing the preview keys, all 14 Chromium launch checks passed at `f244d7e`, including source and decoded preview checks for all 66 examples. The first full unit run then identified 48 outdated assertions equating source and image digests. `105be0d` changes the test only: the frozen V2 source fixtures remain intact and preview bytes are checked separately. All 49 focused legacy checks passed.

### Clean build and collector checks

- At `105be0d`, `pnpm check`, examples, metadata, independence, artifact, artifact contract, CI configuration, operations and coverage passed. All 641 unit tests passed. Configured coverage: statements 88.97%, branches 85.89%, functions 87.39%, lines 90.14%. The production dependency audit reported no known vulnerabilities. The three measurement guard tests and the PHP operations health checks passed separately.
- Default noindex, counts and ads off: 81 HTML pages, 328 files. Manifest SHA-256 `3e1cc6ad6c7e93d09a031473bcb906eabeb40e22235a062e27190e83f301a71f`. The same-checkout rebuild matched every digest. A separate checkout differed only in the generated editor island UID. Do not mix artifacts from different checkouts.
- The default Docker/Caddy loopback browser smoke passed with the sandboxed renderer. The separate aggregate build at `f244d7e` passed three Chromium tests: minimal opt-in reporting and GPC, saved-copy-only counts with stable retry identity, and continued editing on collector failure with queue clearing on opt-out. The Docker aggregate deployment test passed persistence, deduplication, delayed counts and the Caddy API boundary checks.

- The license gate passed for 1,175 installed package versions (130 production). SBOM generation and validation passed. Separate Caddy split-origin browser checks with reporting off and with aggregate reporting passed. Both covered storage isolation, export/import, the legacy origin and two-tab recovery. Only the aggregate build tested editor-only reporting and preference isolation.

### WebKit and small screens

The primary checkout served the default build from `f244d7e`, manifest `16ecc33d5db5a920b3b642f51d3640463251391d34ff10620607ff54b602133f`. The two WebKit projects ran 502 cases: 271 passed, 229 skipped and two failed. Test corrections were applied during that run. It is not a clean full-suite pass.

- The desktop picker expected the old source-only filename. At `8d6ab5e` the picker, slow-launch and exhaustive example tests share an independent check of SVG bytes and the source header. The focused run passed nine checks with one skip across Chromium, Firefox and both WebKit projects. Chromium decoded all 66 examples.
- Mobile Fit centered and contained the tall diagram but the test still expected a fixed 64 px inset total. The observed 49.6 px was correct for the 448 px limiting axis. `21941f6` checks the responsive inset separately on each axis with the original 2 px tolerance. All four Fit cases and Chromium zoom, reset and fullscreen passed (three project skips).
- Local Chromium screenshots in `reports/v3-review/16ecc33/` cover the catalogue at 1280 and 320 px and the purchase form and preview at 320 px. The desktop first row has four distinct examples. Narrow-screen navigation scrolls to About with Tab and back with a simulated swipe, but the partly visible next label is easy to miss. The mobile form keeps both actions visible. The preview fits, but fine text needs zoom. Review those points on a real phone. These screenshots and internal walkthroughs are not participant results.

Before expanding or releasing, finish browser and performance qualification, [task review](V3_TASK_REGISTER.md), [independent trials](V3_PILOT.md), manual accessibility and actual device checks. No change to release authorization.

## Discovery and preview checks, 2026-12-29

- At `105be0d`, the default manifest was `3e1cc6ad6c7e93d09a031473bcb906eabeb40e22235a062e27190e83f301a71f`. All 39 static Lighthouse observations (13 routes, three runs each) scored 100 in all four categories. Maximum LCP was 1,541 ms and CLS was zero. The editor scored 100, 100 and 97 for performance and 100 in the other categories. The interactive job stopped after the first diagnostics-page result. Do not treat it as a completed run or as evidence for later CSS.
- In the narrow-screen review of the 20 guided examples, the session diagram had overlapping transition labels. `258dea0` replaces its self-loop with an explicit timer reset, updates the form, exercise, source, SVG and thumbnail together, and checks label bounds at 1, 30 and 1,440 minutes. At 320 px the primary navigation now exposes all six links. The no-script check covers 320, 390, 576, 577, 768 and 769 px with a 44 px minimum target. The shared discovery fixture covers 57 unambiguous phrases across all 20 tasks plus syntax directives, aliases and ambiguous searches.
- The default build for those changes (`c3f93962d9a609d2d8ae10339b2be23a67012f286fd1339b76bdfd6e2c4ebfe8`) passed 61 focused Chromium/Firefox tests and 56 desktop/mobile WebKit tests with 15 skips. The session bounds test passed in all four projects. Local screenshots: `output/playwright/om55-catalogue-320.png` and `output/playwright/om55-session-320.png`.
- `272b5aa` removes the permanent compositing hint that blurred enlarged text in Chromium. A clean default checkout passed the frozen offline install, `pnpm check` (658 tests), all 66 static examples, metadata, budgets, independence, artifact verification, manifest contract and reproducibility. Two consecutive builds produced the same 328 records, manifest `e3571e76844cbee09809daef0b97367c2262e7b3949eccdb978a5b4955a1b9bc`. The eager catalogue graph measured 13,914 raw / 5,772 gzip bytes.
- On that clean build, 24 focused preview checks passed with 12 project skips. Coverage included 320 px reflow, resize, automatic Gantt fit, hidden-tab geometry, touch pan and pinch, wheel, zoom, reset and fullscreen. At 1280 × 840 a Chromium walkthrough zoomed from 260% to 312% and Fit returned to 260% with sharp text. See local capture `output/playwright/v3-272b5aa-session-fit.png`. These checks are not a full release suite or a human trial.
- The same build passed dependency licenses (1,175 versions, 130 production) and SBOM validation. Interactive Lighthouse completed all six runs. Editor performance was 99/100/100, diagnostics 100/100/100. Accessibility, best practices and SEO were 100 throughout. Maximum LCP was 1,583 ms for the editor and 941 ms for diagnostics. All six measured zero CLS.

## Live search and retained thumbnails, 2026-12-29

The earlier build missed 100 ms at 4× CPU slowdown: search p95 was 205.6 ms at 100 simulated entries and 124.2 ms at 200 while dependency reporting ran. With the additional synchronous timing from `19e3099` and the machine quiet, 100 passed at 69.6 ms but 200 still took 108.5 and 108.8 ms. Removing card containers produced no consistent advantage on alternating runs and was discarded. The unchanged reference varied between 50.7 and 112.4 ms.

`1769116` retains groups and still-matching cards in place when results narrow. An alternating 200-entry run measured 66.5 ms on the candidate, 112.4 ms on the reference, then 67.8 ms on the candidate. These are individual local runs, not a guaranteed percentage improvement. The gate still measures the entire interaction, not just event dispatch.

The clean noindex build passed 658 unit tests, metadata, 66 static examples, budgets, independence and all 328 artifact records. Manifest: `9297aa02a57c181c2537098552a356bd0b42f3eaebde58405a071513abc87509`. The 81-page site is 8,394,891 bytes. Catalogue interaction: 14,259 raw / 5,887 gzip bytes. Run `pnpm performance:studio --entries=100` and then `--entries=200` with no other build or test running. Reports in `reports/v3-performance/` use the manifest prefix and timestamps 1798541543016 and 1798541554406.

| Entries | Search p95 | Finder answer p95 | Cold Finder | Picker open | Catalogue / picker index gzip | Maximum counts |
| ------- | ---------- | ----------------- | ----------- | ----------- | ----------------------------- | -------------- |
| 100     | 55.8 ms    | 34.5 ms           | 82.8 ms     | 509 ms      | 34,233 / 21,803 B             | 3,554 B        |
| 200     | 71.4 ms    | 33.8 ms           | 98.2 ms     | 570 ms      | 58,457 / 44,110 B             | 7,670 B        |

Each run used 50 searches and 50 answers. The catalogue started with 28 requests including 16 images and the picker with 31 including 26. At 200 entries, first live preview took 1,343 ms and four edits took 173–193 ms. The stress fixtures are not published examples.

The catalogue browser suite used a separate checkout with identical public assets and only a different generated editor island UID. Manifest: `684543ef138959906590353d88f688adf9ee8016933f8db9488f691ef1d2951f`. The initial runner stalled probing unused ports. Using a verified running preview, Chromium/Firefox passed 33 tests with one skip and desktop/mobile WebKit passed 32 with two skips. The new test failed on the old grid and passed in all four projects. At 390 px, narrowing “api” to “api retry” kept the preview attached. Escape returned focus to its thumbnail. Local screenshot: `output/playwright/v3-narrowing-390.png`.

### Local split-host packages at `1769116`

Built the [three Hostinger profiles](HOSTINGER.md) with ads off. Ran metadata, independence, artifact integrity, `node scripts/test-hostinger.mjs --apache --browser` and `node scripts/package-hostinger.mjs` on each. All passed, including HTTP/HTTPS routing, browser rendering, local reload, SVG and PNG export, legacy share and package rejection. The counts build also passed `tests/hostinger-usage.php` with PHP 8.5 and PDO SQLite.

The update and rollback check supplied the previous receipt pair to `OM_PREVIOUS_PACKAGE`. It kept 88 prior files on update and 225 candidate files on restore. The picker, Finder, form and saved draft remained usable across both switches. This checks local packages only. It does not change either host or verify live caches, credentials, publisher approval or private counts.

The pair is the SHA-256 of the exact `package.json` bytes. The public and editor digests are SHA-256 of `JSON.stringify(inventory.files.filter(file => file.host === hostname))` in inventory order. Recomputed all four pairs and verified the SHA-256 of every referenced file on disk. Use the pair IDs, not the per-host digests, for the [rollback rehearsal](HOSTINGER.md#rehearse-an-update-and-rollback).

- **Counts and ownership** (245 public / 178 editor files)
  - Pair: `bbbaccf0d22bd6fee2a88411b2c8820da8286f16080e145f0f68149bf1d493df`
  - Manifest: `dbc3bba91bf2a3f063a0fdcafc14e4ded582fead6b7c8d258a8a7601dafe5ea1`
  - Public: `6d95fa990c0c7c09a3e405a1ccfb959bb01eb8a0aa7e4a4508e43654b7f6ba63`
  - Editor: `1beca9fe4288017fa2a2ecbb282cd6afa0a2f239a7ae938bf78c2ae0b960ed59`
- **Static fallback** (234 public / 168 editor files)
  - Pair: `8f012a1d4951643802135ea2fe6421ac1498ff5381f245df309e7f1b5784c3db`
  - Manifest: `179f1f2b1adcedbc53658209e39340fe311411c45ca1d9fe735ba8a8ea4e0801`
  - Public: `552c90bfe316ea5cea32f06b771b199993468f69d71298efc1fb9873c6cd54c6`
  - Editor: `7fd244d01f59228ab2b29b04a1f3c6a2eb7fe19784c3af93ae7f3c7effe1dd0a`
- **Private test** (234 public / 168 editor files)
  - Pair: `a1f8f71ad870493f5f5e8b7cbb3c0401e089d8d268a6a03db04999e40cfafe1b`
  - Manifest: `ae8f04b1af2bae5e6051e71d3d3260a0a6ec12e7a30e6aa3576d8081f330005b`
  - Public: `634d26d19d014cd85584d01b67fb23249da3073f8923b25c5d6df9ec8f734753`
  - Editor: `e0a5906081d718ed58cb0f6bfa6951adcc4fda37594a93b9ecffdf4832bb1c40`
- **Previous receipt** (151 public / 99 editor files)
  - Pair: `7668359839319dc54caa92fc6a9dd10db8076cc1cde812ed4949d756cbae7be0`
  - Manifest: `1397aaae9bd6433ff7040cf4285d63d9050fc1165156e965f23482ed86d1e59e`
  - Public: `112351f83be89d1d0afee9ca1f1787ec801290b1f7cdd0c7a307406a69718aa0`
  - Editor: `1280113f03f6e53491537573049b90103465fd3eca2175639bd3dc5f6f7f9d44`

Release owner approval, independent participant results, batch reviews, assistive technology, physical iOS, final performance comparison and full browser qualification remain open. No deployment or catalogue expansion authorized by these results.

### Default browser qualification at `1769116`

The noindex manifest above was served on loopback port 4485. Playwright used the repository projects with two workers, no retries and a separate output directory per run. Only the server startup and base URL were overridden. The original matrix contains 253 cases per project. After the browser checks, `pnpm test:compliance` passed license review for 1,175 installed versions (130 production) and generated a validated SBOM.

| Project       | Passed | Skipped |
| ------------- | -----: | ------: |
| Chromium      |    230 |      23 |
| Firefox       |    140 |     113 |
| WebKit        |    140 |     113 |
| Mobile WebKit |    137 |     116 |

The first combined WebKit run completed desktop before the local preview stopped during mobile testing. Of 27 mobile failures, 25 explicitly reported connection refusal and two timed out on controls. After restarting the same preview and verifying its manifest again, the entire mobile project passed with the skips above. Count each project once: 647 passes, 365 skips. Skips include project-specific coverage and disabled optional profiles. Mobile emulation is not iOS Safari.

Separately, all 12 cases in `tests/e2e/studio-trial-files.spec.ts` passed with one worker against this artifact. These follow the three [participant cards](V3_PILOT.md) from search through customization, inspect the downloaded bytes, and import them into a fresh browser context for source and live-render checks. The initial purchase test in desktop WebKit stayed on the catalogue. The test now scrolls the deferred card into view before clicking once and checks the destination URL. An attempt against the stopped server failed at navigation and is excluded. These checks do not establish unaided discovery or completion time.

For visual review, run `OPEN_MERMAID_CAPTURE_CATALOGUE=true pnpm exec playwright test --project=chromium --workers=1 tests/e2e/template-catalogue.spec.ts tests/e2e/studio-examples.spec.ts --grep 'recipe thumbnails match|matching detail, source and live preview'`. All 22 checks passed. This repeats coverage above. The local review file `reports/v3-review/studio-review-1769116.html` pairs each task and its source with six captures from `output/playwright/`: two tile themes and the static and live defaults at 320 and 1280 CSS pixels. All 120 distinct images decoded offline. The review index and internal links worked at 320, 390, 768 and 1280 px. This local artifact is outside the published site.

A separate Chromium walkthrough used the 24-character sign-in labels “Warehouse orders console” and “Customer identity server”. Both fit at 1280 and 320 px. Fine message text still needs zoom at 320 px. Local images: `output/playwright/v3-long-sign-in-1280.png` and `output/playwright/v3-long-sign-in-320.png`. Human review and the outstanding release checks remain separate.

A review of all 20 narrow live captures found no diagram cut off by the frame. At Fit, the OAuth sequence, customer journey and project milestones in particular need magnification for fine text. A separate Chromium check in `studio-pilot.spec.ts` exercised forced colors and reduced motion at 320 × 720. At a cutoff of 750, it verified the different decisions at 749 and 750, the selection indicator after focus moved to the toolbar, keyboard zoom and Fit against the actual SVG bounds, and cancellation without a library change. This passed once outside the matrix above. It does not cover actual browser zoom, assistive technology or hardware.

### Editor performance at `1769116`

The [raw reports](evidence/studio-editor-1769116.tar.gz) contain three independent 360-observation runs from December 29. Archive SHA-256: `2896d9c2a5913b4de8ee3301c478e8303ff5aa37c372c349e216c69fbc734efa`. Extract into an empty directory. Use [the release comparator](PERFORMANCE_MEASUREMENT.md) with one reference file followed by the candidate and `--release`. Do not combine runs.

- **08:40 UTC, V2** (`2026-12-29T08-40-38.489Z.json`): complete reference, 360 successes. This used the earlier SVG naming convention. The newer harness accepts both naming schemes only for the matching SVG. The comparison against this reference passed the consistency and completion checks. The comparator does not enforce timing objectives.
- **11:12 UTC, V2** (`2026-12-29T11-12-50.220Z.json`): same `b6f212f` checkout and manifest `1be3ac0e27f3ced8837c9cf5ef047dc8baff8459a4683da0e00d0207e77c24aa` as the earlier run. Used the candidate benchmark script from the reference working directory. The second throttled cold flowchart timed out before the source control was usable. Five module resources had zero transfer and no corresponding server requests. Cause unknown. The same-harness comparison correctly **failed** (359 successes, one timeout). No replay or substitution.
- **11:20 UTC, V3** (`2026-12-29T11-20-10.383Z.json`): candidate manifest `9297aa02a57c181c2537098552a356bd0b42f3eaebde58405a071513abc87509`, 360 successes. Both new runs used `node /path/to/1769116/scripts/benchmark-editor.mjs` from the respective clean build directories with Chromium 149.0.7827.55. Same machine, fixtures and profiles. Background load varied.

The table pools five observations each of flowchart, sequence and Gantt per cache state. Values are **earlier complete V2 median / V3 median / V3 worst** in milliseconds. Live means the renderer displayed the expected text, not just the example image.

| Profile           |     Cold source |             Cold live |       Warm edit | Warm edit burst |
| ----------------- | --------------: | --------------------: | --------------: | --------------: |
| Phone             | 132 / 119 / 307 |       455 / 377 / 657 |   95 / 85 / 143 |   82 / 82 / 123 |
| Desktop           |  115 / 99 / 128 |       360 / 338 / 399 | 142 / 142 / 173 | 141 / 142 / 178 |
| Throttled desktop | 897 / 850 / 935 | 3,680 / 3,463 / 3,732 | 325 / 281 / 381 | 281 / 268 / 359 |

The cold phone starter samples met the [proposed mobile objectives](V2_PLAN.md). The 4× CPU desktop stress test uses 100 ms latency and 4 Mbps per response. Its median time to the static image was 1,018 ms. Live was much later. The full renderer transferred 964,796 compressed bytes in 2,028–2,030 ms for each cold starter, consistent with the [existing renderer decision](RENDERER_EXPERIMENT.md). Even warm edits exceeded the 200 ms objective here. The 1,000-document library on desktop took 176 ms to source versus 149 ms on the earlier reference and 174 ms on the fresh one.

Pooled results hide individual slowdowns. Phone cold Gantt, guide and import live medians rose from 326, 378 and 437 ms to 376, 406 and 557 ms. A separate [reverse-order diagnostic](evidence/studio-phone-1769116.tar.gz) ran `--profile=phone --case=gantt,guide,import` on V3 at 11:27:52 and then V2 at 11:28:07. All 30 observations per build succeeded. Gantt reversed (314 ms V2, 311 ms V3), guide remained slower (392 vs 436 ms), and the near-limit import gap narrowed (417 vs 440 ms). File selection to source was 17 vs 19 ms and the explicit action to live was 229 vs 244 ms on that repeat. The guide's first image took 142 vs 155 ms. The guide and template index grew from 7,326 to 10,105 gzip bytes but was absent on plain and import launches. No single cause established. Recheck these cases before expanding; this is not a claim of uniform improvement.

### Lighthouse at `1769116`

Three editor and three diagnostics runs passed the interactive assertions with scores of 100 in all four categories. Maximum LCP was 1,551 ms on the editor and 1,373 ms on diagnostics. CLS was zero throughout. These noindex lab scores skip robots and crawlability and do not measure live rendering, production indexing or field vitals.

All 39 static runs (13 routes × three) also scored 100 across performance, accessibility, best practices and SEO. CLS was zero. Maximum LCP was 1,610 ms on the catalogue, where the flowchart thumbnail was the LCP element and was lazy-loaded. Evaluate prioritizing just the first visible thumbnail in a separate A/B test. Retain lazy loading offscreen and check the request count on filtered URLs before changing the current behavior.
