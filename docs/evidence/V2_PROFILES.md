# V2-03, V2-04 and V2-15: local deployment profiles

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

## Collector release blocker

The retained collector image above was saved by immutable ID. Syft 1.50.0 generated a 396-component CycloneDX inventory. Grype 0.124.0 with database v6.1.11 built 2026-12-28 06:27:11 UTC exited 2 at `--fail-on high`. The report contains 7 critical (5 advisory IDs), 109 high (78 IDs), 77 medium and 18 low package matches, including Node 24.18.0, bundled npm dependencies, Alpine OpenSSL, zlib and BusyBox. These are scanner matches, not proof of exploitability.

| Local evidence           | SHA-256                                                            |
| ------------------------ | ------------------------------------------------------------------ |
| Collector Docker archive | `ce35b270ad8b325272c6ca440c4e90b40e08283155300d4c00a7f8d452ece36a` |
| CycloneDX JSON           | `36e10c0ec6b2791d06e992d60b4e7cfa53fa0c676b0a92299ca81cefc665a8bc` |
| Grype JSON               | `a5f317d5890a1b026d7fff88f6d9b9d72070027a81fc3580fafedcd8dd87c2d4` |

Keep this collector out of production. Platform engineering must refresh the pinned runtime and operating-system packages, exclude unused package managers, repeat the deployment and scan the exact new image. Do not lower the severity threshold. The static profile does not require the collector.

These are automated fixture checks. Repeat on the exact release candidate. A human reviewer still needs to confirm the legacy-origin inventory, rollback route, approved provider and consent settings, and real-host behavior under the [advertising runbook](../ADVERTISING.md). Never promote these indexed test fixtures.
