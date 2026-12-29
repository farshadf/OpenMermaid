# Canonical domain decision

The owner reported registration of **openmermaid.org** on 2026-12-28. This supersedes the earlier .app and .us comparison. Use Open Mermaid in public copy. Keep the domain out of document schemas and share payloads.

| Role                     | Release input          | Intended origin             |
| ------------------------ | ---------------------- | --------------------------- |
| Public content           | `PUBLIC_SITE_URL`      | https://openmermaid.org     |
| Editor and local storage | `PUBLIC_EDITOR_ORIGIN` | https://app.openmermaid.org |

The editor hostname is proposed for a fresh installation. Before provisioning it, inventory prior editor origins, including aliases and ports. If a previous public hostname could hold diagrams, retain it for editing, do not place advertising there, and revisit the mapping. See [library continuity](SELF_HOSTING.md#protect-existing-libraries-before-splitting-origins). Redirects cannot migrate browser storage.

## Before publication

- Confirm registrar control, recovery contacts, domain lock, renewal and DNS management privately. Registration alone does not establish [name clearance](NAME_CLEARANCE.md).
- Confirm two separate document roots, DNS, HTTPS, alias behavior and rollback on the [selected host](HOSTINGER.md). Do not redirect a prior editor origin without the migration review.
- Use the same origins across build, metadata, runtime routing and field measurement. Verify canonical links, JSON-LD, sitemap, robots, Open Graph, CSP and the machine index. Keep previews unindexed. Local indexed fixtures are never publication approval.
- If either origin changes, review browser storage, old share links, search and field baselines, privacy and security before cutover. Keep recovery and previous release artifacts available.
