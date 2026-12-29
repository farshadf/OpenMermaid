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
