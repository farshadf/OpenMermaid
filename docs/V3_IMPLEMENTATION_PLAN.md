# Open Mermaid V3 implementation plan

Status: release planning pilot in local qualification. See the [verification record](V3_VERIFICATION.md) and [first user trial](V3_PILOT.md). Use this as the single work order for [Templates Studio](V3_PLAN.md). V3 names the product release. It does not change the document, share, renderer, or telemetry schema versions.

**No AI dependency.** Build search and Finder with local rules over reviewed tags. Generate Mermaid with typed functions in the browser. The entire flow must work on the static build with no API key, model, search service, or new backend.

## Build one complete task first

Start with V3-01. Take the existing release schedule through search, Finder, customization, a new document, and export before building the other forms. Run the first user trial on this path. Fix the shared controls before expanding the library.

| Milestone               | Work            | Dependency                                  | Evidence needed to advance                                                                      |
| ----------------------- | --------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 1. Shared definitions   | V3-01 to V3-03  | Current V2 checkout                         | Existing routes and sources agree across all consumers.                                         |
| 2. Catalogue            | V3-04 and V3-05 | V3-02                                       | The same search finds the same tasks in both places. Every tile has its own example.            |
| 3. Diagram Finder       | V3-06 and V3-07 | V3-02, then integrate with V3-05            | Reviewed cases yield useful, explained choices in at most four questions.                       |
| 4. Guided customization | V3-08 to V3-10  | V3-02 and V3-03                             | A release plan survives editing and export. Cancellation never changes an existing document.    |
| 5. First collection     | V3-11 and V3-12 | Milestones 1 through 4 and a pilot trial    | Twenty guided tasks pass visual and semantic review.                                            |
| 6. Catalogue growth     | V3-13           | First collection passes V3-14 to V3-16      | Repeat small batches to 100 distinct entries. Review demand before expansion toward 150 to 200. |
| 7. Qualification        | V3-14 to V3-16  | Start at V3-01. Repeat before each release. | Record test results, manual trials, package checks, and a release decision.                     |

After V3-02, work on search, Finder logic, and the release generator in parallel. Give one maintainer ownership of the catalogue definitions and versions. Integrate the two wizard interfaces after their pure functions pass the fixtures. A failure blocks the affected batch, not the existing editor. No milestone authorizes publication, advertising, or a provider change.

The content maintainer owns task accuracy, examples, and guides. Frontend engineering owns the shared rules, interfaces, and editor handoff. QA owns independent fixtures and user trials. The release owner checks both host packages and records the decision.

## 1. Establish the shared definitions

### V3-01. Capture a reproducible reference

1. Record the source revision, lockfile, Node and pnpm versions, build profile, browser, and artifact digest. Use [the V2 catalogue checks](evidence/V2_CATALOGUE.md) and the [performance procedure](PERFORMANCE_MEASUREMENT.md).
2. Recount the catalogue with Node 24. The planning baseline at `b6f212f` is 40 templates, including 34 starters and six recipes, plus eight guides.

```sh
node --input-type=module -e "import { diagramTemplates as t } from './src/data/templates.ts'; import { guides as g } from './src/data/guides.ts'; console.log({templates:t.length,starters:t.filter(x=>x.kind==='starter').length,recipes:t.filter(x=>x.kind==='recipe').length,guides:g.length})"
```

3. Save a test fixture with each existing slug, kind, directive, maturity, source digest, and launch URL. Include legacy starter IDs. Preserve the default source and the supported diagram families. Require review for intentional changes to this fixture.
4. Record current results for "project timeline", "approval workflow", "API retry", "order items", and "sign in". Include one misspelling and one unsupported task. Measure the direct path to a working source and preview before adding code.
5. Establish a synthetic library with a dirty document, a pending recovery record, a shared snapshot, and a second tab. Reuse it for each launch and cancellation test.

**Pass when** the reference distinguishes a missing template from a ranking failure. Keep local evidence separate from production and user observations.

### V3-02. Extend the existing template record

