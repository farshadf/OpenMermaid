# Hostinger split-site rehearsal

Local only, 2026-12-28 Pacific. The two [Hostinger profiles](../HOSTINGER.md)
ran sequentially against source `5546298` with the test-only updates in `ef33c82`.
Node 24.18.0, pnpm 10.34.5 (offline frozen install, lifecycle scripts disabled),
Apache 2.4.66, Playwright Chromium 149.0.7827.55. Lockfile SHA-256:
`58d52d8daaaf1a443339894c7f53fea03f0bcb2246eb57f7f46dcad4d61d9058`.

| Profile | dist manifest SHA-256                                              | Package inventory SHA-256                                          |
| ------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| Indexed | `4f2555a47f7f807a55de558aeb578a8b97d73c35a9673fc92755a39efd9af9d0` | `9d6d7ddf2cadf907fa35fc6c9611e9a1b0ef0b65a653f04ce99de9f153588a4a` |
| Noindex | `5e7ef2fe9f07f75b89724fcbf6be8815ae88dd0bf008cec05c534a734f15280b` | `c626c70d5aa13f0f134b3e685c65119ccf73c9a5c2f8480c6086e0e2380eae30` |

Each build passed metadata (63 HTML files, 61 canonical pages, 48 static examples),
bundle budgets, independence and artifact verification (212 records). Both omitted
advertising and telemetry. The indexed artifact totaled 6,910,760 bytes; the noindex
artifact totaled 6,914,230. Both inventory digests and all individual file hashes
were rechecked after packaging (142 public and 88 editor files per pair). Only the
noindex pair under `reports/staging/<inventory digest>/` is for private testing.

Both runs passed `node scripts/test-hostinger.mjs --apache --browser`:

- HTTP and HTTPS on loopback: redirects with query intact, cross-host route denials,
  real 404s, revalidation, fingerprinted asset caching, renderer-specific headers,
  private caching and noindex for test hosts.
- Chromium: public Gantt starter to isolated editor, live SVG, edit, local save,
  reload with an explicit Render preview action, edited SVG download and PNG
  signature, then legacy public fragment redirect into a fresh 320px context
  with matching source and rendered preview. No unexpected browser errors or origins.
- Repeat packaging and rejection of modified or extra files, wrong canonical URLs,
  misplaced editor code and invalid profile settings. Expected integrity errors
  from the deliberate mutation tests are not failures of the original artifact.

No Hostinger account, DNS, public certificates, provider header behavior or access
controls were tested. The 320px viewport is not an iOS device test. Require both
protected roots and the owner checks in the runbook before any transfer.
