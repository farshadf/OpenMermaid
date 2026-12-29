# V2-03, V2-04 and V2-15: local deployment profiles

## Integrated split-host repeat

On 2026-12-28 Pacific, application checkout `5546298`, split assertions `a9a1f17`,
Node 24.18.0, pnpm 10.34.5, lock SHA-256
`58d52d8daaaf1a443339894c7f53fea03f0bcb2246eb57f7f46dcad4d61d9058`.
Both unindexed split-host HTTPS rehearsals passed with Caddy 2.10.2 and Chromium
149.0.7827.55. Local, synthetic data only. No live deployment.

| Profile                           | Files |     Bytes | Manifest SHA-256                                                   |
| --------------------------------- | ----: | --------: | ------------------------------------------------------------------ |
| Split, both off                   |   212 | 6,921,867 | `562d9a9e7a901153677eaf8c3d8fea2322187604e1fcafe641721ddd69362d70` |
| Split, aggregate                  |   220 | 6,937,216 | `faa29baebe106ff9985fc9d72d5311f045f5d0d9f173b593fb03d205c6a3d1a8` |
| Single-host aggregate web fixture |   220 | 6,924,978 | `f2a68da7e0a3b00cf224487ea04ef872a0bcb897a20c628570679543c1cea741` |

Both split profiles repeated the migration, storage, recovery and routing checks below.
With the in-memory aggregate collector, guide launch after opt-in sent zero requests
to the template-use endpoint. Saving a sequence starter sent one POST with one event
and received 204. Reload and an intentionally rejected Gantt write sent no additional
requests. The previous document stayed open with retry available. The failed write
affected the document database only; the usage queue remained writable.

The single-host aggregate web fixture passed both Chromium cases in
`tests/e2e/telemetry.spec.ts` with mocked responses: opt-in, Global Privacy Control,
minimal event fields, 503 recovery, clearing queued events on opt-out and local reset.
These browser cases are distinct from the real local Compose and split-origin tests.

### Collector remediation

The first Node 24.24.0 rebuild passed Compose but **failed** the same high-severity gate.
Do not promote image `0b281eff66df9f778b923902440292b0e497e78bc4dc4d94ef0d0c1d877f5223`.
Grype matched nine high and three medium package findings on BusyBox, busybox-binsh
and ssl_client 1.38.0-r9 (report SHA-256
`6159ec79f3166aa549f49146064bfe42e31d1d2dbbb0454903f020258e44bbc9`).
Revision `9cae90f` pins all three to Alpine 3.25 release 1.38.0-r13. Local package
inspection confirmed these versions on linux/amd64. Other architectures are untested.