Use [DiagramTemplate](../src/data/templates.ts) as the authoring contract. Keep its existing fields and stable slugs. Add the following proposed fields. Define finite vocabularies in `src/data/template-taxonomy.ts`. Keep translated interface copy in `src/i18n/en.ts`.

| New field                                             | Authoring rule                                                                                                               |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `question`, `objectiveIds`, `scenarioIds`, `focusIds` | Write one reader question. Tag the goal, context, and distinction the example actually illustrates.                          |
| `familyId`, `industryIds`, `collectionIds`            | Use shared IDs. Keep directive aliases separate from industry and task synonyms.                                             |
| `difficulty`, `publishedOn`                           | Use beginner, intermediate, or advanced. Keep missing publication dates unknown. Do not treat rebuild time as a new release. |
| `aliases`, `relatedSlugs`                             | Add reviewed phrases and distinct alternatives with a reason to choose each one.                                             |
| `exercise`, `tradeoff`                                | Specify a change, an expected outcome, and one question this example does not answer.                                        |
| `customizerId`, `customizerVersion`                   | Omit both for source-only entries. Otherwise require a registered generator and reviewed defaults.                           |

Validate unique slugs, positive ranks, family coverage, known IDs, guide links, and related targets at build time. Reject self-links, duplicate canonical tasks, orphan generators, mismatched versions, and unreviewed duplicate sources. Keep the first editor source equal to `DEFAULT_MERMAID_SOURCE`. Test a missing slug, a swapped image, and a broken reference as failures.

**Pass when** all original entries compile and retain their exact source unless an editor reviewed a deliberate correction. Keep a separate list of proposed content. Unfinished placeholders must not enter the public build.

### V3-03. Generate separate views of one catalogue

1. Keep [public templates](../src/pages/templates/index.astro) and guides as static Astro pages. Emit compact search tags on cards. Generate the editor picker index from the same fields. Include the source digest but omit page prose and form code. Never import the full authoring module in a public runtime.
2. Reuse [the editor example builder](../src/lib/site/editor-examples.ts) and [launch resolver](../src/features/editor/launch.ts). Use the task name instead of a generic family label for new document titles. Keep old documents untouched. Load source only on explicit launch or selection. For a growing index, measure before splitting by family. Resolve all chunks through a fixed build manifest, never a user-supplied path.
3. Keep [the language catalogue](../src/lib/mermaid-language/catalog.ts) for syntax coverage. Separate the picker payload from that module so it does not pull every recipe, source, and generator into the browser. Keep [Astro chunk rules](../astro.config.mjs) and the package asset checks in sync.
4. Preserve the public image path `/examples/templates/<slug>.svg`. Use the existing `/editor-examples/<digest>.svg` for picker and Finder previews on the editor host. Compare the generated source digest, Mermaid version, and published SVG bytes. Reject fallback artwork.
5. Keep telemetry version and slug checks in V3-15. Treat the current `11.16.0-v3` catalogue identifier as a collector contract, not a release number.

**Pass when** the public card, editor card, exact launch, and default guided output identify the same example. No public page ships Mermaid, CodeMirror, or the editor. A plain editor launch loads neither wizard.

## 2. Improve the catalogue and search

### V3-04. Match tasks and syntax in both places

Replace the all-token substring rule in [catalogue.ts](../src/lib/templates/catalogue.ts) and the separate phrase filter in [TemplateDialog.tsx](../src/features/editor/TemplateDialog.tsx) with one pure matcher. Share normalization and scoring. Keep DOM and Preact code separate.

1. Bound the query to the existing 120 characters. Normalize case, accents, punctuation, and spaces. Recognize full phrases before expanding individual words. Preserve technical tokens such as `C4`, `ER`, and `OAuth`.
2. Apply selected facets first. Match any value within a facet and require all selected facets. Rank exact task titles and directives first, then reviewed phrase aliases, complete token matches, and prefixes. Use recommended rank and slug as stable tie breakers.
3. If strict matching yields no rows, try one insertion, deletion, substitution, or adjacent transposition on one token of at least five characters. Compare only with the finite vocabulary. Label the correction. Keep the original query editable. Never silently drop a filter.
4. For a true miss, offer **Clear filters**, **Help me choose**, and the closest applicable starter as an explicit alternative. Avoid a false exact match. For an empty query, preserve the current sort order.
5. Build paired fixtures. "Project timeline" must include `release-gantt-recipe` in the first three. "API retry" must lead to `api-retry-recipe`. "Relese schedule" must suggest the release plan. "Approval workflow" must suggest a flowchart until the approval recipe exists, then rank that recipe first.

