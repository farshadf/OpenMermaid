# V2 advertising rehearsal evidence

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