**Patched collector passed on linux/amd64.** Repeated the retained-image procedure in
[the collector runbook](../AGGREGATE_TELEMETRY.md#verification-gates) at `9cae90f`
with Node 24.24.0 inside the image, Docker 29.10.2 and Compose 5.8.1. The aggregate web
manifest above reproduced exactly. The collector passed persistence after recreation,
duplicate suppression, prior-day thresholds, request filtering and the container contract;
no package managers were available. The disposable database volume was removed.
Syft 1.50.0 recorded 106 CycloneDX components. Grype 0.124.0 with database v6.1.11
(2026-12-28 06:27:11 UTC) exited 0 at `--fail-on high`, with **zero matches** on this
exact archive. This is a local, time-bound scan, not production authorization.

| Local evidence           | SHA-256                                                            |
| ------------------------ | ------------------------------------------------------------------ |
| Collector image ID       | `0443afaa4bc45bf920ebcbca5a6d5bdd923ea047e2c9494f09d4cbdacbb173e4` |
| Companion web image ID   | `83fe810f3c37b75b044447f5f0d14852130f3dfdb2dad300ea7833918e578673` |
| Collector Docker archive | `bec0db1ffd533d491f4b98c0471733ff8956683f0549a6889b44d49f9147dd0c` |
| CycloneDX JSON           | `2271cccc2ab3912110499deb43b81604392e475b6ebbd65839d096c9072cb4df` |
| Grype JSON               | `0328690155cc59b8ab60c01d8b450dfe1701f6db09b42ff96ee7ec96364d84c9` |

## Earlier profile qualification

**Functional checks passed. The collector image failed the vulnerability gate.** Tested 2026-12-28 (Pacific time), source `1b12091a264298f8cb773eb534243b083630a1d5`, lockfile SHA-256 `c8827b6a2a7d327b3e39c40f19fe1ba537de90ba85708124ad1364a78d465923`. Node 24.16.0, pnpm 10.34.5, Playwright 1.61.1, Chromium 149.0.7827.55, Caddy 2.10.2, Docker 29.10.2 and Compose 5.8.1. All browser destinations were local fixtures or intercepted mocks. Provider traffic was blocked. There was no live deployment.

Run the commands in disposable checkouts: each build replaces `dist/`. The identifiers below are SHA-256 digests of the generated artifact manifest and local Docker image IDs, **not** registry promotion references.

| Profile                                      | Manifest                                                           | Web image                                                          |
| -------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| Unindexed split, both off                    | `7a8de8d68cc899e6674a6f50f62bc29fbc2434340468d3ac10e21374430c77bb` | Caddy file server                                                  |
| Unindexed split, aggregate                   | `ed2dba2e9072fb6e96f9f0933edffcc74b8cf1a9461a22eb319894088239b49f` | Caddy file server                                                  |
| Unindexed aggregate Compose fixture          | `c9494b90459fd51fdfe88210374df3afb3b118d919b9b92eb05bb36eb7734457` | `e916d88767c5b079730f0e303ccaa0569ca9383c906848c5b7aec5faa9b0c129` |
| Indexed aggregate, ads off (rollback target) | `339c50821215e3ef45cf02e829d59f79fed43d096edd156226facdef7552bbed` | `9305dc8d3873185c76e53fe9649df6888d33cae23ec7c02cb119b6e4b6ab59e9` |
| Indexed aggregate, simulated agency          | `30283c4f9476b4b75a4cad28a595aac614549c2e82bd8400160f55f796b6a00c` | `18e3535bc8b57a8e60f3072f88ff3a87e6365fbd9e05cb000df2fb6ef63fabdf` |

## Reproduction and observations

1. Run `PUBLIC_TELEMETRY_MODE=off pnpm test:split-deployment`, then repeat with `aggregate`. The two profiles checked public/editor hostname boundaries, renderer and preview asset routing, snapshot precedence over template queries, isolation of stored documents, two-tab recovery, manual migration and reopening on the legacy origin. Aggregate also checked public count access, rejection of public-origin POST, and editor-only consent with exactly one sequence template report across reload.
2. Run `OPEN_MERMAID_RETAIN_VERIFIED_IMAGE=true pnpm test:telemetry-deployment`. The Compose run compared the embedded web manifest to the verified file. Collector `sha256:03db29d2f420ae348b1633b37171573931b230a86fb27c45c0b7954d6f94ffb5` survived recreation with the same image ID, persistent counts and duplicate suppression. Prior-day thresholds, rejected requests, minimized headers and Caddy routing passed. The temporary database was removed.
3. Run `sh scripts/verify-combined-deployment.sh`. The script built two indexed fixtures and checked all 44 eligible routes in the agency artifact. With one editor origin and in-memory collector, it switched from ads off to simulated agency and back to the exact original image, verifying both manifest digests. A saved document and snapshot survived. At each stage a fresh browser context read public counts, opted in on the editor, applied the Gantt template and reloaded. Only the expected GET and one minimal POST were accepted, even when mock ad consent was denied. No browser cookies were set.

## Rejected original collector

The retained collector image above was saved by immutable ID. Syft 1.50.0 generated a 396-component CycloneDX inventory. Grype 0.124.0 with database v6.1.11 built 2026-12-28 06:27:11 UTC exited 2 at `--fail-on high`. The report contains 7 critical (5 advisory IDs), 109 high (78 IDs), 77 medium and 18 low package matches, including Node 24.18.0, bundled npm dependencies, Alpine OpenSSL, zlib and BusyBox. These are scanner matches, not proof of exploitability.

| Local evidence           | SHA-256                                                            |
| ------------------------ | ------------------------------------------------------------------ |
| Collector Docker archive | `ce35b270ad8b325272c6ca440c4e90b40e08283155300d4c00a7f8d452ece36a` |
| CycloneDX JSON           | `36e10c0ec6b2791d06e992d60b4e7cfa53fa0c676b0a92299ca81cefc665a8bc` |
| Grype JSON               | `a5f317d5890a1b026d7fff88f6d9b9d72070027a81fc3580fafedcd8dd87c2d4` |

Keep this original collector out of production. The remediation and repeated gate are recorded above. The static profile does not require the collector.

These are automated fixture checks. Repeat on the exact release candidate. A human reviewer still needs to confirm the legacy-origin inventory, rollback route, approved provider and consent settings, and real-host behavior under the [advertising runbook](../ADVERTISING.md). Never promote these indexed test fixtures.
