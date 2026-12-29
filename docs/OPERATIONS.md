# Operator dashboard

Run `pnpm dashboard` in a trusted private checkout and open http://127.0.0.1:4380 on the same computer. Stop it with Ctrl+C. Do not tunnel it, reverse proxy it, expose it on a LAN, or use it on a shared machine. The local user can execute the fixed project tasks. The server enforces a loopback Host, same-origin POST and per-process action token, not multi-user authentication. It serves only its own UI, this guide and status/action endpoints. No dashboard code ships in the public or editor sites.

## Run an update

1. Refresh status. The checkout and the current local artifact are separate. A matching manifest proves file integrity, not provenance or a deployed version. Results last only for this session; rerun after any change.
2. Use **Check updates** and **Audit** only when registry traffic is appropriate. These run `pnpm outdated --format json` and `pnpm audit --prod`. They never install packages. Review dependency changes on a branch, including lockfile, licenses, static examples, browser compatibility and security gates.
3. Use **Run tests** for the unit suite and **Verify artifact** for `pnpm test:artifact`. For failures rerun the corresponding command in a terminal. The dashboard does not return raw process logs or secrets.
4. After committing reviewed changes, use **Prepare test package** for the noindex test pair (`reports/staging/`) or **Prepare release package** for the indexed .org pair (`reports/hostinger/`). Both **replace local dist/** in the current checkout. Use a disposable checkout without concurrent builds, tests or previews. Both jobs run metadata, independence and [Hostinger packaging checks](HOSTINGER.md) without uploading anything. Run the Apache/browser rehearsal separately. Protect both test sites before upload. Record the inventory and manifest and complete the [release checklist](RELEASE_CHECKLIST.md). Never replace a live site without explicit authorization.
5. Once both names are provisioned and probing is approved, use **Probe sites** to send four fixed HTTPS HEAD requests. Expect 200 on the public home and editor, 404 for the public renderer and editor templates. Redirects and connection failures are not successes. This checks routing at one moment, not uptime, certificate expiry, browser behavior or field vitals. No automatic external probes run. Follow the [measurement protocol](PERFORMANCE_MEASUREMENT.md) for browser and field reports.

## Optional protected snapshot: ops.openmermaid.org

For initial provisioning only, upload `ops/hostinger/ops-locked.htaccess` as
`.htaccess` to an otherwise empty ops site **before** pointing DNS. It blocks
the site with 403 while allowing ACME validation. It is a temporary lock, not
authentication. Never overwrite hPanel authentication directives. Once the
owner has protected the whole ops root and HTTPS is active, preserve the
provider block, replace the temporary deny rule with HTTPS-only and exact-host
restrictions and verify anonymous GETs require authentication (401) on every
snapshot path. Do not transfer the snapshot until this passes. If access is
uncertain, restore the deny rule and keep data local.

The production replacement is `ops/hostinger/ops-authenticated.inc`. Replace
only the temporary comment and rewrite rules **after** `RewriteEngine On` in
the lock file. Keep its headers and the complete hPanel password block.
The fragment alone does not authenticate anyone. Verify 401 and a Basic
challenge for `/`, `/index.html`, `/panel.css`, `/panel.js`, and `/status.json`
before and after upload. Expect 403 for the default PHP page and dotfiles.

This is an operator-only third website, not a subdirectory of either site. Select **Export snapshot** after running checks to capture session evidence. The separate `pnpm dashboard:snapshot` command exports a fresh inventory with unknown checks. Each creates a new folder in `reports/dashboard/`. Review the four files including `status.json` before transfer. There is no action token, raw command output, live polling, private source, diagram content or control endpoint in this export. It still contains sensitive version and health information.

After separate authorization, confirm capacity for another isolated site. Enable HTTPS and [Hostinger directory protection](https://www.hostinger.com/support/1583470-how-to-password-protect-a-website-in-hostinger/) on the **entire** root before transferring anything. Verify unauthenticated access is denied for HTML, JSON, assets, aliases and direct file paths. Preserve the host's authentication rules. Disable caching, CDN mirroring, directory listings and indexing; require no-store and no-referrer. Confirm the authenticated timestamp and verify access denial again in a separate browser. If that isolation cannot be verified, keep the dashboard local. Never upload the operator server or credentials. Refresh by replacing the reviewed snapshot as a unit; revoke access and remove stale reports when no longer needed.
