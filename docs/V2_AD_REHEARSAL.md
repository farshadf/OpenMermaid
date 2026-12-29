# V2 advertising rehearsal evidence

## Integrated V2-12 to V2-15 rehearsal

Local builds at `513cc48` (application tree from `5546298`), rollback harness `4687c08`.
Node 24.18.0, pnpm 10.34.5, Playwright 1.61.1 on Linux, Caddy 2.10.2 and NGINX 1.30.9.
Only synthetic IDs and intercepted test scripts on reserved test origins. No live provider.
These are not deployable configurations for the public site.

| Profile            | Artifact manifest SHA-256                                          | Local image ID                                                            |
| ------------------ | ------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Placeholder        | `885960a782b0d9036c0b6392e42f6564226f35e74a355438781eb10f8af9cda9` | Not packaged                                                              |
| Ownership-only     | `c78b59c210e58a0fb4a2f7de534803ea848e1672b48543ce21c985db8095a43a` | `sha256:ee94abd13bfd527c4f14669ee86a8a03a335331cd8ce779a16aed427334f9db0` |
| Agency             | `12f87fc082d3152d513bfd65c01b87fded90dfda64c85e96c5794d9a01d47eed` | `sha256:777d5b95ccc23ecb35b99cfdac225424db10321aa0138920b1c4cbc3071dbae3` |
| Aggregate, ads off | `6a2028274075e18a8c2c551784a4bc799d7e33f4c0ab6ce0e6336ac53e83d9ea` | `sha256:96a29ed17fe87468bfd30cf18a55d7164fa901af28ee7932c2ef7c10da943fb7` |
| Aggregate, agency  | `ca220181841ca8ad1ec8223e4539afca99f69e6e8b67a18c9ba74c478ab9f463` | `sha256:bb54f5828a0f7feec1a1a8403d1441d6cb71b1ce66fff657739d0e4d6b39ea04` |

`pnpm test:ad-profiles` checked 63 HTML files, 44 eligible routes, bundle budgets and
11 rejected mutations. The initial run at `99d78a2` had eight Firefox failures:
viewport geometry reported 89.99999618530273 instead of 90 after scrolling. The rerun
uses the same layout dimensions as the loader while retaining visibility and overflow
assertions. All three standalone manifest hashes were unchanged. The placeholder and
ownership-only profiles passed three applicable Chromium checks each. The agency
profile passed 20 Chromium and 16 each on Firefox, desktop and mobile WebKit. Sixteen
profile-specific skips, zero flaky or unexpected outcomes. Local reports:
`reports/advertising/off.8mfA3yi6` (initial) and `off.hQ1EXgeX` (corrected).

The matched Chromium detail-page samples measured 83,728 decoded bytes off and 84,360
with simulated fill, no observed shifts, one versus zero long tasks and 292 versus
128 ms LCP. A separate 1440 × 600 fixture increased the observer margin only in the
immediate control. Both allowed consent before scrolling. Immediate fetched the mock
unit below the fold (84,360 bytes); deferred waited (84,165 bytes). Both requested
exactly once after acceptance and filled by the end of the scroll test. These single
samples demonstrate scheduling, not live provider performance or revenue.

The first standalone switch returned 503 on the editor despite public readiness.
The harness now waits for HTTP 200 from **both** Caddy handlers after replacement,
without retrying application assertions. Replaying `sh scripts/rehearse-advertising.sh`
with the exact standalone off and agency IDs and digests above passed all three steps:
off → agency → off. The original standalone command exited nonzero; this was a separate
replay, not a clean end-to-end invocation. The aggregate build started at `513cc48`
and used the updated rollback harness. `sh scripts/verify-combined-deployment.sh`
passed all three steps with the in-memory collector, including an opt-in event,
reload deduplication, no editor provider traffic, document continuity and snapshot
reopening. Verified `aggregate.1Q9E8tPg/rollback-passed.sha256` and both profiles'
input checksums. No uptime or production authorization is implied.

## Historical evidence

