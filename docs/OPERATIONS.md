# Operator dashboard

Run `pnpm dashboard` in a trusted private checkout and open http://127.0.0.1:4380 on the same computer. Stop it with Ctrl+C. Do not tunnel it, reverse proxy it, expose it on a LAN, or use it on a shared machine. The local user can execute the fixed project tasks. The server enforces a loopback Host, same-origin POST and per-process action token, not multi-user authentication. It serves only its own UI, this guide and status/action endpoints. No dashboard code ships in the public or editor sites.

The hosted Usage tab retrieves the same delayed public count snapshot as the catalogue on refresh. A failed or stale feed does not imply zero uses. Imported comparisons remain local.

For a production update, set `PUBLIC_ADSENSE_VERIFICATION` to the approved public publisher ID before you start `pnpm dashboard`. Check the ID against the last approved homepage. The dashboard rejects a missing or malformed ID before starting the production build. The tag verifies homepage ownership only. All three package actions disable ad serving.

## Run an update

1. Refresh status. The checkout and the current local artifact are separate. A matching manifest proves file integrity, not provenance or a deployed version. Results last only for this session; rerun after any change.
2. Use **Check updates** and **Audit** only when registry traffic is appropriate. These run `pnpm outdated --format json` and `pnpm audit --prod`. They never install packages. Review dependency changes on a branch, including lockfile, licenses, static examples, browser compatibility and security gates.
3. Use **Run tests** for the unit suite and **Verify artifact** for `pnpm test:artifact`. For failures rerun the corresponding command in a terminal. The dashboard does not return raw process logs or secrets.
4. Use a clean, disposable checkout. Stop other builds, tests and previews there. Each action replaces local `dist/` and verifies both packages without uploading them. Choose one action:
   - **Prepare test package** creates the private noindex pair under `reports/staging/`. It omits reporting and ownership. Protect both test sites before upload.
   - **Prepare production package** creates the indexed pair under `reports/hostinger/`. It keeps opt-in aggregate counts, both PHP handlers and the homepage ownership tag.
   - **Prepare static fallback** creates an indexed emergency pair without counts or the ownership tag. It does not restore the exact previous release. For that, select the previous package and use **Prepare rollback**.
