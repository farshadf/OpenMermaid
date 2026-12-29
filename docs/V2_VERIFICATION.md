# V2 verification ledger

Local release candidate, not a production authorization. Default profile: unindexed, no telemetry or advertising. Rebuild and repeat gates after integration. The last V1 application reference is `2666d43`; the [implementation plan](V2_IMPLEMENTATION_PLAN.md) defines the gates. Preserve local documents and use matching edge settings on rollback.

## Integration evidence

**Local decision: ready for protected staging, not production.** Integration revision
`175b388` contains the tested application and the amended infrastructure and rehearsal
checks. Production ads and aggregate telemetry remain disabled. See the
[release checklist](RELEASE_CHECKLIST.md), [Hostinger deployment procedure](HOSTINGER.md)
and [agency activation runbook](PRODUCTION_ADS_ROLLOUT.md).

Lighthouse CI passed on the reproduced proof checkout: 39 runs across 13 routes
(three each). Every run scored 100 for performance, accessibility, best practices
and SEO. Local reports: `reports/v2-rc1/lighthouse-{static,editor}/manifest.json`.
This was an ad-off local lab test. Both configs exclude robots.txt and crawlability
on the deliberately unindexed build. The indexed metadata checks are separate.
These scores do not establish accessibility for arbitrary diagrams, search ranking
or field performance. No field traffic was available. Real-device, manual accessibility,
legacy-origin continuity and provider checks remain launch gates.

### Integrated checks (2026-12-28 Pacific)

This is an engineering checkpoint, not a release sign-off. The table below records earlier
evidence; rows awaiting an integrated repeat are **not** cleared by a merge. No production
deployment, credentials, DNS changes, external accounts, provider scripts or spending.
Sites capability discovery returned only Cloudflare hosting, not Hostinger. Do not substitute
a different provider. Hostinger testing needs an authorized access method and two protected
empty roots; see [Hostinger](HOSTINGER.md). Keep the [operator UI](OPERATIONS.md) local.

The dashboard at `da8c8ef` separates test and indexed packages; four tests passed.
`218f1b7` adds loopback qualification to CI, `635bbf9` tightens staging caching and expands
the browser workflow, `9f8fcb9` retains simulation evidence, and `1524c4f` includes the
revised collector image. Shell and JS syntax and CI configuration checks passed (39 pinned
action references, seven frozen installs). See the individual profile results below.

At `5546298`, `pnpm check` and coverage both passed 224 tests. Statements 84.95%,
branches 78.72%, functions 83.28%, lines 87%. Dependency license checks, SBOM generation,
production dependency audit (no known findings), metadata, budget, 48 examples,
independence, artifact contract and same-checkout reproducibility passed. The proof
checkout produced `16127941be3f035c8ddecff2b9f050f01c0dab036efbf237929f389492d98f01`.
Compared with the measured default, 211 files were identical. The only change in
`editor/index.html` was the Astro island uid (`YXhsO` vs `1GMc2K`); no runtime chunk
changed. Do not treat these as the same digest. The original default remains the
artifact used for the editor comparison and static container.

The patched static image passed Compose hardening, Chromium and Caddy. The archived
Docker index `54fb70e0df468c7752a8789829c515b7dc299d78f5d16ee63215805c8fb5bef0`
points to Linux amd64 manifest `41f8ae826338bab2d897c06a8b7428ec0826975e7e5b67f1d371ea366f5e046f`,
config `9cd5f9b863f616b988089ae95db070bfe2a948d9c622e969cf830c6a675fbda0`.
Grype 0.124.0 with the 2026-12-28 database found zero matches for that config.
Local evidence: `reports/v2-rc1/static/{grype,inventory.cdx}.json`. This is not
a collector scan. Both [Hostinger profiles](evidence/V2_HOSTINGER.md) passed
Apache and Chromium checks on loopback; no external host was used.

The [patched collector and origin profiles](evidence/V2_PROFILES.md) passed both
split-host modes and the single-host telemetry checks. The retained Linux amd64 collector
`0443afaa4bc45bf920ebcbca5a6d5bdd923ea047e2c9494f09d4cbdacbb173e4` passed the
Grype high-severity gate with zero matches. This supersedes the two rejected candidates,
not the owner decision to leave reporting off. Local reports: `reports/v2-rc1/collector/`.

Default ad-off artifact, two workers, no retries: Chromium and Firefox combined
221 passed, 95 skipped, zero failures. Desktop and mobile WebKit combined 163 passed,
153 skipped, zero failures. Total 384 passed; skips are excluded. The WebKit runs
are browser emulations, not physical iPhone testing.