**Pass when** both interfaces return the same ranked slugs for the same query and filters. Test accents, empty input, pasted punctuation, very long input, and no matches. Search uses no remote service.

### V3-05. Retain a browsable catalogue

- Add links to `/templates/#finder`, `/templates/`, and `/templates/#template-query` on [the home page](../src/pages/index.astro). Keep the home page static. Put a plain-language introduction and link to the choosing guide at the Finder anchor for visitors without JavaScript.
- In [the catalogue script](../src/scripts/template-catalogue.ts), retain the existing category, kind, maturity, grouping, sorting, reset, and legacy URL behavior. Add objective, family, industry, difficulty, and guided filters. Offer collections, recommended order, alphabetical order, and recently added. Place unknown publication dates last. Keep **Popular** conditional on valid aggregate data.
- Keep a single result grid, a result count, and removable filters. Collapse less common filters on mobile. Preserve keyboard focus during regrouping and late count updates. Keep catalogue searches distinct from Finder answers. Continue reading legacy `?q=` links. Do not append new free text to URLs by default. Make any public search-link copy explicit and explain what it includes.
- Make thumbnails standard in [TemplateCard.astro](../src/components/static/TemplateCard.astro), including home cards. Reuse the card specification in the picker. Reserve image dimensions, contain the full diagram, and load offscreen images lazily. Give each card a useful description. Support an enlarged preview by focusable button, tap, or pointer. Restore focus on close.
- In the editor only, add **Favorites** and **Recently used**. Save bounded, deduplicated lists of known slugs, at most 100 favorites and 12 recent entries, under a versioned origin-local preference. Record recency on successful creation, never preview. Offer clear controls and include both lists in local data clearing. Fall back to memory when storage fails. Do not synchronize across hosts.

**Pass when** every catalogue entry remains linked and illustrated in HTML without JavaScript. Compare each slug to its thumbnail after sorting, filtering, restoring history, and changing theme. Verify a storage failure cannot hide the catalogue or block creation.

## 3. Build Diagram Finder

### V3-06. Select a useful next question

Add a pure rules module under `src/lib/templates/` and reviewed prompts in `src/data/`. Use the V3-02 IDs. Keep answers as enumerated IDs in memory. Use these initial rules and adjust only against reviewed examples:

