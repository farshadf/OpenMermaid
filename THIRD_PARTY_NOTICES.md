# Third-party notices

Open Mermaid is MIT-licensed. The components listed below remain governed by their own licenses. This human-readable list covers direct runtime dependencies and selected transitive components; the frozen lockfile, installed license files, generated complete license report, and CycloneDX SBOM are authoritative for a specific release artifact. The complete machine-readable report covers both production and development dependencies.

| Component                   | Purpose                                                                        | License               |
| --------------------------- | ------------------------------------------------------------------------------ | --------------------- |
| Astro and `@astrojs/preact` | Static rendering, routing, and editor-island integration                       | MIT                   |
| `@astrojs/sitemap`          | Static sitemap generation                                                      | MIT                   |
| Preact                      | Hydrated editor user interface                                                 | MIT                   |
| Mermaid                     | Diagram parsing and rendering inside the sandboxed renderer                    | MIT                   |
| KaTeX                       | Mathematical notation used internally by Mermaid                               | MIT                   |
| es-toolkit                  | Mermaid utilities; retain its Lodash attribution in `NOTICE`                   | MIT                   |
| CodeMirror packages         | Source editor, language support, search, completion, commands, and diagnostics | MIT                   |
| idb                         | Typed IndexedDB wrapper                                                        | ISC                   |
| fflate                      | Local compression and decompression for snapshot links                         | MIT                   |
| DOMPurify                   | Sanitization of generated SVG                                                  | MPL-2.0 OR Apache-2.0 |
| web-vitals                  | Deferred local Web Vitals measurement                                          | Apache-2.0            |
| NGINX                       | Static server in the optional self-hosted artifact image                       | BSD-2-Clause-like     |
| NGINX Unprivileged image    | Non-root Alpine container packaging and configuration                          | Apache-2.0            |

Mermaid and other packages include transitive components with their own notices. Open Mermaid does not claim ownership of the Mermaid name, syntax, or upstream project identity.

### V2 renderer dependency review

The production audit of the V1 lock surfaced 14 advisories. These four npm updates retain the existing local parser and SVG sanitizers, with no new network, storage, advertising, or telemetry integration. The transitive packages implement Mermaid internals rather than alternative top-level rendering APIs. Verify registry SHA-512 values against the exact package records in `pnpm-lock.yaml`; all four use the unmodified npm distributions. Dates below are the registry publication dates.

| Upstream                                         | Previous → selected | Published  | Installed notice review                                                             |
| ------------------------------------------------ | ------------------- | ---------- | ----------------------------------------------------------------------------------- |
| [Mermaid](https://github.com/mermaid-js/mermaid) | 11.16.0 → 11.16.1   | 2026-08-04 | MIT `LICENSE`, Knut Sveidqvist                                                      |
| [DOMPurify](https://github.com/cure53/DOMPurify) | 3.4.12 → 3.5.2      | 2026-12-20 | Apache-2.0 `LICENSE` selected; alternate `LICENSE-MPL` remains available            |
| [KaTeX](https://github.com/KaTeX/KaTeX)          | 0.16.47 → 0.18.2    | 2026-08-08 | MIT `LICENSE`, Khan Academy and other contributors                                  |
| [es-toolkit](https://github.com/toss/es-toolkit) | 1.49.0 → 1.53.1     | 2026-10-30 | MIT `LICENSE`, Viva Republica; `NOTICE` includes OpenJS and Underscore attributions |

Carry the license and copyright texts and applicable third-party notices with the distribution, including the Apache license and its patent conditions. No component source was modified. Reassess scoped pnpm overrides whenever Mermaid changes. They share the direct DOMPurify pin and select patched transitive releases for the isolated renderer. KaTeX 0.18.2 is outside Mermaid 11.16.1's declared `^0.16.45` range; verify its math renderer, all diagram fixtures and the hostile-input tests on upgrades. Measure both the renderer and the parent sanitization chunk in the release budget check.

License metadata note: Mermaid's transitive `khroma@2.1.0` package omits a `license` field from `package.json`, but its installed lowercase `license` file contains the standard MIT license and copyright notice. The automated gate records that reviewed MIT classification explicitly instead of accepting arbitrary unknown metadata.

The complete inventory also includes exact, build/test-only approvals for MPL-2.0 and LGPL components. Those approvals are recorded in [DEPENDENCY_LICENSE_POLICY.md](DEPENDENCY_LICENSE_POLICY.md), are tied to the installed version and declared license, and do not authorize adding those tools to the portable `dist/` artifact.

The Dockerfile pins the complete NGINX Unprivileged image index by digest. The image definition is Apache-2.0 and NGINX is distributed under its two-clause BSD-like license, but the Alpine runtime also contains unmodified GPL-2.0, GPL-3.0, LGPL-2.1, MPL-2.0, MIT, BSD, Apache, and zlib-licensed packages. They are separate operating-system tools and libraries, not browser application dependencies. The release container SBOM is the exact package inventory. Public image distribution remains subject to the source, notice, and license-text obligations review in `DEPENDENCY_LICENSE_POLICY.md`; the portable `dist/` artifact does not contain those packages.

Host-installed Caddy and the pinned Caddy integration-test image are Apache-2.0 operational/test dependencies and are not included in `dist/` or the Open Mermaid image.

Before release:

```bash
pnpm install --frozen-lockfile
pnpm test:licenses
pnpm sbom
pnpm test:deployment
```

The commands create `reports/dependency-licenses.json` and `reports/sbom.cdx.json` and verify the shipped image boundary. CI additionally generates and retains `reports/container-sbom.cdx.json` from the exact built image.

Retain this notice file, the generated complete license report, SBOM, lockfile, source commit, and artifact checksum together. Report a missing or incorrect notice through a repository issue; use the private security process only when the finding has a security impact.