The [agency rehearsal](V2_AD_REHEARSAL.md) passed 68 applicable synthetic agency
checks and six controls, plus 11 negative mutations. The first standalone rollback hit
an editor 503. The replay on identical images passed after requiring both health checks
before the switch assertions. The combined aggregate run passed end to end.

Repeat in this order, using isolated clean checkouts for jobs that replace dist:

1. Verify Node 24.18.0, pnpm 10.34.5 and frozen install without scripts. Run
   `pnpm check`, `pnpm test:coverage --maxWorkers=1`, `pnpm test:dashboard`,
   `pnpm test:ci-config`, `pnpm test:compliance`, `pnpm audit --prod` and all
   [release checks](V2_IMPLEMENTATION_PLAN.md#run-the-checks-for-each-change).
2. Compare the default manifest with the digest below, repeat artifact, metadata, independence,
   example and reproducibility checks. Run all four Playwright projects with two workers.
   Run `pnpm lighthouse:static` and `pnpm lighthouse:editor` separately on an idle host.
   Record actual medians and exceptions; do not infer field p75 from these runs.
3. Run `OPEN_MERMAID_RETAIN_VERIFIED_IMAGE=true pnpm test:deployment:browser` and
   repeat with `pnpm test:telemetry-deployment`. Inventory and scan the exact resulting
   images with Syft and Grype at high severity. Keep both old failures in the ledger.
   Repeat split deployment off and aggregate per [profiles](evidence/V2_PROFILES.md).
4. Run `pnpm test:ad-profiles` then `sh scripts/verify-combined-deployment.sh`
   on a disposable checkout. Verify distinct manifests, browser reports and rollback receipts
   in `reports/advertising/`. Never publish these fixtures.
5. Run both [Hostinger profiles](HOSTINGER.md) with Apache and Chromium on loopback,
   including edit, reload, exports and a fresh share. Keep test and production inventories
   separate. Record final hashes, rebuild the default artifact, and reconcile every row below
   before proposing promotion. Preserve owner-only launch, real-device and field gates.

The [editor timing report](evidence/V2_EDITOR.md) separates the preserved V1 measurements from candidate results. The reference guide failures and invalid same-page share measurements are not successful launches.

## Release candidate 2.0.0-rc.1

Application checkpoint `f2642da` includes the patched dependencies, regenerated diagrams, storage recovery and catalogue changes. The operator dashboard, packaging and later test harnesses are separate from the browser artifact. Node 24.18.0, pnpm 10.34.5, frozen script-free install. Lock SHA-256: `58d52d8daaaf1a443339894c7f53fea03f0bcb2246eb57f7f46dcad4d61d9058`.

| Local profile                             | SHA-256                                                            | Evidence                                                                                                        |
| ----------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| Unindexed default manifest                | `a50fd565e03836136236595791eb1c7d7121ac5a4d5055edca6e9c48f3f06322` | Two identical builds, 212 files, 6,906,859 bytes                                                                |
| Indexed .org manifest                     | `4f2555a47f7f807a55de558aeb578a8b97d73c35a9673fc92755a39efd9af9d0` | Metadata and independence, 212 files, 6,910,760 bytes                                                           |
| [Hostinger roots](HOSTINGER.md) inventory | `9d6d7ddf2cadf907fa35fc6c9611e9a1b0ef0b65a653f04ce99de9f153588a4a` | 142 public and 88 editor files. Repeat packaging, negative tests and loopback Apache checks passed              |
| Initial static container, rejected        | `8efdd89c18877cf3c0fc91ad193b7acf8286598eec077d95a95e1dfc8e39af4c` | Caddy and Chromium passed. Grype 0.124.0 with 2026-12-28 database failed the high-severity gate. Do not promote |

Both application profiles are ad-off and telemetry-off. The default artifact passed discovery (63 HTML documents, 61 canonical pages), 48 example checks, bundle budgets and independence. The default JavaScript total across application chunks is 224,930 gzip bytes, not the startup transfer. CSS is 11,539 bytes; Vitals bootstrap 2,287 and deferred runtime 5,930. The isolated full renderer is 961,521 bytes at gzip level 9. The benchmark uses default gzip settings.

The [private local dashboard](OPERATIONS.md) is not part of either static root. Four boundary tests and a Chromium verification job passed. At 320 CSS pixels the page had no horizontal overflow. Remote monitoring, registry checks and uploads do not run on page load. No live hosting, account or traffic evidence is implied.

| ID  | Local evidence                                                                                              | Remaining gate                                             |
| --- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| 01  | V1 360 observations plus 30 corrected share trials, V2 360 successful trials, delay and hidden-SVG controls | Recheck outliers on quiet hardware                         |
| 02  | Local diagnostics and opt-out sync, two mocked CrUX checks for split routing and missing data               | Field data unavailable                                     |
| 03  | Caddy split origins, legacy continuity, opt-in and ad-off profiles passed at `1b12091`                      | Owner inventory of prior origins and real TLS              |
| 04  | Editor-only preference, one POST across reload, collector persistence, threshold checks and amd64 scan      | Owner and real-host review before enabling                 |
| 05  | Immediate explicit work, typing backoff, IME fix, cross-engine launch tests                                 | Monitor warm edit outliers                                 |
| 06  | Content hashes, stale asset retry, deterministic builds and artifact integrity checks                       | Confirm actual host caching                                |
| 07  | Full renderer control and [family prototype](RENDERER_EXPERIMENT.md), cross-engine cache and fallback smoke | ADR-019 retains full runtime; transfer target missed       |
| 08  | [Library measurements](evidence/V2_LIBRARY.md), 30 cases and recovery checks                                | Real-device storage limits                                 |
| 09  | 48 exact Chromium launches with digest, both widths, quota failures and share precedence                    | Exhaustive content check is Chromium-only                  |
| 10  | Early frame, matching preview, latest-edit handoff, standalone launch matrix                                | Real device timings                                        |
| 11  | [Catalogue and accessibility](evidence/V2_CATALOGUE.md), 52 Chromium checks including one rerun             | Human screen-reader and actual zoom review                 |
| 12  | Passive verification-only fixture and invalid input gates                                                   | Actual owner, domain and account checks                    |
| 13  | 44 explicitly approved synthetic placements and mutation suite                                              | Real vendor review                                         |
| 14  | [Simulated consent and failure matrix](V2_AD_REHEARSAL.md)                                                  | Real CMP, mobile and reporting checks                      |
| 15  | Digest-bound off → simulation → off, also tested with aggregate                                             | Repeat on any new release image                            |
| 16  | Three recipes and troubleshooting guide, 40 individually matched thumbnails                                 | Editorial review and launch                                |
| 17  | Four local tools, keyboard and cleanup flows                                                                | Formatting intentionally deferred pending round-trip proof |
| 18  | Indexed and unindexed discovery, canonical and machine indexes                                              | Publication and search evidence                            |
| 19  | [Release statechart](V2_PLAN.md#release-statechart), local rehearsals                                       | No live activation authorized                              |
| 20  | Retain one proposed stripe; no evidence for expansion                                                       | Matched real traffic and revenue periods                   |

No previous production artifact has been identified. For first publication, rollback means restoring the previous hosting state, not deploying a synthetic fixture. For upgrades retain both previous roots, routing, inventory and previous editor origin. Never roll back browser data. The optional services remain independent of editor access.

## Editorial record

These routes are local candidates, with no publication date or search outcomes. Existing diagram-family starters teach syntax. The new pages answer narrower tasks:

- [Release planning](../src/data/templates.ts) at `/templates/release-gantt-recipe/`: coordinate dependent work and a launch milestone.
- `/templates/oauth-code-recipe/`: trace the authorization code exchange between actors.
- `/templates/order-schema-recipe/`: explain order lines and relationships.
- [Pasted text troubleshooting](../src/data/guides.ts) at `/guides/troubleshoot-mermaid/`: diagnose wrappers and syntax failures. Link readers to the local cleaner or validator.
- `/tools/{validate,clean,svg,png}/`: reuse the editor instead of duplicating parsing or conversion on public pages.

Keep the new pages outside the approved ad inventory. Prioritize improving the troubleshooting guide with observed failure cases before publishing similar pages. After domain verification, record publication dates and compare aggregate impressions, queries, clicks and landing pages by period. Consolidate overlapping intents; expand only where a distinct task remains unmet. Search clicks alone cannot measure editor use.

## Owner decisions and launch record

Use the [production runbook](PRODUCTION_ADS_ROLLOUT.md). Record the window, both origins, artifact and image digests, matching edge revision, approved inventory, seller record, provider and CMP evidence, vendor list, monitoring and rollback owners, test evidence and explicit go/revert decision. Leave every unverified item pending. The simulation does not implement or authorize live provider integration.

For V2-20, use one row per matched period, page group, device and available consent state. Record traffic mix, changes to vendor/layout/content, requests, fill, measurable and viewable impressions, CTR, invalid-traffic adjustments, page RPM, finalized earnings, hosting costs, task outcomes, search traffic and separately measured field vitals. Flag overlapping windows and small samples. Use 1,000 × finalized earnings / eligible visits only with an approved positive aggregate visit count for the same population; otherwise report provider page RPM and mark visit revenue unavailable. Never join event IDs, browser identifiers or diagram data. No real observations yet. Keep ads off; further inventory requires a new decision with comparable evidence.
