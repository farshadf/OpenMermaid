# V2 catalogue, public examples and utilities

Local review of V2-11 and V2-16–18, using the default noindex profile with ads and aggregate telemetry disabled. This is not a production or search-traffic report. See the [verification ledger](../V2_VERIFICATION.md) for the editorial record and launch gates.

## Reproduce

Run these from a clean install with Playwright Chromium available. The screenshot flag is optional. Do not point the tests at a development server or a stale preview.

```sh
pnpm build
pnpm test:metadata
OPEN_MERMAID_CAPTURE_CATALOGUE=true pnpm exec playwright test --project=chromium --workers=1 tests/e2e/template-catalogue.spec.ts tests/e2e/tools.spec.ts tests/e2e/static-and-accessibility.spec.ts tests/e2e/editor-layout.spec.ts tests/e2e/source-cleanup.spec.ts
```

The metadata gate checks every card against the maintained slug, title, detail URL, thumbnail and structured list position. It also verifies each example's source digest and Mermaid version, compares the published SVG to the checked-in example, and checks the editor's digest-addressed copy. This detects a swapped image even when the total number of thumbnails is unchanged. A matching digest alone cannot prove that a rendering is useful.

Review the paired `output/playwright/{release-gantt-recipe,oauth-code-recipe,order-schema-recipe}-{light,dark}.png` tiles and `output/playwright/troubleshoot-{320,390,1440}.png` guide examples after each content change. Use the tile to identify the type and shape, then use the detail page for labels, the text description and selectable source.

## Local observations

The build from `a9c7c0c` used Mermaid 11.16.0. It produced 63 HTML files, 61 canonical routes and 212 manifest entries. All 48 public examples matched their expected source and published assets. The catalogue interaction script measured 2,777 gzip bytes. Repeat these checks against the integrated release and its pinned renderer.

The single-worker Chromium run passed 51 of 52 cases on the first attempt. One existing cleanup test exceeded its five-second editor startup assertion before reaching the cleanup action. The unchanged case passed in 2.1 seconds with `--last-failed` on the same artifact. The cause of the initial timeout is unconfirmed.

- Each of the 40 catalogue tiles retained its own example without JavaScript and under sorting and grouping. The three new recipes also passed the filtered recipe view in both themes. Six inspected captures showed parallel checks and a milestone, three distinct OAuth participants, and two entities connected through a line item, respectively. All fitted within their cards. The sequence labels are necessarily small at thumbnail size.
- In the dark-theme troubleshooting guide, the decision loop and both branch labels were visible on a light background at all three widths. The caption remained readable below. At 320px the diagram itself is small; keep the description and keyboard-focusable source available.
- Chromium reported no serious or critical axe findings on the 16 public pages checked, the editor shell or the cleaner review dialog. A late synthetic usage update preserved keyboard focus. A failed renderer startup left the source usable; pressing Enter on Retry preview produced the Gantt diagram without re-entering the source. The cleaner preserved comments, original source and keyboard focus through review, apply, undo and cancellation. Both converters required an explicit download.

## Scope and release follow-up

- The 320 × 225 CSS pixel viewport reproduces the available layout space of a 1280 × 900 viewport at 400%. It does not exercise browser zoom controls or a physical mobile keyboard.
- Keyboard sequences, accessible names, focus restoration, emulated forced colors and axe checks complement the [manual release matrix](../ACCESSIBILITY.md). They do not establish screen-reader compatibility, real iOS behavior or WCAG conformance. The editor axe scans exclude the isolated renderer.
- No verified search impressions, landing-page clicks or publication dates are available here. Keep these pages out of the approved advertising inventory. Improve the existing guide before adding another page about pasted diagrams; check aggregate search queries after publication for a distinct unmet need.
