# V3 verification record

## Production · December 30, 2026 (Pacific)

The owner accepted private testing and authorized publication. Hostinger MCP deployed the production profile of `3.0.0-rc.1` from `c0a6d0b` to [Open Mermaid](https://openmermaid.org/) and the [editor](https://app.openmermaid.org/editor/). The local production receipt records verification at 2026-12-31 06:12:11 UTC. Advertising remains off. The homepage retains the ownership tag and usage reporting requires opt-in.

- The production inventory in the table below contains 246 content and 180 editor files. Before deployment, 242 public files matched the previous package by SHA-256. The six access files and two handlers matched by provider text readback. The transition added 248 assets and 18 pages, replaced 70 files against their prior text, and retained previous assets. No DNS, SSH, access rule or private site changes.
- All 418 public file bodies matched the new inventory by SHA-256 over HTTPS. The six access files and two PHP handlers matched by text readback. Both count feeds agreed on `11.16.1-v6`. Checks covered the template redirect, origin separation, 404 responses, robots policies, sitemap and machine index. Chromium exercised a Gantt launch, editing, reload, rendering, SVG and PNG export, fresh-context share via the prior editor route, and guided search and customization. No unexpected network requests or page errors were observed in that run.
- Updated the [protected console](https://ops.openmermaid.org/) counts reader, device column and release evidence. Provider readback matched. Seven protected paths required authentication before and after; restricted files returned 403. Production dependency audit: zero reported vulnerabilities. The 74 Lighthouse samples include historical and local measurements, not 74 live tests of this release. The signed-in dashboard refresh, broader browser and performance matrices, SBOM review and manual [checklist](RELEASE_CHECKLIST.md) are not certified by this deployment.
- [Rollback](HOSTINGER.md#rollback): restore both hosts from `reports/hostinger/7668359839319dc54caa92fc6a9dd10db8076cc1cde812ed4949d756cbae7be0`, keep hashed assets, restore the previous catalogue reader and refresh dashboard evidence. Preserve the usage database and browser storage.

### Release candidate 1

Four clean checkouts of `c0a6d0b231edaf0d1360334eeaf8c1f0fd91025f` used Node 24.18.0 and pnpm 10.34.5 with a frozen, offline install and lifecycle scripts disabled. Each inventory is the SHA-256 of the archived `package.json` under `reports/staging/` or `reports/hostinger/`. The named directories are local, not tracked in Git.

| Profile                                               | Files | Inventory                                                          | Build manifest                                                     |
| ----------------------------------------------------- | ----: | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| Private, noindex, no counts                           |   407 | `6249451c03fb9050abd7a372cc3ad22105eee512e016d530205e0a61da19b6de` | `e4ce8de49c54bf4d126d67957379bb634ff2a395c2a61fb00fdd1befdc57acd0` |
| Production, opt-in counts, homepage verification only |   426 | `6831d1272cef0a261ee0702da40518025d1472943e2e408b91c2cd5a673fea5c` | `066c4397e9dfd12cb13fafb9b65db1bba209ed100b48d1cb5471c65677c032cb` |
| Static fallback, no counts or verification tag        |   407 | `11e3d954981d9d2aebe218e959e5a31e7fc000c247f4eb19cd3f54616592f3a3` | `7d5aede20b1bee771646686dc9d1d1280eea6315dcdf35fa53b2e63fa47e3b78` |

The operator dashboard built the production pair and verified the artifact. The private evidence export recorded the same manifest. All three archives passed verification after copying. The operator jobs staged the production update and the previously recorded rollback pair separately. The static fallback passed Apache HTTP and HTTPS checks, rendering, reload, SVG and PNG export and opening a legacy share in a fresh browser. The fallback was not deployed.

Private transfer archives in `reports/staging/transfer-c0a6d0b.bsJZav0h/` exclude only each root `.htaccess`. All 236 content and 169 editor files matched the package inventory, including the four nested access files. The two packaged root rules matched the previous private package byte for byte. Verify the provider authentication rules separately. Never upload the ZIP files into the web roots.

- `test.openmermaid.org.zip` SHA-256: `b6bbb9965ad3dde13a59eccaa6a78bd1a9eaf564821d5897ff8628d3d22c5338`.
- `app-test.openmermaid.org.zip` SHA-256: `46a72822239f5081cb5d9fce68b1c0ffe9550414c5fe5e189e7048b88d63a63a`.

The lockfile SHA-256 was `afc2bebd2cac2858aa5669227a0282c5822b7efd3c5181cee74fc3d97efb37ae`. CycloneDX validated the 1,284-component SBOM for `3.0.0-rc.1` in the main checkout (`reports/sbom.cdx.json`, SHA-256 `7bf6b978e05f13e338c9c0d6f46cf50a02a10a21f0d4ad0441a09b1355710894`). Validation does not replace license review.

Both [loopback transitions](HOSTINGER.md#rehearse-an-update-and-rollback) passed on Apache and Chromium. Checks covered HTTP and HTTPS routing, the picker, Finder, forms, draft and palette recovery, rendering, reload, exports and legacy shares. The private transition retained 29 previous and 30 candidate assets. Production retained 90 previous and 230 candidate assets. The previous inventories were `ae4e616c270d3dd889f53d31a847dd3af143fc46ae67c04ed8553e16325fe2e6` for private and `7668359839319dc54caa92fc6a9dd10db8076cc1cde812ed4949d756cbae7be0` for production. Confirm both against Hostinger before any upload.

The default noindex manifest was `f4c88f30d97c652f8fe6277486a3757540ab67399f8eef2495b679cca97a01b3`. The build, metadata, bundle budgets, artifact contract, independence, 714 unit tests and coverage thresholds passed. All 23 operations tests passed. The offline PHP health checks and PHP 8.5 PDO SQLite collector checks passed. The release changes passed formatting, lint, CI configuration, dependency license checks and the production dependency audit.

Chromium ran the renderer security corpus, template render contracts, simulated console, source cleanup and editor layout suites. The first run passed 75 of 76 checks. Chromium reported `ERR_NETWORK_CHANGED` during navigation to the session-lifecycle fixture, before the editor loaded. Two isolated repeats of that test passed on the same build.

Focused desktop checks passed on the same manifest: Chromium 8, Firefox 7, WebKit 7. All three covered indentation, jumping to an error, Tab and Escape in both editors, the editor shell accessibility scan and matching template thumbnails in light and dark modes. The startup JavaScript budget runs only in Chromium, accounting for the two skips.

Desktop Lighthouse failed the initial 15-sample run on homepage performance (44, 100, 70; median 70 against 98). The SBOM and fallback jobs overlapped this run. Median performance was 100 on the catalogue, Gantt recipe, release dependencies guide and editor. All 15 samples scored 100 for accessibility, best practices and SEO. A homepage-only repeat after those jobs finished passed the same assertions: 100 on all four categories in all three samples, median LCP 250 ms, zero CLS. This does not establish a cause or replace a clean full run. Both sets of local reports are in `reports/v3-review/` under `lighthouse-f4c88f30d97c652f-initial/` and `lighthouse-f4c88f30d97c652f-home-repeat/`.

The subsequent full desktop repeat passed the configured median assertions across 15 samples. Each route scored 100 in all four median categories. Individual performance misses: homepage 27 and catalogue 94. Median LCP in ms: home 316, catalogue 450, Gantt 279, guide 314, editor 388. Archive: `reports/v3-review/lighthouse-f4c88f30d97c652f-desktop-repeat/`. The 330-file manifest passed again. These are local measurements, not live field data.

### Private deployment · 2026-12-30 05:55 UTC

Hostinger MCP deployed the private inventory above to [test.openmermaid.org](https://test.openmermaid.org/) and [app-test.openmermaid.org](https://app-test.openmermaid.org/editor/). Roll back both together to `ae4e616c270d3dd889f53d31a847dd3af143fc46ae67c04ed8553e16325fe2e6` using the [runbook](HOSTINGER.md#rollback). No production, DNS, SSH, dashboard or authentication changes.

- Host inventories in package order: content 237 files, SHA-256 `da9f7c30b994c222e379acb1293fb3404dfc8cb77534d75cad31f835745b8602`; editor 170 files, SHA-256 `586f704df76a07c00e9ca0d87a52738b4d8256f2a1bf4be2de686c7453828ddd`. Both local pairs passed digest checks. These are package hashes, not remote filesystem hashes.
- Added 23 editor and 7 content assets without overwriting files. All new asset text matched on readback ignoring terminal whitespace, including CodeMirror in sections. Both generations of asset sizes matched. Replaced editor, performance and catalogue HTML using the previous complete text as the match condition. Editor and performance text matched. Catalogue readback was limited: prefix, ending and 162,699-byte size matched.
- Both root access files retained provider protection and package rules. All 400 old file URLs challenged before transfer. All 401 candidate file URLs challenged after the update and again after clearing only the test caches. These HTTPS checks excluded access files. The editor root redirected to the protected editor. The purchase approval redirect retained its template ID.
- Anonymous requests to the seven protected console paths returned 401 with Basic authentication, no-store and noindex. The public home and editor returned 200; cross-origin route checks returned the expected 404s. Both counts feeds returned identical data for catalogue `11.16.0-v3`. No usage events were sent. The console evidence dated 2026-12-29 07:02 UTC still references the production receipt for `c7287fd`. Its counts reader matches that release. Keep the V3 reader for `11.16.1-v6` paired with the future public catalogue change. Refresh the console's device column and evidence at that time.

This private checkpoint preceded owner acceptance and the production deployment above. Anonymous checks and provider file reads do not verify signed-in behavior.

### Last recorded private deployment before candidate 1

The last Hostinger handoff used a working-tree snapshot based on `39ff371`, not the unmodified commit. These records describe that snapshot only.

- [Homepage and templates](https://test.openmermaid.org/) and [editor](https://app-test.openmermaid.org/editor/): no indexing, advertising or optional aggregate reporting. No production, DNS, dashboard or password-rule changes.
- Build manifest SHA-256: `236ec596fd07eaa7f094413cc6a2dd24dcefb4705352f37665e2e2af125f3077`.
- Current pair: `ae4e616c270d3dd889f53d31a847dd3af143fc46ae67c04ed8553e16325fe2e6`.
- Prior pair: `1602f3f2dc5ebf56735759237dfec3f6fcac31bac33d43b619fadc48ca22c848`.
- Both pair IDs are the SHA-256 of `reports/staging/<id>/package.json` in local, ignored archives. All listed file hashes were checked against each archive. Keep both hosts together for [rollback](HOSTINGER.md#rollback). Preserve provider authentication, retain immutable assets from both versions, and verify access before and after any switch. The [loopback transition](HOSTINGER.md#rehearse-an-update-and-rollback) passed for these exact private IDs. Using the prior pair as `OM_PREVIOUS_PACKAGE`, Apache retained 44 assets in each direction. Chromium verified the HTML against each inventory, then exercised deferred picker, Finder, customization, draft persistence and rendering across update and rollback. No live rollback was performed.

| Host    | Packaged files including rules | Current inventory SHA-256                                          | Previous inventory SHA-256                                         |
| ------- | -----------------------------: | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| Content |                            237 | `3c0c88409c77b01d09cbb3519b6d9b297fae2b15a1fc01dd3ecf14caa0f658bc` | `62ae14cabbf014b8ad880ab905d55ac0607565b89f2e62937c1d5f56a2d6d6f0` |
| Editor  |                            169 | `ebe7f97a7d2be4bcee74821fa9d894e16a8319c91ea807c34c3568037c8bb9b6` | `c701bb49020f3eca941dae56f6e6492a523335cf1217ae46a492840cc4101a5c` |

Compute each inventory hash from the UTF-8 bytes of `JSON.stringify(pkg.files.filter(file => file.host === host))` in package order, without a trailing newline.

The [private profile commands](HOSTINGER.md#local-qualification) passed build, metadata, static example, bundle, independence and packaging checks. The loopback Apache/Chromium rehearsal exercised render, reload, SVG/PNG exports and a fresh legacy share. Hostinger MCP installed 44 new assets and 81 replacements. All 44 asset sizes matched. Both roots retained the password requirement and package rules. Eleven text readbacks matched ignoring terminal whitespace, including the homepage, editor, renderer, picker JS/CSS, catalogue JS and Gantt example. For the large catalogue HTML, the provider limited the readback; the first 99,775 characters, file size and ending matched. Anonymous HTTPS checks returned Basic authentication challenges on all 235 content and 165 editor file URLs excluding access rules. The purchase approval redirect retained its template ID. This is not an authenticated browser test or a byte-for-byte readback of every live file.

### Desktop editing assistance · local only

The noindex preview manifest `7d3210b4f17c32ee308bb500643f181597f76a5b284d23f9b937b6e4760aa0be` matched loopback. Enter carries indentation in both modes. Syntax highlighting opens the deferred editor with the current selection; Suggestions offers contextual snippets. Errors have plain-language guidance, optional line navigation and expandable parser text.

- 714 unit tests, changed-file lint, build, metadata, independence, example and bundle checks and 330 file hashes passed. Chromium passed nine focused tests including startup, accessibility, reflow and both editors. Firefox and WebKit each passed four focused editing tests. No production-profile or full-suite claim.
- All 20 operations tests passed in the Git checkout. The isolated copy without Git could not provide dashboard status. The simulated console UI passed in Chromium. Offline PHP health checks and the PHP 8.5 PDO SQLite aggregate collector checks passed. These checks do not certify authenticated hosting, monitoring freshness or live counts.

### Desktop source keyboard follow-up · local only

- Both source editors insert two spaces at the caret, indent selected lines and outdent with Shift+Tab. Escape then Tab or Shift+Tab leaves the field. A visible shortcut hint also describes both fields to assistive technology.
- Noindex manifest `4c24235d8359abe502b2c2f2023230e190c34f3ceca164efbcdfd21e1ab41e3d` matched loopback. Build, changed-file lint, 711 unit tests, metadata, bundle budgets, independence and 330 artifact hashes passed. Native undo uses the browser's deprecated insertText command when available; the range-replacement fallback does not guarantee undo.
- Both editing workflows, undo, bidirectional keyboard exit and automated editor accessibility checks passed in Chromium, Firefox and WebKit. The first concurrent WebKit run timed out before the default field appeared; all three WebKit checks passed on an isolated rerun. Chromium also passed startup JS, desktop target sizes and 320 px reflow. Desktop capture: `output/playwright/desktop-tab.png`. No deployment or manual screen-reader signoff.

### Task search follow-up · local only

On the prior build the matcher turned “three login attempts” into “tree login attempts”, sent “purchase order approval” to a timeline alternative, and missed “parallel tasks”. The [discovery tests](../tests/unit/templates/discovery.test.ts) exposed 14 failures before the change. Starter suggestions now use names, directives and aliases rather than incidental words in example prose. Sign-in and API attempts accept the supported one to five as digits or words and explain how to change the count. The search itself does not change the diagram. Unsupported limits and filtered-out recipes stay unmatched.

- Default noindex manifest `865fe183dd33858230515c500d4ef0ea4c8f5ac36630684ba4b9db805f11d002` matched loopback. Working-tree hash `8bc889fa9e48be93734616db1045dba1f228e0b8d0a2fd1cc7397e9a1ad04b7e` (514 paths before this note). No deployment.
- 708 unit tests, build, lint on the changed files, metadata, 66 examples, bundle budgets, independence and 329 artifact hashes passed. The catalogue interaction graph measured 16,745 raw and 6,899 gzip bytes.
- 11 checks per desktop engine (Chromium, Firefox, WebKit) covered both search interfaces, syntax, filters, thumbnails, homepage handoff and all three pilot downloads reopened in fresh contexts. At 1366 × 768, searching from home kept the original phrase off the URL. Changing Maximum attempts to 3 produced “3 failures reached?” with denial and a recovery offer. Captures: `output/playwright/task-search-login-hint.png` and `task-search-login-three.png`. These are not participant trials.

[Studio reports](PERFORMANCE_MEASUREMENT.md#templates-studio) on Chromium 149.0.7827.55, 1440 × 900, 4× CPU slowdown. Warm p95 ms over 50 actions each. The reference is the default noindex build `fc7d4668` in the picker record below, not the live private build. No other project builds or tests ran during each sample, but machine load varied.

| Build     |       Entries | Catalogue | Finder | Picker | Report        |
| --------- | ------------: | --------: | -----: | -----: | ------------- |
| Reference | 200 simulated |     267.8 |   82.2 |  280.8 | 1798596634734 |
| Reference | 200 simulated |      49.9 |   36.5 |   87.8 | 1798596652178 |
| Reference | 200 simulated |     110.8 |   43.8 |   99.9 | 1798596670609 |
| Candidate |            54 |     139.0 |   97.9 |  194.6 | 1798597187225 |
| Reference |            54 |      99.2 |   66.7 |  158.5 | 1798597222788 |
| Candidate |            54 |      99.5 |   43.6 |   63.6 | 1798597241619 |

The candidate passed only on repeat. All runs passed ranking parity and decoded preview checks. On each real-size run one of 100 sampled leading images was not yet ready. Do not infer a speedup or expansion approval. Recheck the candidate under consistent load before promotion.

### Desktop template picker · included in private testing

At 1366 × 768 a deep scroll hid both search and Help me choose. After typing, the dialog title covered the query. The [regression](../tests/e2e/template-catalogue.spec.ts) failed on the prior Chromium build. A sticky-row attempt leaked text above search; the results now have their own scrolling area. On WebKit, resetting scroll during input after returning from a preview left the first match 2,800 px above the viewport. Resetting before the next paint restored it. Compare `output/playwright/picker-hidden-search.png`, `picker-results-scroll.png` and `webrank3.png`.

The default noindex build passed 22 focused desktop checks (8 Chromium, 7 Firefox, 7 WebKit; axe ran only on Chromium). These included opening the last preview, returning to its thumbnail, changing and clearing a query, keyboard navigation, ranking parity, and decoding the 54 source-matched thumbnails. Working-tree hash before this note: `a538b06d1592e2b6e1e85c922932c4947d466f7076594e376a60c99c93aa7021` (514 paths). Default manifest: `fc7d4668534bc5e82266be618b4672336b2e7e19e88c4b75fe3804f147f4df97`.

[Studio benchmark](PERFORMANCE_MEASUREMENT.md#templates-studio), Chromium, 1440 × 900, 4× CPU slowdown. Warm p95 in ms (catalogue / Finder / picker), 50 actions each:

- 54 real entries: 51.8 / 34.1 / 61.2 (report 1798591908556).
- 100 simulated: 48.4 / 33.9 / 68.1 (1798591925258).
- 200 simulated: 93.8 / 64.2 / 209.4 (1798591954383). This run overlapped setup for private testing. The earlier build measured 68.4 / 36.4 / 87.1 (1798591531321). Retain the miss and repeat under controlled load before expansion. No synthetic entries shipped.

### Earlier local checks included in this handoff

The desktop split, control, thumbnail and collector changes below were local when tested. They are now included in the private package above. The older manifest and deployment notes describe their respective checkpoints.

### Desktop split resizing · local only

With the source set to 75% at 1920 × 1080, narrowing the window to 1024 × 720 left the separator reporting 75% for a 504 px source in 760 px of usable space. The first left arrow did not move it. The [resize regression](../tests/e2e/editor-layout.spec.ts) failed on the prior Chromium build (75 instead of 66). It now verifies the 34–66% range, restoration at full width, the first keyboard step, an off-centre grab and 80 px drag, and a fitted Gantt preview. The new check passed in desktop Chromium, Firefox and WebKit.

At 1024 px the first arrow moved the source edge from 504 to 489 px and expanded the preview from 256 to 271 px. Local screenshot: `output/playwright/desktop-divider-laptop.png`. The build passed type checking, metadata, bundle budgets and independence checks. Working-tree snapshot `49fc5d32d8495736955ea34f3906e9cc1c463793e6497ec49235e5ad2b505700` (514 paths before this note); the noindex manifest `f94da66d0c94ecb8a51f7e2e6538d9d251803c6f3e49b5e34e82f5c9ac5c1106` matched loopback. No deployment.

### Desktop controls and laptop split view · local only

In the previous local build the editor toolbar was 36 px high, pane buttons were 32 px square, and some homepage heading and footer links measured 19–26 px high. At 1024 × 720 the library reduced the workspace to exactly the tab breakpoint, hiding the preview, despite the side-by-side layout at 992 px. The library now narrows as it docks. The editor keeps a 56 px header at the tested laptop widths from 1024 px up, with larger controls and less vertical padding. The brand mark stays visible when the wordmark yields space to the title.

- [Desktop regression](../tests/e2e/static-and-accessibility.spec.ts): homepage links and controls, editor settings and document menus, header, library and pane actions. The editor checks 44 px minimum targets, title width, both keyboard divider extremes and toolbar containment at 769, 881, 992, 993, 1024, 1073, 1121 and 1366 CSS px. The draggable separator itself is not a 44 px button. Captures in `output/playwright/`: `desktop-targets-editor-small.png` (before sidebar adjustment) and `desktop-targets-laptop-final.png` (rendered flowchart, same 1024 × 720 viewport).
- The first revision passed 41 focused checks across desktop Chromium, Firefox and WebKit with four engine-specific skips. A subsequent title-width assertion exposed 99 px in Firefox. After adjusting the wordmark breakpoint, all three engines passed the expanded test, keyboard resize with a Gantt diagram, light/dark settings and above-the-fold discovery (12 passes on the final build). These checks do not substitute for manual assistive technology or participant trials.
- Working-tree snapshot `fd0b119717080b6ca651e09a3304bd4a8b0b2453c2aa2adfb6f6f4364fd5b6b8` (514 paths before this note). Default noindex manifest `a201d9531875ae450133de2e0d91613bd2ffefe5216e41e3f5e32c292407b0dd` matched loopback. Private and production hosts unchanged.

### Desktop search thumbnail readiness · local only

On “API retry” and “order items” a newly ranked first image could still be hidden at the second frame. The catalogue and picker now release a deferred top match immediately. Other cards retain the existing observer and native lazy loading. The [delayed observer regression](../tests/e2e/template-catalogue.spec.ts) failed on the previous build in Chromium (hidden order schema) and passed on the candidate. The [benchmark](PERFORMANCE_MEASUREMENT.md#templates-studio) now compares every ranked ID, checks the original order after each clear, and replays all ten query strings after timing to verify visible, decodable, source-matched leaders.

Chromium 149.0.7827.55, 1440 × 900, 4× CPU slowdown. Times are warm p95 ms over 50 actions each. Ready counts are loaded, unhidden leading images at sampling time (catalogue / picker), **not** measured paint. Reports in `reports/v3-performance/`. Only 54 templates are real.

| Build     | Entries | Catalogue | Finder | Picker | Ready   | Report        |
| --------- | ------: | --------: | -----: | -----: | ------- | ------------- |
| Before    |      54 |      74.4 |   36.1 |   73.1 | 48 / 48 | 1798590506399 |
| Before    |     100 |      97.6 |   48.9 |  104.0 | 49 / 48 | 1798590532308 |
| Before    |     200 |     111.8 |   49.1 |  118.1 | 47 / 47 | 1798590555204 |
| Candidate |      54 |      65.7 |   66.4 |   75.2 | 50 / 50 | 1798590613252 |
| Candidate |     100 |     134.7 |   86.1 |  105.9 | 50 / 50 | 1798590636938 |
| Candidate |     200 |      66.5 |   36.1 |  117.8 | 50 / 50 | 1798590659063 |
| Candidate |     200 |      77.4 |   49.2 |  101.3 | 50 / 50 | 1798590680568 |

At each size, total picker image requests through search were unchanged (34, 50, 63). The actual catalogue met the 100 ms p95 gate; both expansion sizes missed it. No general speedup or expansion approval. An isolated experiment reducing “project timeline” slot moves from 109 to 14 did not improve overall p95 and was discarded. No manual DOM reordering or experimental grid CSS shipped.

Manifest SHA-256 before: `10cf89f988584d80ecde3cbb8f7c1a66a95b8f7094cdf2e0e2bf7d64bfc38003`; candidate: `5cf1ecfd95b5eabef47c55223d962e637a04e116e925bf8c4247a813733387bc`. Candidate working-tree snapshot before this note: `c0cb0058bfe809ca982f1118d451f993a1b52b71647402c643b12c2dc97b6dc2` (514 paths). No hosting changes.

Nine focused desktop checks passed in each of Chromium, Firefox and WebKit (27 passes). They include observer delay, restoring and decoding all 54 picker thumbnails, ranking parity, keyboard navigation, filters and single-result actions. Typecheck, scoped lint, metadata, independence, bundle budgets and 329 file hashes passed.

### Desktop collector outage and portable navigation · local only

V3-15, December 29. A portable build with only a canonical site URL sent Finder users to that URL's editor, leaving their preview's browser storage behind. Navigation now stays relative unless the editor has a separate origin. The homepage application metadata remains absolute. The [build check](../scripts/check-built-site.mjs) looks for all 54 direct and 20 guided catalogue destinations. Three ad-off builds passed metadata, bundle, independence and manifest checks:

| Local build                               | Files | Manifest SHA-256                                                   |
| ----------------------------------------- | ----: | ------------------------------------------------------------------ |
| Portable, reporting off                   |   329 | `86f43b350228d88beaaec0e8718ddb6050bc2c9ec42eca4b981078da0c2302a9` |
| Portable, aggregate enabled               |   337 | `8c84eb6a206a1189b8b91479313bc4dc058f18e967007f8f3f8e4941e46c25d9` |
| Separate private hostnames, reporting off |   329 | `8bd084b7e6c71ce96e4f462f966477f7266ad51596db56300a58b74d8cb0f6eb` |

The [desktop browser test](../tests/e2e/telemetry.spec.ts) passed on Chromium, Firefox and WebKit in both portable builds. A no-match homepage search led through Finder to a customized release, save, rename, source edit, reload and SVG download. The test denied unexpected requests, checked synthetic input against request URLs, headers, bodies, browser console, browser preferences and cookies, and checked that previewing left the library untouched. With reporting enabled the test opted in, refused both collector endpoints and verified a single queued event with the same ID on reload. Without reporting there were no collector requests.

All three engines cleared an existing queue on Global Privacy Control and left sharing off in a fresh tab. Both collector requests reject redirects; the synthetic 307 browser check runs in Chromium only. WebKit could not fulfill a simulated redirect and Firefox did not emit the expected failure event, so the cross-engine privacy test uses a 503 instead. The separate-host build was inspected locally, not deployed. These checks do not establish real collector delivery, server log contents, participant results or release approval.

### Desktop picker image loading · local only

Working tree on `39ff371`, snapshot `c46708dd00b7f5413c2eca687e87292b45d945733fd638ae0de07f675e98d156` (514 paths before documentation). Node 24.18.0, pnpm 10.34.5, frozen offline install without scripts. Default manifest `b18e30ed4e0a6ef82e0f800fda4b95846466530052567882ceeffcc8381a7e91` matched the rebuilt loopback preview. No deployment.

Native lazy loading fetched several rows beyond the picker. An initial observer experiment also released every thumbnail by the third query: filtered slots with zero area could still intersect the dialog. Keep those slots outside the observer margin. Observe the reserved boxes of later cards and release each thumbnail once near the scrollport. Native lazy loading remains the fallback.

The earlier WebKit test tried to scroll a deferred descendant while the dialog stayed at the top. The [updated check](../tests/e2e/template-catalogue.spec.ts) scrolls each reserved slot and requires every image to enter the viewport, decode and match its template after filtering and clearing. It checks that most images stay deferred after a single match. Chromium passed eight focused checks, Firefox and WebKit six each, including search order, favorites, cancellation, focus and thumbnail restoration. Chromium also checked startup and axe in both themes. See `output/playwright/desktop-speed-onboarding.png`. Typecheck, scoped lint, independence, metadata, bundle budgets and 329 artifact hashes passed.

Sequential [Studio measurements](PERFORMANCE_MEASUREMENT.md#templates-studio), Chromium 149.0.7827.55, 1440 × 900, 4× CPU slowdown, p95 milliseconds across 50 actions per column. Images are picker requests on open + during searches. Reports in `reports/v3-performance/`. The first diagnostic predates the additional request counter. Only 54 templates are real.

| Build    | Entries | Catalogue | Finder | Picker | Images  | Report        |
| -------- | ------: | --------: | -----: | -----: | ------- | ------------- |
| b18e30ed |     200 |      88.3 |   46.0 |   92.0 | 12 + ?  | 1798589202621 |
| addc2420 |     200 |      81.5 |   44.7 |  125.9 | 22 + 77 | 1798589304298 |
| b18e30ed |      54 |      50.2 |   34.6 |   66.1 | 12 + 22 | 1798589318280 |
| b18e30ed |     100 |      84.6 |   34.8 |   78.4 | 12 + 38 | 1798589333860 |
| b18e30ed |     200 |      70.7 |   34.1 |   86.1 | 12 + 51 | 1798589349019 |
| b18e30ed |     200 |      89.9 |   49.3 |  111.8 | 12 + 51 | 1798589365179 |
| addc2420 |     200 |      61.9 |   43.7 |  142.5 | 22 + 77 | 1798589381981 |

At 200 entries, picker opening transfer fell from 158,381 to 111,871 encoded bytes. Image requests fell from 99 to 63 across opening and filtering. The 111.8 ms repeat missed the 100 ms gate. Do not qualify expansion. A manual reorder experiment moved only four slots for “project timeline” but moved 160 on clear and was discarded. The final build retains the existing ranked ordering.

### Desktop Finder comparison · local only

Default build on `39ff371`, working-tree snapshot `be55847ef63fb7cb85b199336fb93c803ce8744f177332f60d018c69c01df827` (514 paths before this note). Node 24.18.0, pnpm 10.34.5, frozen offline install without scripts. Loopback manifest `addc2420850a341044edfbc741e6158a758639a5f1b20613c8863db89b02b4fb`. No hosted changes.

At 1366 × 768, enlarging the last sign-in suggestion on `82fd3413` moved it below the viewport. Compare `output/playwright/desktop-finder-expanded-before.png` and `desktop-finder-enlarge-final.png`. The new view keeps the selected diagram beside its editor action and explanation. Escape restores the same thumbnail. The answer buttons revisit a step, retaining earlier choices and discarding later ones. See `desktop-finder-short-screen.png` at 1024 × 720.

- Eight checks each passed in desktop Chromium, Firefox and WebKit. Coverage includes [changing an answer and returning to a search with no matches](../tests/e2e/template-catalogue.spec.ts), [editor comparison without creating a document](../tests/e2e/studio-recovery.spec.ts), deferred loading, failure fallback and [guided release handoff](../tests/e2e/studio-pilot.spec.ts). Axe found no serious or critical violations in the question, results, expanded preview and release form. No manual screen-reader or participant trial implied.
- Typecheck, scoped lint, 690 unit tests, metadata for 81 pages, 66 current examples, independence, bundle budgets and 329 artifact hashes passed. Catalogue interaction code: 15,985 raw and 6,501 gzip bytes.

Chromium 149.0.7827.55 at 1440 × 900, 4× CPU slowdown, 50 warm actions per column, p95 milliseconds. Cold Finder is one opening, in milliseconds. Reports in `reports/v3-performance/`; only 54 entries are real.

| Build    | Entries | Catalogue | Finder | Picker | Cold Finder | Report        |
| -------- | ------: | --------: | -----: | -----: | ----------: | ------------- |
| addc2420 |      54 |      70.2 |   70.6 |   76.0 |        74.5 | 1798588869016 |
| addc2420 |     200 |      83.1 |   41.4 |  131.1 |       112.1 | 1798588888343 |
| 82fd3413 |     200 |      73.1 |   43.6 |  233.5 |        99.3 | 1798588910441 |
| addc2420 |     200 |     175.4 |   80.1 |  160.2 |       267.0 | 1798588936567 |

The current collection met the warm 100 ms target in this run. The simulated 200-entry collection did not. The picker missed on both builds, and the catalogue missed on the repeat. Picker CSS matched byte for byte. Picker JS matched after normalizing the deferred Finder filenames. The results do not isolate a cause. Profile the first searches and clears under controlled load before expansion.

### Desktop export after guided editing · local only

Default build on `39ff371`, working-tree snapshot `877b2310a405f9b36e8a1db3a63f65778238fa785133b0361a6ddfdd421c4efb` (514 paths before this note). Manifest `82fd3413775f847d62bf7202c1b49fcd0ad02fe93387bc3d94eb6fabea7536d3` matched the loopback preview. Hosting unchanged.

On `5a9097d2`, reloading a saved diagram and opening Export left image actions disabled until the user closed the dialog and started the preview. Export now requests that preview and announces preparation, readiness or failure. Source download stays available. Changing the PNG background no longer invalidates the SVG.

- [Editor checks](../tests/e2e/editor.spec.ts) hold the renderer request, check that image actions wait and verify that invalid source cannot export an older preview.
- [Desktop handoff](../tests/e2e/interaction-export.spec.ts) at 1366 × 768: search for employee onboarding, change the equipment owner and duration, check the March 6 outcome, open the editor, zoom, pan, fit, edit, undo and reload. Check the task label in the downloaded SVG, decode the 2× PNG for size and background, verify the same preview remains mounted and reopen the snapshot in a clean context.
- All three focused scenarios passed in Chromium, Firefox and WebKit. The first WebKit handoff timed out on the catalogue. The final test waits for the single matching result before clicking Customize. The broader Chromium run passed 31 checks across editor, interaction/export, trial files and performance; the mobile-only touch check was skipped.
- Scoped lint and formatting, typecheck, 690 unit tests, metadata, bundle limits, 329 artifact hashes and independence passed. This is automated local evidence, not an unaided trial or a release decision.

### Desktop editor picker · local only

Default build on `39ff371`, Node 24.18.0, pnpm 10.34.5, frozen offline install with scripts disabled. Working-tree snapshot `733604bd4e0f5fbd80f14837c65368b95b87a9c22e80e0337f09b7463fc1c14f` (514 paths before this note). Manifest `5a9097d2db3982f19ba8ca0e46c56281b3d370ec2071eea9ff55087e81ed34bc`. Hosting unchanged.

- A single editor result now pairs the diagram with the task question, limitations and editing actions. At 1366 × 768 compare `output/playwright/picker-desktop-api-before.png`, `picker-desktop-api-final.png` and `picker-desktop-restored.png`. Search receives focus on opening and reopening. Enter on a match focuses its preview. Escape from the preview returns to the same result.
- Seven focused [picker, keyboard and image checks](../tests/e2e/template-catalogue.spec.ts) and related Studio workflows passed per desktop engine (Chromium, Firefox, WebKit). At 1024 × 720 the guided and direct actions fit beside the preview and the search width stayed stable. Filtered cards could not take focus; the tests scrolled to and decoded all 54 restored images. The [Chromium axe check](../tests/e2e/static-and-accessibility.spec.ts) found no serious or critical violations in the single-match picker under either theme. This is not a screen-reader trial.
- Scoped TS/TSX lint, formatting, typecheck, metadata, independence, bundle limits and 329 artifact hashes passed. ESLint does not cover the stylesheet; Prettier and browser checks included it.

Chromium 149.0.7827.55, 1440 × 900, 4× slowdown. Warm p95 milliseconds over 50 actions per column. Only 54 templates are real. Reports in `reports/v3-performance/` include the earlier misses.

| Build    | Entries | Catalogue | Finder | Picker | Report        |
| -------- | ------: | --------: | -----: | -----: | ------------- |
| 182a38c9 |      54 |      86.8 |   50.0 |   93.8 | 1798587642493 |
| 182a38c9 |     100 |      89.2 |   57.9 |  107.3 | 1798587659116 |
| 182a38c9 |     200 |     116.3 |   35.3 |  101.7 | 1798587676798 |
| 5a9097d2 |      54 |      52.8 |   33.8 |   45.5 | 1798587841415 |
| 5a9097d2 |     100 |      36.5 |   33.7 |   64.0 | 1798587853501 |
| 5a9097d2 |     200 |      78.1 |   51.7 |   69.3 | 1798587867848 |
| 5a9097d2 |     100 |      44.3 |   39.6 |   52.1 | 1798587879813 |

The second build lets supporting browsers retain the layout of filtered cards outside the grid. All four runs met the 100 ms p95 limit. All 20 picker clears took under 70 ms, and initial picker image requests stayed at 22. The public catalogue also varied without code changes. These measurements do not establish a causal speedup or qualify expansion, field performance or release.

### Desktop single-match catalogue · local only

Default build on `39ff371`, Node 24.18.0, pnpm 10.34.5, frozen offline install with scripts disabled. Working-tree snapshot `dfad335832c85bd8f598ecffe6657767cd39a985d5dfafae2dabb5ae6d7abec9` (514 paths before these notes). Manifest `4cbe4958dad6f9f45a855d0469cbfbe1ac9c84caf1dbe53859247d7d3f428d5b`. No hosting changes.

At 1366 × 768 a search for employee onboarding left one narrow card in a four-column row. A single match now pairs a larger thumbnail with its existing example description and links. Multiple results retain the grid, even with one card in a subgroup. Compare `output/playwright/desktop-home-onboarding.png` and `desktop-home-onboarding-after.png`. At 1024 × 720 the preview and both editing actions for API retry stayed in view. Enter in catalogue search focuses the first preview without launching a document. With no matches, focus stays on search.

- Chromium passed 54 catalogue, static/accessibility and trial-file checks. Firefox and WebKit passed three focused checks each for homepage handoff, single-match layout and keyboard controls, and typo correction with preview. In an additional [history regression](../tests/e2e/template-catalogue.spec.ts), all three desktop browsers restored the sorted list after filtering, going Back and switching to dark mode. Each scrolled through and decoded all 54 images and checked their URLs.
- Typecheck, metadata, integrity (329 records), independence and bundle budgets passed. Catalogue interaction: 15,907 bytes raw, 6,475 gzip. The new layout reuses the same image and description as the existing card and preview.
- [Desktop review packet](V3_TASK_REGISTER.md#desktop-review-packet): 22 Chromium checks passed. Local file `reports/v3-review/studio-4cbe4958dad6f9f4-jn8Qvb.html` (SHA-256 `dc46b803cd00933babfb42294f9cb34f99a9d071fe69ba6a63251a970aec3a9a`). Verified four sets of five links, 40 source blocks, 80 embedded images and a counterexample per task. Inspected the index and release comparison at 1366 × 768. Captures: `output/playwright/desktop-review-four-batches.png` and `desktop-review-release-check.png`. These are preflight checks, not reviewer decisions, participant trials or release approval.

Chromium 149.0.7827.55, 1440 × 900 at 4× slowdown. Warm p95 milliseconds for 50 actions per column. Retain all reports in `reports/v3-performance/`. Only 54 entries are actual content.

| Build    | Entries | Catalogue | Finder | Picker | Report        |
| -------- | ------: | --------: | -----: | -----: | ------------- |
| 4cbe4958 |      54 |      36.1 |   35.2 |   70.0 | 1798587227744 |
| 4cbe4958 |     100 |      69.7 |   50.5 |  115.1 | 1798587243835 |
| 4cbe4958 |     200 |      63.3 |   36.3 |   73.9 | 1798587259023 |
| f08369b4 |     100 |      85.9 |   37.7 |  110.5 | 1798587299009 |
| 4cbe4958 |     100 |      55.6 |   35.4 |   90.2 | 1798587313380 |
| 4cbe4958 |     100 |      83.3 |   34.6 |   85.9 | 1798587328549 |
| f08369b4 |     100 |      94.2 |   48.8 |   61.2 | 1798587343735 |

The initial 100-entry picker run missed the 100 ms limit. Four of seven slow queries were clears. Sequential reference/candidate/candidate/reference repeats also showed a miss on the reference. The editor picker JS, CSS, catalogue module and benchmark script had identical SHA-256 hashes across builds. This does not isolate a cause or qualify expansion. Recheck the cost of restoring the full list on a controlled host.

### Desktop picker search · local only

Default build on `39ff371`, working-tree snapshot `1c52ff4f5b66ba1afa1e9442857e58c297816d3669ab1f3ca71512a18b7ee401` before these notes. Manifest `f08369b44b2d19ebd6b1b3be3022929c8ae4abbd7b488569b71b11877502600c`. Hosting unchanged.

The editor keeps cards mounted while filtering, puts matches in keyboard order and holds the chooser steady as the result count changes. A visibility-observer experiment left some thumbnails hidden in WebKit. The final picker uses native lazy loading. The [browser regression](../tests/e2e/template-catalogue.spec.ts) filters to one match, checks Tab order, clears the search and scrolls through every restored thumbnail to check its decoded image and URL. Desktop capture: `output/playwright/desktop-picker-native.png`.

The [expanded benchmark](PERFORMANCE_MEASUREMENT.md#templates-studio) checks 50 warm interactions per column, including first-result and count comparisons. Local reports in `reports/v3-performance/`, Chromium 149.0.7827.55 at 1440 × 900, 4× CPU slowdown. Values are p95 milliseconds. Only 54 entries are real.

| Build    | Entries | Catalogue | Finder | Picker | Report        |
| -------- | ------: | --------: | -----: | -----: | ------------- |
| 88fff01f |      54 |      34.9 |   34.0 |  140.4 | 1798586094271 |
| 88fff01f |     200 |      59.6 |   34.0 |  198.6 | 1798586073036 |
| f08369b4 |      54 |      35.3 |   33.8 |   47.9 | 1798586776831 |
| f08369b4 |     100 |      41.3 |   34.3 |   76.7 | 1798586809924 |
| f08369b4 |     200 |      71.2 |   34.4 |   72.4 | 1798586790258 |

The earlier picker exceeded 100 ms at both sizes tested. Intermediate `5a2618f0` missed at 100 and 200 (137.6 and 110.5 ms). Keep these reports. The final runs passed the three p95 thresholds, not every individual interaction. These single runs are sensitive to host load; they are not field timings or approval to expand the catalogue.

Verification: lint, typecheck, 690 unit tests, metadata, bundle budgets, 329 artifact hashes and independence passed. Chromium passed 50 catalogue, Studio, recovery and performance checks. Firefox and WebKit each passed six focused picker and comparison checks. The first WebKit run lost the loopback server; the complete rerun used the same manifest after restart. No full release matrix or human trial was run for this snapshot.

### Desktop task search and guided fields · local only

Working-tree snapshot `2ebcc8ac13a71f93a8d88a185f8009a329e5b93e6f8745386ab0f070d6f15549` on `39ff371` (514 paths before these notes). Node 24.18.0 and pnpm 10.34.5. Default manifest `88fff01fbabef1363562000d8beba59099ac06a10ff4c86f5d6183c60debb56e`. No hosting changes.

- The [guided form regressions](../tests/e2e/studio-pilot.spec.ts) initially failed on `3e17cf1d…`: expanding Generated source left less than 1% of the text area visible at 1366 × 768 and the third milestone required scrolling. Source disclosure now reveals the code without moving focus. Related inputs share rows when space permits. The final test checks all nine milestone inputs at 1280 × 720.
- All 12 new [task search cases](../tests/unit/templates/discovery.test.ts) initially failed. The same local matcher handles the catalogue and picker. Literal matches take priority, then common request wording can be removed. An explicit flowchart request must still match a flowchart; active filters still apply.
- Before the final scroll change, `c5a2d033…` passed 690 unit tests and 51 Chromium catalogue, pilot and guided workflow tests. Initial attempts exhausted temporary filesystem inodes; reruns used a separate temporary directory on disk. WebKit once stayed on the catalogue after clicking Customize visually; two isolated repeats passed. A separate first-frame test found that controls still had 172 px to move in Chromium. This shows a positioning problem, not proof of the cause of the WebKit failure.
- Entry now places the controls immediately. The final build passed type, metadata, 66 static example, bundle, integrity and independence checks. The [homepage handoff and catalogue parity](../tests/e2e/template-catalogue.spec.ts) plus the two guided regressions passed on Chromium, Firefox and WebKit (12 passes). The catalogue interaction graph is 15,794 bytes raw, 6,444 gzip. Bulk test results above apply only to the earlier build.

Studio reports under `reports/v3-performance/`, Chromium 149.0.7827.55, 1440 × 900, 4× CPU slowdown, 50 warm searches and 50 Finder actions per report. The existing benchmark uses fixed queries; the new sentence cases were checked for correctness, not individually timed. Only the 54-entry run uses the real catalogue.

| Entries       | Search p95 | Finder p95 | Cold Finder | Picker open | Report ID     |
| ------------- | ---------: | ---------: | ----------: | ----------: | ------------- |
| 54 actual     |    69.2 ms |    42.3 ms |    124.3 ms |    675.7 ms | 1798585732095 |
| 100 simulated |    50.6 ms |    33.9 ms |     65.6 ms |    491.2 ms | 1798585832151 |
| 200 simulated |   114.0 ms |    44.1 ms |     88.9 ms |    906.8 ms | 1798585749155 |
| 200 repeat 1  |    88.6 ms |    46.4 ms |    111.7 ms |    943.6 ms | 1798585795274 |
| 200 repeat 2  |    50.1 ms |    34.0 ms |     61.9 ms |    710.9 ms | 1798585817904 |

The first 200-entry search missed the 100 ms gate. In the two alternating runs, the previous `3e17cf1d…` build also varied (91.7 and 56.5 ms; reports 1798585779348 and 1798585806885). These runs do not isolate a cause or qualify expansion. Keep the failed sample. Recheck under controlled load before expansion.

### Shared guided input checks · local only

Working-tree snapshot `a75eecb0948d93014bb3d22a253e5ed00737723a65b120d8198122c02ef4eab9` on `39ff371` (514 paths before these notes), default manifest `3e17cf1dac4091f889641267d210683390e81ee4829521c0565bb17d99fbd7da`. No advertising or reporting. No repackage or deployment of this change.

The release planner accepted an object that inherited every input from its prototype. The new regression failed before the fix. All 20 generators now use the [same exact field check](../src/lib/templates/fields.ts); the release regression also covers unexpected non-enumerable and symbol fields. Template unit suite: 428 passed. The build, scoped lint and formatting, static examples, metadata, bundle budgets, independence and integrity passed. Chromium: 36 passed covering deferred loading, guided customization, download, save and trial-file import. WebKit: all four form-group loading checks passed. These targeted checks do not transfer the earlier full browser results or hosting receipts to this artifact.

### Desktop release rehearsal · local only

Separate working-tree copy based on `39ff371`, Node 24.18.0 and pnpm 10.34.5. Source snapshot `f6e0d0e7a50535c14e89d91ea2e52251687277d3009ba4645764d508e6916e71`, 513 paths before the test change. Default manifest `73fd0cf21e02601510afd8f88fcd364626ecbead938c0eb9196a00d4dfd73e5a`. Compared to the default manifest `ee462ec8…` below, only the generated editor island UID differed. Do not substitute one inventory for the other.

- Frozen offline install without lifecycle scripts, `pnpm check` (677 tests), 66 examples, metadata, budgets, independence and artifact verification passed. Separate artifact failure contract, CI configuration, three measurement tests, 20 operations tests and PHP health checks passed. `pnpm test:deployment:browser` verified the manifest in the hardened container and exercised the editor and sandbox behind Caddy. Local image ID `sha256:52d9f16f532f3c33f540f42245f262d096bcc1d1e958d3886b1b191dd526738b`; the verification script cleans up its temporary tag.
- License checks passed for 1,175 package versions (130 production). CycloneDX 1.7 generation and validation passed with 1,284 components. The generator reported a low-severity warning about an inherited environment variable. Both reports are archived with the browser evidence.
- Full Chromium run: 238 passed, 23 skipped, one failure. The old launch test expected two links even on pages with the new enlarged preview. Updated the [launch contract](../tests/e2e/launch-contract.spec.ts) to verify the header and source links individually, plus each template's enlarged image and editor destination. That test then passed separately on the unchanged artifact for all 54 templates and 12 guides. This was not a second full run.
- Full desktop Firefox: 148 passed and 114 skipped. Desktop WebKit: 147 passed, 114 skipped, one failure waiting for the release customization dialog. After five seconds the page still showed the initial workspace loading message. Repeating that check alone three times on the same artifact with one worker and unchanged timeouts passed three times. This does not explain the initial timeout or establish a clean full run. Initial browser reports and the manifest are archived locally in `reports/v3-review/desktop-73fd0cf21e026015/`.

### Keyboard preview and matching split builds · local only

Working tree on `39ff371`, 513 paths, snapshot `79866f21b9e18db41b1ed7fd014c690a59829d8d057052cd2f21e7e615e9cf4c` before these notes. Node 24.18.0, pnpm 10.34.5, frozen offline installs without lifecycle scripts. Default manifest `ee462ec84c27e99498fcda3f33a71427b55384dd7afb0d4aec2ceaddb9f77658`. Separate from the earlier Lighthouse run below.

- In the earlier enlarged Gantt view, pressing Tab three times reached the source behind the overlay. The native modal now focuses Close preview, keeps the background inert and returns focus to Enlarge diagram on Escape or explicit close. Screenshot: `output/playwright/om-modal-release.png`. Three focused checks each passed on Chromium, Firefox and WebKit. The [browser regression](../tests/e2e/static-and-accessibility.spec.ts) also verifies the enlarged view opens the correct template.
- Chromium static/accessibility, pilot and trial-file selection: 42 passed. Desktop Firefox and WebKit pilot and trial-file selections: 11 passed and one Chromium-only skip each. All three engines reopened edited files for the three trial tasks in clean profiles. No participant timings or manual accessibility approval are implied.
- Default and all three [split profiles](HOSTINGER.md#local-qualification) passed build, metadata, static examples, budgets, independence and manifest checks. Private `pnpm test:build-reproducibility` reproduced all 329 file hashes. Every split profile passed packaging and rejection tests, Apache HTTP/HTTPS and Chromium loopback. These now include both the enlarged preview launch and homepage guided shortcut. The aggregate profile passed the PHP 8.5 CLI SQLite harness separately. Counting was unavailable during the split browser checks; advertising was off.

Local archives under `reports/`, verified before and after copying. Inventory hashes use the rule in the private handoff above:

- Private: `staging/811fd55879e5aa4702817e8b66d4024871196ff2358ac66d7eab55d541f17e28`
  - Manifest: `22ea804c04fed94442f18809f56c5575c0376b3c6f9852b59dc2e3e94cde15ba`
  - test.openmermaid.org (237 files): `82d9988eb137e431852823f445c3f551e0f58771d172b09eec03da415b0e12d8`
  - app-test.openmermaid.org (169 files): `68a245f6882250e8715504218744314ef366202c55df13405b307890e0f98454`
- Static rollback: `hostinger/327430336643428d18e81f9421828b002d9325dfddf54c5709b2d6e49af47d7f`
  - Manifest: `2139db5959d6ed823eb0310cced2cc820fa1f7d1c0abb5a81e93f89f52715f53`
  - openmermaid.org (237 files): `d383751f5b21a0b05fd53d5bd233d23de079f5691b7541b3a60d0cf223649c7a`
  - app.openmermaid.org (169 files): `24da6b377d08a3d5a3454cbb4514db3b671b288c9ed33cb865af6398bb0ec5b1`
- Aggregate and homepage ownership: `hostinger/7d93f810b7388b3c61867124171a06a663c13419eaad87f527bd433636aaa921`
  - Manifest: `6ec760784c5dd7d86b82a22cec218b4d725248d7558d1ec0b3724f80424693ff`
  - openmermaid.org (246 files): `852e8e49f2f978fa0f8f63b2d94c9e45a47a8150d39922af45cc8cd51c87c169`
  - app.openmermaid.org (179 files): `7f15fa2629150986455e611bcd659965b2b00a44268a8883a9c0f35730b1032b`

Update and rollback rehearsals retained 37 old and 37 new assets for the private transition from `1602f3f2dc5ebf56735759237dfec3f6fcac31bac33d43b619fadc48ca22c848`, 89 and 228 for the production rehearsal from receipt `7668359839319dc54caa92fc6a9dd10db8076cc1cde812ed4949d756cbae7be0`, and 22 and 39 from the new static fallback to aggregate. Each exercised the old, updated, restored and re-updated clients, checking deferred picker, Finder, guided form, draft and palette. No files were published. Full release CI, human review, trial evidence and release authorization remain separate gates.

### Desktop discovery and template pages · local only

Default manifest `8b2be28d494362d9bde2d8ae74b2fbe69b64bdd5e59d6223e0b6a9ff10153d43` (working tree on `39ff371`, Node 24.18.0, pnpm 10.34.5, frozen offline install, 81 pages, 329 records). This is a loopback preview. It is not the hosted pair or a deployment package. Ads and aggregate reporting are off.

- At 1440 × 900 the previous homepage left one word on a headline line and hid the featured diagram names below the fold. The new heading balances across two lines, the first section links to the 20 guided templates, and featured cards put names above the source-matched images. At 1024 × 720, 1366 × 768 and 1440 × 900 the search box, Finder, guided shortcut and all three names were in view before scrolling.
- The template question, actions and example now share the first row on desktop. Chromium checked all 54 details at 1280 × 720: all images decoded, no horizontal overflow, and both the image URL and direct editor URL matched between the page and enlarged view. The lowest edges of the primary action, diagram and enlarge button were 521, 436 and 576 px respectively. Local captures in `output/playwright/`: `omux-detail-test.png` (before), `omux-side-test.png` and `omux-expanded.png` (after).
- Chromium passed 48 catalogue and static/accessibility checks. Desktop Chromium, Firefox and WebKit each passed the three focused checks for discovery, Finder load failure and enlarged preview. The keyboard check opens with Enter, closes with Escape, verifies focus returns and launches the expected release document from the enlarged view. An early run used an ambiguous filter selector and lacked WebKit runtime libraries; the final runs target the checkbox specifically and use the local WebKit libraries. Metadata, artifact hashes, bundle budgets, independence, scoped lint and type checking passed.
- Separate opt-in build **before** these presentation changes: `83847372f0e120a89b04e42fb187e74b4d4bc192e894f67be368a3d4c16e1b5d`. All 32 telemetry unit checks and three Chromium cases passed with a simulated collector, including failed saves, retry identity, opt-out and Global Privacy Control. No hosted collector or real user data was involved.

Desktop Lighthouse: all 15 samples (three per route) scored 100 in Performance, Accessibility, Best Practices and SEO with zero CLS. Median LCP: homepage 289 ms, catalogue 422 ms, release Gantt 329 ms, release dependencies guide 313 ms, editor 389 ms. The operations reader classified all 15 as local desktop results. The preview excludes crawlability and robots audits. These are lab scores, not live Core Web Vitals, indexing evidence or a promotion decision.

Local Lighthouse archive: `reports/v3-review/lighthouse-8b2be28d494362d9/`. Studio JSON in `reports/v3-performance/` uses the full manifest hash and report IDs below. Chromium at 1440 × 900, 4× CPU slowdown, 50 warm actions per interaction. All p95 values met the 100 ms gate. The 100- and 200-entry workloads repeat existing examples, not additional published templates.

| Entries       | Search p95 | Finder p95 | Cold Finder | Picker open | Report ID     |
| ------------- | ---------: | ---------: | ----------: | ----------: | ------------- |
| 54 actual     |    61.9 ms |    50.0 ms |     82.6 ms |    406.9 ms | 1798583638767 |
| 100 simulated |    47.1 ms |    33.7 ms |     65.4 ms |    361.1 ms | 1798583649209 |
| 200 simulated |    49.6 ms |    34.5 ms |     66.8 ms |    537.8 ms | 1798583660110 |

### Desktop guided review · local only

The prior default manifest `e16ee6e4bbd1752acb052f43dfc938cb221b1e42143474925c6340a450b9627e` passed the full Chromium project (236 passed, 23 skipped). A 1366 × 768 walkthrough found that the purchase-approval chart left ample space on both sides but had very small labels. On wide screens the guided workspace now moves preview controls beside the canvas and places the result beside the actions. The same fitted chart grew from approximately 434 to 544 px tall at that viewport. At 1024 × 720 the release result and actions remained visible. The editor for direct source editing is unchanged.

Updated default manifest: `af9ee0ae2a3389447c1ddd78254f4e64c6316fe7d9cbdf09059e79fd03c69137` (working tree on `39ff371`, Node 24.18.0, pnpm 10.34.5, 329 records, ads and reporting off). Not the packaged or deployed versions below.

- [Review packet](V3_TASK_REGISTER.md#desktop-review-packet): `pnpm review:studio` passed 22 Chromium checks, including the longer release title and the changed notes dependency. All 20 recipes showed the expected changed source, downloaded a matching file and reloaded from a new saved document. Local HTML `reports/v3-review/studio-af9ee0ae2a338944-sIFulj.html` (SHA-256 `cc52b628484bc911d5211f1c333f4442a8477814dc007bdb00ea64b59f4d6ab7`). Checked 20 linked sections with 40 source blocks, 40 live diagrams and 40 light/dark catalogue cards. All images decoded. The release comparison showed the milestone shifting from March 6 to March 8. This does not establish human acceptance of the collection.
- Chromium examples, pilot, recovery and trial-file suites: 39 passed. At 1280 × 800 all 20 guided previews had at least 600 px of height, controls outside the canvas, a visible result and the primary action in view. Separate metadata, artifact, budget and independence checks passed.

- Operations, business, pilot and trial-file selection: desktop WebKit 21 passed, one Chromium-only skip. Firefox 20 passed, one skip, one width assertion failed (43.99999809265137 via browser protocol); rerunning the failed test with the DOM rectangle's width and height passed at the unchanged 44 px minimum. These checks use synthetic data, not timed participant trials.

### Palette rollback and split packages · local only

Snapshot `32113b941f9d1179fb0cb21400bc3e8374d9870d21c088b2c265c3673c69c5b4` (512 paths before the notes below, same digest recipe as the desktop checks). Working tree on `39ff371`, Node 24.18.0, pnpm 10.34.5, frozen offline installs without lifecycle scripts. Not a clean commit or a deployment.

The prior rollback test covered only a built-in theme. Saving Ocean blue with the initial aggregate candidate `14f468f18068383ba22c3adf69f8ebfd7fa147e1331f6e17643fd9b5ec70627a` and restoring production receipt `7668359839319dc54caa92fc6a9dd10db8076cc1cde812ed4949d756cbae7be0` opened the starter instead of the saved draft. Do **not** use that candidate. The [storage adapter](ARCHITECTURE.md#local-document-service) and [rollback checks](HOSTINGER.md#rehearse-an-update-and-rollback) now cover fallback rendering on the old client and exact color recovery on re-upgrade without an intervening old-client edit.

New local archives under `reports/`, with the SHA-256 of each host inventory computed as above. Verified all files with the dashboard verifier before and after copying. No ad serving.

- Private: `staging/51b4fce78f5087666a4c51175b2c2a810b95de438decd57436f85f0ebcbfb72a`
  - Manifest: `c2120f8e74f62429be0509bc46a2dab711c6b32d310bb2c53e85212d048ff6b2`
  - test.openmermaid.org (237 files): `331f3d408805c9aedc8ebcbb56de21cf708943226b9b827c08ca61d74c63b851`
  - app-test.openmermaid.org (169 files): `0fbfb9f61cdaa37e1480206af589ee516a0ba7a6f642fb36c21465ac7a3b2c6c`
- Static fallback: `hostinger/5395eaa726c0bf0e117fb1704ff663c87d26d7cabd70253b7f57926ec1d56e96`
  - Manifest: `febeb65ac71afb453ecaa779af0141da185b11fc82f85cd1ef0e70b6eede0ad9`
  - openmermaid.org (237 files): `3c4814e5154300314c38cfe318d3c3eaae1b1286be90ad9a50e5af385002a702`
  - app.openmermaid.org (169 files): `9df1c4858c839a27ddeda093a941a94e2f5581c9b1c0917ad16ad0c17dc3b0ad`
- Aggregate with homepage ownership: `hostinger/282346f45da961436141e99b25886a81e707ad43097e1d436084c725bbebd0e7`
  - Manifest: `b6529b53f896f43cb8d1987fef412ac562a00f1b5b6970771b15b214cc34b134`
  - openmermaid.org (246 files): `f29656436a497c566bea18a830ab75006d8857a2828fa4b8f9511e836963c411`
  - app.openmermaid.org (179 files): `8fc9531867ab24574eee075392a2aced910200011cd0f9d7972666f29ce81fd8`

All three profiles passed the [runbook](HOSTINGER.md) build, metadata, bundle budgets, independence, artifact checks, packaging, rejection tests, and the Apache and Chromium HTTP/HTTPS rehearsal. The opt-in counts profile passed the PHP 8.5 CLI SQLite harness separately. Browser checks used loopback only; the aggregate count GET was deliberately unavailable.

- Production receipt `7668359839319dc54caa92fc6a9dd10db8076cc1cde812ed4949d756cbae7be0` to aggregate: 89 old assets retained on update, 228 new assets on rollback.
- Private pair `1602f3f2dc5ebf56735759237dfec3f6fcac31bac33d43b619fadc48ca22c848` to new private: 35 retained each way.
- New static fallback to aggregate: 22 retained on update, 39 on rollback.

Each transition verified fresh HTML, deferred picker, Finder, guided form, source and palette through rollback and re-upgrade. The default artifact `e16ee6e4bbd1752acb052f43dfc938cb221b1e42143474925c6340a450b9627e` passed metadata, independence, budgets, 33 Chromium checks (editor, launches, recovery and workspace) and four focused checks each in desktop Firefox and WebKit. 677 unit tests and the coverage gate passed. Lighthouse results below predate this storage change. Full release CI, human review, provider behavior and owner approval are not established by these local tests.

### Desktop release checks · local only

Working tree based on `39ff371`, Node 24.18.0, pnpm 10.34.5. Default noindex build, ads and optional reporting off. Installed from the frozen lockfile offline with scripts disabled. Manifest SHA-256: `7f2ef52f7175b07898e63943393f07d9427e6d32b292a3ddbf9ca3516e9794ca` (81 HTML pages, 329 file records). Snapshot before this verification note: 511 files, SHA-256 `bbd80763c0e2893d0d13c597f6d651f56f13647e4e12c926b4bb8409aad58a77` over sorted present tracked and nonignored paths, each followed by NUL, lowercase SHA-256 hex of the file and LF. This is not a clean release commit.

- A second checkout could silently test an older site already listening on port 4321. The new preview check rejected that mismatch before browser tests and accepted the matching build on 4385. It compares the exact manifest and three HTML entry points. Full local artifact verification is separate.
- The dashboard tests need Git metadata. They failed in a source-only copy and passed after providing a separate local clone's Git metadata and HEAD index, without changing the dashboard assertions.
- Build, formatting, lint, type checks, 669 unit tests, 20 operations tests, CI config, examples, metadata, budgets, independence, artifact integrity, license checks and SBOM generation passed. Selected Chromium checks: 72 passed, including all 66 example launches, source-matched thumbnails, the editor, accessibility and the operations console. Ten focused checks each passed on desktop Firefox and WebKit. No new physical device testing.
- The first desktop audit showed a homepage shift of 0.048 in one of three samples. The search form now renders with the initial HTML; the no-script fallback hides it and retains navigation. All three initial editor audits found a visible/accessible button label mismatch despite an accessibility score of 100. The new standalone assertion failed against those saved reports. The corrected picker uses “Templates” for both names. The rollback rehearsal still recognizes the earlier name.

- `pnpm lighthouse:desktop` passed. Each of the 15 samples scored 100 in Performance, Accessibility, Best Practices and SEO with zero CLS. Median LCP: homepage 273 ms, catalogue 382 ms, release Gantt 311 ms, release dependencies guide 313 ms, editor 376 ms. The operations reader imported all 15 as local desktop measurements from `reports/lighthouse-desktop/`. These are lab runs with indexing audits excluded, not production speed or ranking evidence.

Not a release sign-off. Other Lighthouse matrices, full browser CI, manual reviews and split-host deployment rehearsals on the exact release revision remain separate. Neither hosted origin was updated.

### Desktop search and thumbnail qualification · local only

The earlier local manifest was `668584c89ed5f595045932abf2cb83e73417ddcfa74b953fc3b894d597b2ec08` (working tree on `39ff371`, 81 pages, 329 records). No Hostinger deployment. This supersedes the local search stress finding below for this build only.

Chromium 149.0.7827.55, 1440 × 900, 4× CPU slowdown, same [50 queries and 50 Finder actions per run](PERFORMANCE_MEASUREMENT.md#templates-studio). No other project tests or builds ran during these measurements. The actual workload serves the unmodified build. Larger workloads repeat existing tasks with distinct asset URLs. The gate remains 100 ms at p95, including both animation frames. Local JSON filenames in `reports/v3-performance/` start with the manifest and end with the report ID.

| Entries       | Search p95 | Finder p95 | Cold Finder | Picker open | Report ID     |
| ------------- | ---------: | ---------: | ----------: | ----------: | ------------- |
| 54 actual     |    53.4 ms |    38.8 ms |     66.3 ms |    580.3 ms | 1798580729221 |
| 100 simulated |    56.1 ms |    35.6 ms |     66.0 ms |    498.9 ms | 1798580757287 |
| 200 simulated |    69.5 ms |    40.7 ms |     65.9 ms |    593.9 ms | 1798580716902 |
| 200 simulated |    83.3 ms |    36.3 ms |     83.0 ms |    701.6 ms | 1798580745140 |
| 200 simulated |    55.2 ms |    37.6 ms |     62.1 ms |    607.0 ms | 1798580769381 |

One individual search (“workflow”, 110.6 ms) exceeded 100 ms. All five p95 checks passed. The actual catalogue HTML measured 22,489 bytes gzip, the deferred picker index 12,695 bytes gzip and the eager catalogue interaction graph 6,292 bytes gzip. These are local lab results, not field INP, independent trials, expansion approval or a release decision.

Earlier local attempts did not settle the issue. Shortening the index and removing the redundant card container query alone (`3a90333b`) still produced 200-entry search p95 of 118.8, 129.4 and 106.3 ms in the instrumented series. Reusing the first grid (`45507b5d`) yielded 126.2, 121.9 and 102.3 ms. A diagnostic first pass observed 15 new requests during “workflow”. The final version also keeps the first eight cards on native loading and limits later image reveals to the viewport plus 360 px when supported. Initial image requests still measured 20; do not attribute a fixed speedup to a single change.

Build, lint, 669 unit tests, static examples, metadata, budgets and independence passed. Desktop catalogue and trial-file selections: Chromium/Firefox 39 passed, one skipped; WebKit 19 passed, one skipped. Chromium and Firefox were run separately after a WebKit-only executable path prevented those two engines from launching. The Chromium static/accessibility selection passed 29 checks. Scrolling the actual catalogue loaded all 54 matching previews. The DSL, EBNF and PEG railroad starters describe the same share syntax using different source dialects; the three matching SVGs rasterize to identical WebP bytes, so there are 52 distinct thumbnail files.

### Earlier desktop layout follow-up · local only

The December 29 desktop changes have **not** replaced the private pair above. The layout build manifest SHA-256 was `e22d35be1375c2d8e5a2a77fb29fbb3eaecdd4d662e3f4f726a07043423ee645` (81 pages, 329 records).

- With “project timeline” in the catalogue, Chromium showed the entire first row of primary editor actions without horizontal scrolling. The buttons ended at 693 CSS px for 1024 × 768 (three columns), 1280 × 720 and 1366 × 768 (four columns), and at 743 px for 1440 × 900 and 1920 × 1080. After adjusting the disclosure, search, Filters and Clear all kept their bounds on expansion at 1280 × 720.
- The Gantt starter used automatic half-day ticks with date-only labels. For new copies only, the deliberate correction is one daily tick. The source-matched SVG, WebP and live 1280 × 720 preview showed July 1–6 once each. The frozen V2 reference remains unchanged; the contract test checks that the interval is the only source difference and checks the six rendered labels.
- Catalogue, static accessibility and trial selections across Chromium and Firefox: 94 passed, four skipped before the Gantt correction. Desktop WebKit catalogue and trial selections: 19 passed, one skipped. Final build: 668 unit tests and 17 Chromium editor layout and performance checks passed, plus metadata, example integrity, bundle budgets and independence checks. These are local checks, not field measurements, human review or production sign-off.
- **Search stress target still open.** `pnpm performance:studio` at 1440 × 900, 4× CPU slowdown, 200 simulated entries and 50 trials returned search/Finder p95 of 168.4/62.2 ms, then 78.8/46.9 ms on the same final manifest. The first run missed the unchanged 100 ms search gate. Search event dispatch alone was 21.8 then 10.7 ms p95. Inspect the time between dispatch and paint on an isolated runner before qualifying expansion beyond the actual 54 templates. Local reports end in `1798580124704.json` and `1798580143083.json` under `reports/v3-performance/`.

### Earlier local baseline at `1769116`

This table summarizes the earlier build only. Do not attribute these passes to the private build above.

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

### Protected test rehearsal at `39ff371` (2026-12-29)

The [private Hostinger profile](HOSTINGER.md#local-qualification) passed the build,
metadata, independence, package rejection, Apache and Chromium checks. Advertising,
telemetry and indexing were off. The two target roots are separate from production.

- Build manifest: `8fb8b4bfe88a343d73e9760f1f933fed2b7389845315080e915a3984ce712df5`
- Package inventory: `79ca04e4b6cc3e70741bca05f5fdbd5396e1767f3ba1d884ab382b6bb17b54ec`
- Content: 234 files. Editor: 168 files. Each transfer archive excluded only its
  root `.htaccess` so extracting it cannot replace the provider's password rules.

On loopback, extract each archive into its own empty Apache root. Combine a
synthetic Basic authentication block with that host's packaged root rules. Check
each URL in the inventory except the six `.htaccess` files, using HTTPS and a
loopback address override. All 396 anonymous requests returned 401. After sign-in
all 396 response bodies matched the inventory SHA-256 values. Chromium navigated
from the Gantt starter to the separate editor, saved locally and rendered the chart
in the sandboxed frame. This rehearsal does not establish live DNS, certificates,
Hostinger access control, transfer or acceptance by participants.
