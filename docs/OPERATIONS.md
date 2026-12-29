# Operator dashboard

Run `pnpm dashboard` in a trusted private checkout and open http://127.0.0.1:4380 on the same computer. Stop it with Ctrl+C. Do not tunnel it, reverse proxy it, expose it on a LAN, or use it on a shared machine. The local user can execute the fixed project tasks. The server enforces a loopback Host, same-origin POST and per-process action token, not multi-user authentication. It serves only its own UI, this guide and status/action endpoints. No dashboard code ships in the public or editor sites.

The hosted Usage tab retrieves the same delayed public count snapshot as the catalogue on refresh. A failed or stale feed does not imply zero uses. Imported comparisons remain local. For the active aggregate and ownership profile follow [Hostinger](HOSTINGER.md#production-opt-in-counts-and-ownership); local package preparation defaults to static/off.

## Run an update

1. Refresh status. The checkout and the current local artifact are separate. A matching manifest proves file integrity, not provenance or a deployed version. Results last only for this session; rerun after any change.
2. Use **Check updates** and **Audit** only when registry traffic is appropriate. These run `pnpm outdated --format json` and `pnpm audit --prod`. They never install packages. Review dependency changes on a branch, including lockfile, licenses, static examples, browser compatibility and security gates.
3. Use **Run tests** for the unit suite and **Verify artifact** for `pnpm test:artifact`. For failures rerun the corresponding command in a terminal. The dashboard does not return raw process logs or secrets.
4. After committing reviewed changes, use **Prepare test package** for the noindex test pair (`reports/staging/`) or **Prepare release package** for the indexed .org pair (`reports/hostinger/`). Both **replace local dist/** in the current checkout. Use a disposable checkout without concurrent builds, tests or previews. Both jobs run metadata, independence and [Hostinger packaging checks](HOSTINGER.md) without uploading anything. Run the Apache/browser rehearsal separately. Protect both test sites before upload. Record the inventory and manifest and complete the [release checklist](RELEASE_CHECKLIST.md). Never replace a live site without explicit authorization.
5. Once both names are provisioned and probing is approved, use **Probe sites** to send four fixed HTTPS HEAD requests. Expect 200 on the public home and editor, 404 for the public renderer and editor templates. Redirects and connection failures are not successes. This checks routing at one moment, not uptime, certificate expiry, browser behavior or field vitals. No automatic external probes run. Follow the [measurement protocol](PERFORMANCE_MEASUREMENT.md) for browser and field reports.

6. Select a package, verify its manifest, then stage an update or rollback in a new directory. Both actions prepare files, not a deployment. Use a known-good matching pair for rollback. Older packages without both robots policies are rejected. Preserve host authentication and verify both sites after transfer.

## Protected console: ops.openmermaid.org

This separate website never runs project commands. Keep the local dashboard on loopback. The four-file export from **Export snapshot** or `pnpm dashboard:snapshot` is a local fallback, not the hosted console.

- **Overview:** loading or refreshing checks four fixed public routes from PHP with TLS verification. Optional five-minute checks run only in a visible tab. The last 288 samples stay in that browser; observed availability is not continuous monitoring. If checks fail, verify PHP cURL and that hPanel passes the authenticated user to PHP. Never disable the authentication check.
- **Performance and Security:** run `pnpm dashboard:evidence --registry` in the reviewed checkout after collecting [performance reports](PERFORMANCE_MEASUREMENT.md) and scans. This queries the package registry. Review `reports/ops-evidence.json` and upload as `evidence.json` only to the protected site. Refresh after releases and audits. Lighthouse lab results are not field vitals. Missing evidence is not a pass.
- **Usage and Advertising:** import thresholded aggregate reports or monthly CSV with header `month,currency,pageViews,impressions,clicks,earnings` (e.g. `2026-09,USD,100,80,1,3.50`). Reports and placement drafts stay in that browser. Clear them before relinquishing the profile. Do not enter secrets. Neither collection nor ad serving is enabled by a draft.
- **Releases:** distinguish local packages from past deployment receipts in `reports/ops-deployments.json`. Refresh evidence after recording verified deployments. The console cannot publish, roll back or certify current remote file integrity.

### Provision and refresh

On an empty root install `ops/hostinger/ops-locked.htaccess` as `.htaccess` before DNS. Require HTTPS, disable caching and protect **/** in hPanel. Keep the lock headers, RewriteEngine and complete provider authentication block. Replace only the temporary deny section with `ops/hostinger/ops-authenticated.inc`; it is not authentication by itself.

Before and after transfer, verify anonymous HTTPS GETs receive 401 with a Basic challenge, no-store and noindex on /, index.html, console.css, console.js, insights.js, health.php and evidence.json. Expect 403 for default.php and dotfiles. If uncertain, restore the lock. Upload the reviewed assets from `ops/live/` and evidence.json, index.html last. Verify signed-in checks and timestamps, then recheck signed-out access. Never upload the local server, credentials or raw reports.