1. Ask which idea the reader needs to see. Map each [visual choice](V3_PLAN.md#diagram-finder) to objective IDs. **I'm not sure** shows contrasting examples. **Skip** adds no preference.
2. Score each candidate once per answered dimension. Award four points for a matching objective, six for a scenario, and eight for a focus. If a fourth question distinguishes equally suitable examples, award two points for matching the requested difficulty. Prefer matches within the selected scenario. Label wider suggestions as alternatives. Break ties by recommended rank and slug. Do not use reported usage, advertiser eligibility, or saved history. Keep manual catalogue filters separate and restore them on exit.
3. For each applicable unanswered prompt, simulate every option against the same candidates. Discard prompts that cannot change the leading result or the set of alternatives. Prefer the prompt that distinguishes the most leaders. Break ties by editorial order. Do not ask a scenario-specific prompt outside its context.
4. Stop at four prompts, on **Show matches**, or when no prompt can distinguish the remaining choices. Rank positive matches only. If all answers are uncertain, offer diverse starter examples. If several entries tie for first or only a broad goal matches, use **Good starting points** instead of **Best match**.
5. Return at most three distinct results. Prefer alternatives that explain another aspect of the same task. Build each explanation from the matched tags and authored tradeoff. When going back, discard later answers and recompute. Do not label scores as probabilities.

**Pass when** automated traversal of reachable answer paths finds no cycles, repeated questions, dead ends, or paths longer than four prompts. Test meaningful alternative order and ties. Use the four sign-in examples in the brief as the acceptance cases for the full collection. Until then, recommend only published examples.

### V3-07. Present the same choices in the catalogue and picker

Use an on-demand module for the public Finder. Use a view inside the existing editor dialog, not a second nested modal. Share the transitions and reason text. Keep a single Preact editor island.

1. Show one question with illustrated options and visible text. Announce the question and step number without promising a fixed length. Support **Back**, **Skip**, **Show matches**, **Browse all**, and **Start over**. Closing the dialog restores focus and the prior search.
2. Show the actual previews, reader questions, difficulty, maturity, and reasons. Compare two candidates side by side on desktop. Stack them in the same reading order on mobile. Do not require dragging, hovering, or opening documents to compare.
3. Offer **Open in editor** on every result. Offer **Customize visually** only for registered forms. On public pages use the configured `editorHref`. Within the editor call the same selection logic without navigation.
4. On module failure, leave the static catalogue and direct links usable. Offer a retry. Never capture wizard responses in history, a query string, telemetry, or an error report.

**Pass when** keyboard and touch users can find, compare, change an answer, and open an example. Restart, dismissal, and backtracking must create no documents or template reports.

## 4. Customize a diagram in the editor

### V3-08. Generate source from bounded fields

Create an editor-only registry of versioned customizers. Resolve a known ID to a fixed dynamic import. Use ordinary TypeScript functions and native form controls. Do not build a general template expression language.

| Proposed operation | Required behavior                                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `defaults()`       | Return fresh typed values that produce the reviewed source exactly.                                                                  |
| `fields(values)`   | Return visible groups, labels, help, and limits for text, enum, date, integer, toggle, or bounded rows.                              |
| `validate(input)`  | Reject unknown keys, invalid combinations, malformed dates, and out-of-range values. Return field errors without changing the input. |
| `generate(values)` | Return a title, source, and optional explanation from the same validated data. Produce stable IDs independent of labels.             |

1. Keep user text out of directives, identifiers, styles, frontmatter, and URLs. Encode labels per syntax family. Reject input that cannot be represented safely and explain how to fix it. Never interpolate raw strings into source instructions or HTML. Test Unicode, quotes, control characters, line breaks, repeated names, and attempted syntax injection.
2. Validate the composed document with existing title and source limits. Keep templates within the renderer edge limit. Send every candidate through the same sandbox parse, render, and sanitization path. A valid field is not proof of a valid diagram.
3. Preserve one canonical default example. Compare generated defaults to the maintained source byte for byte. Keep regression fixtures for changed branches, limits, and rejected values. Do not import generator code into public route bundles.
4. Begin with `release-gantt-recipe`. Keep a one-day freeze and parallel checks. Use date-only arithmetic. Default to calendar days. Add a weekdays option only with tests for excluded weekends, milestone boundaries, month changes, leap years, and different local time zones. Do not imply coverage of holidays.
5. Reproduce the [three release outcomes](V3_PLAN.md#guided-customization). Check a tie and a weekend. Verify that the explanation agrees with the rendered milestone and both predecessor IDs. If a calendar mode cannot establish the date, withhold the claim and block that option until corrected.

**Pass when** the source, rendered diagram, and expected task result agree. Require separate evidence for semantics. A parser success cannot establish the right dependency or date.

### V3-09. Preserve launch and document behavior

Extend [launch.ts](../src/features/editor/launch.ts) with a proposed `?customize=<slug>` action. Use `editorHref` for public links. Do not serialize field values or Finder answers. Keep ordinary `?template=`, `?guide=`, `?tool=`, legacy starter aliases, and snapshot precedence intact.

| Input or action                                                   | Required outcome                                                                                                     |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Known guided slug                                                 | Load the reviewed defaults into a temporary session, not a saved example.                                            |
| Known source-only slug                                            | Offer to open that exact example. Do not silently create a document.                                                 |
| Duplicate or mixed launch keys, malformed slug, or unknown target | Show a recoverable message and retain the workspace. Never construct a module path from the input.                   |
| Snapshot present or received during loading                       | Give the snapshot precedence. Invalidate old async work. Confirm before abandoning changed form values.              |
| Cancel or close                                                   | Confirm disposal of changed fields. Restore the prior document, focus, and selection.                                |
| Successful **Open in full editor**                                | Save one new document, consume the action, and show the exact generated source. Reload must not create another copy. |
| Failed save or conflicting revision                               | Keep the original draft and the form. Offer retry and local source download. Never report success.                   |

Keep the form separate from the active draft and its recovery journal. Show that uncommitted inputs are temporary. Consume the guided action on cancellation as well as successful creation. Keep the link retriable on load failure. In volatile mode, label temporary work, offer download, and never claim durable storage.

Use [EditorApp.tsx](../src/features/editor/EditorApp.tsx) to flush the prior autosave before switching. Reuse `createDocument` after explicit confirmation. Disable duplicate submissions until the write settles. Do not call `mutateDraft` on the prior document. Preserve the standard `DiagramDocumentV1` and `ShareEnvelopeV1`. Store no guided binding or private field history in either.

**Pass when** existing drafts, undo history, and recovery records survive failed and cancelled launches. A successful edit creates a new document. Reopening a template starts a fresh form. No feature infers a form from hand-edited, imported, or shared source.

### V3-10. Keep previews and actions in sync

- Reuse [PreviewPane.tsx](../src/features/editor/PreviewPane.tsx) and one sandboxed renderer at a time. Distinguish the temporary session and revision from the active document. Invalidate both on session change. Discard stale responses, including late errors.
- Give each input a label, example, and linked error. Keep form values through tab changes. Support **Reset to example**, **Cancel**, and **Open in full editor**. Show a read-only generated source view on request. Keep normal editing one action away.
- Invalidate the current outcome and export eligibility on input. Show the digest image only while the source equals the reviewed default. Coalesce edits and respect composition. Label any retained preview as the last valid result. Make a timeout recoverable without clearing values.
- Enable guided creation only for the latest valid result. When rendering is unavailable, offer retry, a source download for valid generated input, and a separate direct editor route. Never export an earlier SVG as the current result. Use existing share, copy, and export actions after handoff.

**Pass when** a rapid edit, reset, close, reopen, render failure, and retry cannot mix revisions. Confirm fit, pan, zoom, source editing, undo, reload, snapshot import, and SVG and PNG export after handoff. Run the first task trial in V3-14 before multiplying the forms.

## 5. Produce the first 20 guided templates

### V3-11. Commission four batches of five

Use the [guided task register](V3_TASK_REGISTER.md) to track distinctions, counterexamples, guide coverage, and review decisions.

Retain the six existing recipe slugs. The other fourteen IDs below are proposals. Confirm that each answers a distinct question before reserving the slug. With no retirements, this adds fourteen entries to the original 40 for a total of 54, including 20 guided recipes. Do not count upgrades twice.

| Batch | Template slug            | What the visitor changes              | What a reviewer must verify                                     |
| ----- | ------------------------ | ------------------------------------- | --------------------------------------------------------------- |
| A     | `release-gantt-recipe`   | Freeze date, durations, calendar      | Launch waits for the later check.                               |
| A     | `release-gate-recipe`    | Gate, failure policy, rollback        | A blocked build cannot reach release without a new check.       |
| A     | `incident-triage-recipe` | Severity, owners, escalation rule     | Each severity reaches a named action and owner.                 |
| A     | `api-retry-recipe`       | Attempt limit, delay, fallback        | Two retries mean at most three attempts. Success stops retries. |
| A     | `order-schema-recipe`    | Draft orders, repeated products       | Cardinality and keys reflect both choices.                      |
| B     | `oauth-code-recipe`      | Client and provider labels, denial    | An authorization denial cannot reach token exchange.            |
| B     | `sign-in-sequence`       | Participants, second factor, failure  | A failed check never grants access.                             |
| B     | `sign-in-decisions`      | Retry limit, recovery option          | Rejection, retry, and recovery have distinct outcomes.          |
| B     | `sign-in-architecture`   | Browser, gateway, identity service    | Boundaries and connections represent components, not time.      |
| B     | `session-lifecycle`      | Expiration, renewal, sign-out         | Renewal and expiration lead to the intended states.             |
| C     | `purchase-approval`      | Spending threshold, approvers         | Below, equal, and above the threshold use the stated rules.     |
| C     | `employee-onboarding`    | Roles, parallel tasks, start date     | Required prerequisites finish before access starts.             |
| C     | `support-routing`        | Queues, priority, fallback            | Unmatched tickets reach a staffed queue.                        |
| C     | `refund-decision`        | Return window, exceptions             | The final eligible day follows the stated policy.               |
| C     | `customer-journey`       | Stages, actors, ratings               | Stage order and scores agree with the entered values.           |
| D     | `deployment-pipeline`    | Environments, gates, tests            | Failed checks cannot promote a build.                           |
| D     | `rollback-decision`      | Trigger, recovery owner, verification | Recovery includes verification and a failure path.              |
| D     | `data-import`            | Sources, validation, rejected rows    | Rejected records do not enter the accepted stream.              |
| D     | `team-structure`         | Teams, roles, reporting lines         | The hierarchy contains no cycles or unintended duplicate roles. |
| D     | `project-milestones`     | Dates, milestones, owners             | Events stay in date order. Dates do not imply dependencies.     |

**Pass each batch when** the reviewer can state what the diagram answers, name a counterexample, and show the expected output for both. Distinguish protocol details from the user sign-in flow and a milestone timeline from the dependency schedule. Merge overlapping tasks and replace them with distinct ones before counting to 20.

### V3-12. Pair each task with a worked example

1. Update [the template detail page](../src/pages/templates/%5Bslug%5D.astro). Lead with the reader's question, the worked result, and both available actions. Replace generic editing advice with a concrete exercise and expected visual change. Offer selectable source, specific pitfalls, a variation, and an accessible explanation. Include guidance on `accTitle` and `accDescr` where supported.
2. Derive related choices from authored contrasts and shared tasks, not the first three examples with the same visual shape. Set JSON-LD proficiency from the visible difficulty. Keep canonical pages, breadcrumbs, social metadata, source, sitemap, robots, and `llms.txt` aligned. Exclude wizard state, filters, library data, and drafts from discovery indexes.
3. Use [guides.ts](../src/data/guides.ts) for companion lessons. Start with "Which task controls a release date?", "Show sign-in as messages or decisions", "Test an approval threshold", and "When to use milestones instead of dependencies". Extend an existing guide if it already answers the question. Give each lesson a reproducible exercise and a direct example action.
4. Build the current reference renderer before changing source. After editing the definitions, run `pnpm examples:generate` against that preview, then `pnpm build`, `pnpm examples:check`, and `pnpm test:metadata`. For a renderer upgrade, prepare a matching renderer first. Never bypass the stale-image check to generate a release.
5. Inspect every changed tile, detail example, and live default beside its source. Check light and dark themes, narrow and wide layouts, reading order, label overlap, arrows, and clipped text. Check a long-label variation. Record who reviewed content accuracy and appearance.

**Pass when** every guided recipe has an original worked exercise, a relevant guide, and matching assets. Verify direct and guided links without a referrer dependency. Confirm new routes do not enter approved ad inventory.

## 6. Grow the library without duplicating tasks

### V3-13. Expand in reviewed batches

1. Keep a register of reader question, slug, collection, reason for inclusion, existing alternatives, guide, maintainer, review date, and outcome. Separate planned and published counts. Track source-only starters and guided recipes separately.
2. After the first 20 guided recipes pass, fill gaps in software architecture, cloud operations, data systems, business processes, product design, education, and planning. A diagram about an AI system is ordinary authored content. It does not authorize an AI integration.
3. Add at most ten distinct tasks per review. Prefer upgrading an existing task when the only difference is names, colors, or another industry label. Give new task recipes guided controls. Maintain direct editing for all starters. Reuse V3-11 and V3-12 for every batch.
4. At 100 total templates, review missing tasks using observed trials, support feedback, and any available aggregate search data. Prioritize a gap only when a maintainer can explain the difference and test the outcome. Expand toward 150 to 200 under the same rules. Stop if quality or performance slips.
5. Before each expansion, test catalogue size with synthetic unpublished fixtures at 100 and 200 entries. Measure build size, HTML, request count, initial images, picker cost, search latency, and the largest aggregate response. Do not ship synthetic entries.

**Pass when** all entries remain discoverable by task or directive. Require a passing V3-14 to V3-16 record at each release size. A numeric target alone cannot justify a page.

## 7. Qualify each release

### V3-14. Test the tasks and the interface

Use the following checks for the pilot and each batch. Record the tested scope. A successful pilot does not qualify untested forms.

| Check                   | Acceptance rule                                                                                                                                                                                                                                                               |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Discovery               | Maintain at least two natural-language cases per guided task and one directive case per family. Require the expected task in the first three for every reviewed supported case. Require the exact leader for unambiguous cases. Include unsupported, tied, and skipped paths. |
| Rendering and semantics | Render every default and representative branch with the pinned full renderer. Test all small enum combinations, numeric boundaries, and invalid input. Require no wrong outcomes, stale exports, or unhandled errors.                                                         |
| Browser workflows       | Exercise the full pilot on Chromium, Firefox, and WebKit. Cover direct links, Finder, comparison, customization, saving, reload, recovery, untrusted input, copy, share, and downloads. Check SVG validity and PNG dimensions and backgrounds.                                |
| Accessibility           | Require no serious or critical axe findings. Complete [manual checks](ACCESSIBILITY.md) for keyboard, screen readers, forced colors, reduced motion, touch, and 400% zoom. Test 320 and 390 CSS pixels, desktop resizing, and actual iOS Safari. Keep 44 px touch targets.    |
| User trials             | For each pilot task, at least four of five first-time participants must choose a correct example, make the requested change, and export a correct file unaided within 120 seconds. Count errors and abandonment as failures. Do not extrapolate to all users.                 |

Give the first participant this task without naming the diagram type:

> Your team freezes changes on March 1, 2027, for one day. Testing takes four days and release notes take six. Both start after the freeze and run in parallel. Count weekends. Show the earliest launch date and download an editable diagram.

Start the clock on the catalogue with the task visible. Stop on download. To count a success, reopen the exported source independently. Verify the two dependencies and March 8 milestone. A typed date without the dependencies fails.

Use synthetic labels. Repeat with login rejection and a threshold purchase. Compare equivalent tasks with and without Finder. Counterbalance task order and record device, elapsed time, chosen template, errors, and help needed. Keep notes outside runtime telemetry. Do not claim superiority to another provider without a separate matched study.

Extend `tests/unit/templates/catalogue.test.ts`, `tests/unit/editor/mermaid-catalog.test.ts`, `tests/e2e/template-catalogue.spec.ts`, and `tests/e2e/example-launch.spec.ts`. Replace fixed 40 and six assertions with reviewed inventory fixtures and independent family checks. Do not compute all expectations from the code under test. Add focused suites for Finder traversal, generators, and guided session failures.

### V3-15. Protect independence, privacy, and performance

**Independence.** Prohibit model services, browser models, embeddings, AI credentials, AI SDKs, prompt endpoints, hosted search, and new application services. Review dependencies, emitted chunks, and requests. Run `pnpm test:independence` without provider variables. Deny unexpected network requests in browser tests. Repeat the full flow with telemetry and ads off and with the optional collector unreachable.

**Privacy.** Use synthetic markers for answers, labels, document names, and source. Check URLs, referrers, cookies, local preferences, telemetry payloads, and logs. Only the isolated renderer may receive generated source during preview. A committed document uses the existing editor storage and recovery path. Do not send user input across origins. No ad or consent-provider requests may occur in the catalogue, either wizard, or the editor. Do not change [approved detail paths](../src/lib/advertising/contracts.ts).

**Optional counts.** When slugs change, update `MERMAID_CATALOG_VERSION`, `TEMPLATE_USAGE_CATALOG_VERSION`, [the client allowlist](../src/lib/telemetry/catalog.ts), and [the collector catalogue](../services/telemetry/catalog.json) together. Test the Node collector and Hostinger packaging. Reject mixed versions without blocking use. Verify a maximum snapshot fits 16,384 bytes and that missing or suppressed counts remain unknown. Do not increase the response limit to pass a content batch.

Use the existing opt-in `template_applied` event once per successful user-initiated template creation. Respect Global Privacy Control. Never count Finder views, attempts, cancellations, field changes, failed writes, reloads, or delivery retries as fresh uses. Keep the existing schema. Do not add funnel tracking or derive completion rates from counts.

**Speed.** Retain [existing budgets](../scripts/check-bundle-budgets.mjs) and [measurement profiles](PERFORMANCE_MEASUREMENT.md). Use these checks:

| Area                | Gate                                                                                                                                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalogue entry     | Keep the eager catalogue graph within 30,000 raw and 10,000 gzip bytes. Count shared imports once. Defer Finder and form code.                                                                        |
| Plain editor        | Keep startup JavaScript within 145,000 decoded bytes. Do not preload the picker, form registry, or renderer on a plain launch.                                                                        |
| All assets          | Keep the full JavaScript, style, renderer, and diagnostics limits. Measure deferred chunks too. Avoid duplicating source and prose.                                                                   |
| Search and Finder   | Proposed V3 target: p95 at most 100 ms for a warm query or answer through the next painted result. Replay 50 fixed actions at 200 entries with 4× CPU slowdown. Report cold chunk loading separately. |
| Page quality        | Target 100 Lighthouse. Require at least 98 static performance, 95 editor performance, and 100 accessibility, best practices, and SEO. Include a flagship template and guide.                          |
| Live responsiveness | Keep p75 LCP at most 2.5 s, INP at most 200 ms, and CLS at most 0.1 by device where field data exists. Record unavailable results as unknown.                                                         |

Compare the reference and candidate on the same machine. Report time to source, first interactive preview, and field change to current preview. Do not time the example image as a live render. Investigate any regression before expansion. If the full catalogue exceeds a budget, reduce duplicate data and split deferred payloads. Recheck the full cost after splitting. Do not silently relax a limit.

**Pass when** the build and browser evidence show no new service dependency, unapproved content transfer, or budget violation. Keep user trials, lab scores, and field measurements separate.

### V3-16. Verify the packages and record the decision

1. In a clean checkout, run the default noindex profile with both optional services off. Install the pinned browser binaries for the browser checks. Run the existing commands in order:

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm check
pnpm examples:check
pnpm test:metadata
pnpm test:independence
pnpm test:artifact
pnpm exec playwright test
pnpm test:compliance
pnpm lighthouse
```

2. Run the remaining repository CI gates. Repeat the [Hostinger rehearsals](HOSTINGER.md) in separate clean builds. Test the static profile and the approved aggregate and ownership profile with ad serving off. Run `php tests/hostinger-usage.php` for the aggregate profile. Keep the dashboard package separate.
3. Check [the package splitter](../scripts/package-hostinger.mjs) and [Hostinger tests](../scripts/test-hostinger.mjs) for dynamic chunks. Confirm each host has only the necessary assets. Verify the public host cannot serve the renderer. Verify the editor host cannot serve public pages. Test redirects, example digests, direct and guided launches, CSP, canonical URLs, noindex previews, and cached older clients.
4. For each candidate record revision, profile, both package hashes, test commands, failures, reviewed tasks, screenshots, human trial results, unresolved risks, owner, and previous package pair. Maintain this as evidence, not a second implementation plan. Require explicit release approval before any deployment.
5. Rehearse rollback using the last known compatible pair of public and editor packages, their rules, and the matching optional collector catalogue. Keep the editor origin, user library, and private aggregate data intact. Preserve earlier fingerprinted assets for cached clients. Stop rollout for data loss, incorrect diagrams, unexpected network traffic, or an unrecoverable launch failure.

**Done when** the release owner can identify the tested package pair and restore the previous version without data migration. Local checks do not prove live deployment, user acceptance, or provider approval. Record any missing evidence as pending.