Scope: local branch checkpoint `eccf99d`, harness `54a34c2`. These results predate integrated
editor, content and proxy changes. Repeat [the rehearsal](PRODUCTION_ADS_ROLLOUT.md#6-rehearse-the-agency-artifact-locally)
on the exact integrated release. No live approval, real vendor behavior, revenue, or production
readiness is implied.

## V2-12 and V2-13

The public and editor fixtures are `https://openmermaid.test` and `https://app.openmermaid.test`.
Local TLS, intercepted test scripts and synthetic account inputs only. The test seller relationship
is `DIRECT`; it says nothing about who sells the inventory or who controls a future account.

| Profile                            | Artifact manifest SHA-256                                          | Local image ID                                                            |
| ---------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Ownership-only, ads off            | `a5350430d1ff2638ac6faca7ef2042901f90905b499abb9dc29ff2420e6cb87a` | `sha256:e4f65683e91d61d253a144c5e1a51203ca57f1bb9dddf35a9835e06d7cb08251` |
| Earlier synthetic rollback fixture | `2b8bf65639e7fcaec459aaa4d2468ac959879d7dd39ac81d713967037fb53783` | `sha256:8aa6b11e053a61a2fac5033511d9d52c3720a286ecac8c9d3214dd8e85363fbd` |
| Verified synthetic rerun           | `6251e1d0af93c48955c3748c8081121a4d6883430d99ad99ad05a44151ab54be` | `sha256:083bdcedfeab0bb16ca0c73f4b2fbff56d6ab9de9356744062ec1ccad3d8ed14` |

The browser-tested synthetic artifact differs from the earlier rollback fixture by eight bytes
per inventory page. The earlier switch does not prove rollback for this artifact. The rerun
used the mandatory manifest arguments from `7d950c5`. It verified the manifest inside each
running container during all three steps and passed with the browser-tested synthetic artifact.

The ownership-only and browser-tested agency artifacts passed integrity verification.
The indexed agency artifact passed metadata checks
for 54 HTML files, 44 approved placements and 148 file records. Seven configuration tests passed.
The mutation harness rejected missing, duplicated, extra, malformed and mismatched placements,
provider/account and route discrepancies, and seller and header tampering in disposable copies.
The ownership-only artifact passed the advertising scan with the home verification meta and
without advertising inventory. Chromium verified the canonical home, template and editor and
observed no provider or consent requests. All eleven negative mutations in `fdb47b2` failed
validation as intended. The production defaults remain off.

## V2-14 and V2-15

Chromium passed 17 checks and Firefox passed 15 in the advertising suite. The two Chromium-only
checks captured a simulated performance sample and followed a synthetic document through sharing,
SVG export, public navigation and snapshot import. Simulated consent covered accepted, denied,
managed, restricted and withdrawn choices, timeouts, blocking, outage, missing fill and size
rejection. The test measured slot geometry at 320, 390, 710 and 1440 CSS px. The intercepted
browser requests did not expose the diagram canary or foreign cookies.

The extended suite in `fdb47b2` passed 16 tests each on desktop and mobile WebKit 2311,
including withdrawal while loading. Three cases per project were skipped by design (ownership
on ad-off only, two Chromium probes). The saved Playwright HTML report recorded zero flaky or
unexpected results. An ignored shell wrapper was edited during this run and returned 127 after
the completed tests; use the unchanged CI configuration for release acceptance. This Linux
WebKit run used locally supplied shared libraries. Real Safari and iOS devices remain untested.
Separate Chromium and Firefox probes also passed the in-flight withdrawal scenario.

The Playwright report attaches a JSON sample for each Chromium scenario. Decoded bytes include
the page and observed resource entries. Layout-shift entries are summed for diagnostics, not
windowed as field CLS. Unit visibility is the geometric fraction inside the viewport at capture,
not a viewable impression. A missing paint observation is recorded as zero; use the matched
sample (which waits for a paint) to compare loads. These are intercepted scripts, not realistic
auction delays or real advertising measurements.

Chromium reran the extended agency suite at `eda2878` with 18 passes. The ownership-only case
was run separately. On the same flowchart detail page the ad-off control reported 78,957 decoded
bytes, zero observed shifts, one long task and 648 ms LCP. Accepted synthetic fill reported
84,154 bytes, zero observed shifts, zero long tasks and 68 ms LCP, with the entire unit visible
after scrolling. The 5,197-byte increase includes the test scripts. These single samples were
collected at different times under variable host load and cannot establish a speed improvement.

An isolated Caddy 2.10.2 process and local read-only Docker containers switched off → synthetic →
off on the same hostnames. Chromium loaded both content types and checked placement and referrer
policy, public seller and inventory availability, editor isolation, document continuity and fresh
snapshot import after rollback. The first attempt exposed a test error: changing only the fragment
on the current editor page did not perform a new bootstrap. The corrected rehearsal navigated
from a blank page and verified fragment removal and two distinct local documents. It passed.
Upstream health probes may fail briefly during container replacement. The test requires HTTP 200
before inspecting content. It does not demonstrate zero-downtime deployment.

## Open gates

Production activation remains blocked. Account and site approval, live IDs and seller authority,
final domains, legal review and notices, CMP configuration, current provider-supported loading
sequence and nonce policy, real-device checks, observed production requests and dashboard
measurements all require separate evidence. Keep the reviewed ad-off image and matching edge
configuration as the rollback unit. Do not use these test images for production.