5. Check the package ID, profile and manifest in the job result. Run the [Hostinger update and rollback rehearsal](HOSTINGER.md#rehearse-an-update-and-rollback) separately. Complete the [release checklist](RELEASE_CHECKLIST.md). Never replace a live site without explicit authorization.
6. Once both names are provisioned and probing is approved, use **Probe sites** to send four fixed HTTPS HEAD requests. Expect 200 on the public home and editor, 404 for the public renderer and editor templates. Redirects and connection failures are not successes. This checks routing at one moment, not uptime, certificate expiry, browser behavior or field vitals. No automatic external probes run. Follow the [measurement protocol](PERFORMANCE_MEASUREMENT.md) for browser and field reports.

7. Select a package, verify its manifest, then stage an update or rollback in a new directory. Both actions prepare files, not a deployment. Use a known-good matching pair for rollback. Older packages without both robots policies are rejected. Preserve host authentication and verify both sites after transfer.

## Protected console: ops.openmermaid.org

### Scheduled monitoring

Hostinger runs one PHP CLI job at minutes 08, 23, 38 and 53 of every hour. The command runs the protected site's `public_html/health.php --monitor` by absolute path. No HTTP token, email, webhook or browser session is needed. Check existing jobs before any change. Verify the last output in hPanel and timestamp on **Overview**. Refresh before investigating a missing or overdue result (35 minutes).

The job checks TLS, headers, routing, eight placement samples, matching recent counts feeds and the approved public seller line. It stores 288 samples and the last 100 incident transitions under a lock with atomic replacement in `.openmermaid-monitor.json` **above the ops web root**. Alerts are dashboard-only. This cannot notify anyone while the host itself is down. Browser history and the optional five-minute refresh are separate.

The optional sibling file `.openmermaid-expectation` defaults to absent (expect off). It accepts `off`, `emergency`, or the reviewed 64-character lowercase release digest. This is a monitoring expectation, not a serving switch. For unexpected ads follow [the shutdown procedure](HOSTINGER_STRIPES.md#emergency-stop-and-rollback); do not silence alerts by changing the expected digest.

### Advertising readiness

Open **Advertising** for the launch checklist. Account and consent fields start with the owner's reported review state, not a Google API response. Record changes in the current browser only. Reset discards edits for that candidate. A different candidate starts a separate checklist. No control publishes messages, changes the server permit or activates advertising.

After running [the stripe rehearsal](HOSTINGER_STRIPES.md) on the latest deployed package, set `OPS_STRIPE_REVIEW` to that specific review directory and run `pnpm dashboard:evidence --registry` with the site's build environment. The verifier records a dated result after all scenarios and rollback pass. The evidence generator checks the manifest, deployment receipt, review digest and overlay file hashes. Only upload reviewed evidence.json and console assets to the protected site, never the review directory. Missing evidence disables checklist edits. Rehearse again after seven days; refresh live checks after ten minutes.

The public HTML sample is not a reading of the server-side permit. Use the emergency procedure in the checklist and verify on Hostinger. A completed checklist still requires a separate owner decision.

This separate website never runs project commands. Keep the local dashboard on loopback. The four-file export from **Export snapshot** or `pnpm dashboard:snapshot` is a local fallback, not the hosted console.

- **Overview:** loading or refreshing checks four fixed public routes from PHP with TLS verification. Optional five-minute checks run only in a visible tab. The last 288 samples stay in that browser; observed availability is not continuous monitoring. If checks fail, verify PHP cURL and that hPanel passes the authenticated user to PHP. Never disable the authentication check.
- **Performance and Security:** run `pnpm dashboard:evidence --registry` in the reviewed checkout after collecting [performance reports](PERFORMANCE_MEASUREMENT.md) and scans. This queries the package registry. Review `reports/ops-evidence.json` and upload as `evidence.json` only to the protected site. Refresh after releases and audits. Lighthouse lab results are not field vitals. Missing evidence is not a pass.
- **Lighthouse history:** current `reports/lighthouse-{desktop,static,editor}/` reports and archived V2 local samples are shown as local. The device column uses the report’s emulation setting; absent or unrecognized settings are unknown. An older sample is not proof for the current build. Keep raw HTML, traces and JSON reports private.
- **Usage and Advertising:** import thresholded aggregate reports or monthly CSV with header `month,currency,pageViews,impressions,clicks,earnings` (e.g. `2026-09,USD,100,80,1,3.50`). Reports and placement drafts stay in that browser. Clear them before relinquishing the profile. Do not enter secrets. Neither collection nor ad serving is enabled by a draft.
- **Releases:** distinguish local packages from past deployment receipts in `reports/ops-deployments.json`. Refresh evidence after recording verified deployments. The console cannot publish, roll back or certify current remote file integrity.

### Provision and refresh

On an empty root install `ops/hostinger/ops-locked.htaccess` as `.htaccess` before DNS. Require HTTPS, disable caching and protect **/** in hPanel. Keep the lock headers, RewriteEngine and complete provider authentication block. Replace only the temporary deny section with `ops/hostinger/ops-authenticated.inc`; it is not authentication by itself.

Before and after transfer, verify anonymous HTTPS GETs receive 401 with a Basic challenge, no-store and noindex on /, index.html, console.css, console.js, insights.js, health.php and evidence.json. Expect 403 for default.php and dotfiles. If uncertain, restore the lock. Upload the reviewed assets from `ops/live/` and evidence.json, index.html last. Verify signed-in checks and timestamps, then recheck signed-out access. Never upload the local server, credentials or raw reports.
