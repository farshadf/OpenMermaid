# Hostinger Business web hosting

Target: the existing Business website plan, **not** a VPS. Use two empty custom PHP/HTML websites as static file hosts. No PHP application, Docker daemon, Caddy installation, database, Node service, credentials or paid add-on is needed by the editor. Keep [Docker behind Caddy](SELF_HOSTING.md) available for a future operator-managed server.

Use Hostinger MCP by default for this project's hosting checks and deployments. This procedure is not authorization to publish. Verify the target account, website roots, DNS, certificates, access controls and live responses for each deployment. Nothing here requires access to an account to build locally.

## Local qualification

See the [local rehearsal record](evidence/V2_HOSTINGER.md) for verified hashes and scope.

For **private testing**, use only these dedicated, non-production roots in a separate checkout:

```bash
pnpm install --frozen-lockfile --ignore-scripts
export PUBLIC_SITE_URL=https://test.openmermaid.org
export PUBLIC_EDITOR_ORIGIN=https://app-test.openmermaid.org
export PUBLIC_AD_MODE=off PUBLIC_TELEMETRY_MODE=off PUBLIC_INDEX_SITE=false
unset PUBLIC_ADSENSE_VERIFICATION PUBLIC_AD_PROVIDER PUBLIC_ADSENSE_CLIENT PUBLIC_ADSENSE_SLOT
pnpm build
pnpm test:metadata
pnpm test:independence
node scripts/test-hostinger.mjs --apache --browser
node scripts/package-hostinger.mjs
```

The optional Apache/Chromium rehearsal maps DNS to loopback. Staging output belongs in
`reports/staging/`, not the release folder. Staging uses private browser caching, even for
fingerprinted assets. Neither private caching nor noindex directives control access.
Require authenticated testing on both hosts, including all assets, before transferring
the private build. Preserve host authentication directives when installing these rules. Test
with synthetic diagrams only. Do not publish the operator dashboard with this artifact.
If a deployment service cannot preserve the two origins, authenticated access and headers,
leave the preview local until an appropriate target is available.

The two test websites were provisioned on the existing Business plan on 2026-12-29.
Look up the existing websites before starting any setup. Both have independent
`domains/<hostname>/public_html` roots. Provisioning alone does not establish DNS,
HTTPS, authentication or deployment. DNS is managed separately in Spaceship.
Protect `/` in hPanel on **each** test website. Check the HTTPS challenge on the
root and a real file before transferring anything. Exclude the root `.htaccess`
from bulk uploads, merge the package rules with the provider authentication block
separately and recheck access to HTML and assets after installation. Do not
expose credentials or upload deployment archives into the web roots.

### Production-shaped local rehearsal

Build in a disposable clean checkout with Node 24 and pinned pnpm. These indexed inputs intentionally exercise production metadata locally; never upload a test artifact as a preview.

```bash
pnpm install --frozen-lockfile --ignore-scripts
export PUBLIC_SITE_URL=https://openmermaid.org
export PUBLIC_EDITOR_ORIGIN=https://app.openmermaid.org
export PUBLIC_AD_MODE=off PUBLIC_TELEMETRY_MODE=off PUBLIC_INDEX_SITE=true
unset PUBLIC_ADSENSE_VERIFICATION PUBLIC_AD_PROVIDER PUBLIC_ADSENSE_CLIENT PUBLIC_ADSENSE_SLOT
pnpm build:release
pnpm test:metadata
pnpm test:independence
pnpm test:artifact
node scripts/test-hostinger.mjs --apache --browser
node scripts/package-hostinger.mjs
```

Keep both outputs from the **same** manifest under `reports/hostinger/`. Archive their inventory, checksums, source revision, lockfile and tests outside the web roots.

### Production opt-in counts and ownership

The commands above build the static fallback. For production, set `PUBLIC_TELEMETRY_MODE=aggregate` and supply the approved public `PUBLIC_ADSENSE_VERIFICATION` value before the build. Keep those settings for verification and packaging. Keep ad serving off. Ownership adds only a homepage meta tag. In the [local dashboard](OPERATIONS.md#run-an-update), use **Prepare production package**. Reserve **Prepare static fallback** for recovery.

Both sites need PHP 8.1+, public cURL and editor PDO SQLite. The packager binds the pinned catalogue into usage.php. Run `php tests/hostinger-usage.php` with pdo_sqlite. Upload handlers and rules first. Confirm both HTTPS /api/telemetry/v1/template-counts GETs return matching counts; only the editor accepts POST /api/telemetry/v1/template-uses. Upload fingerprinted assets before privacy, catalogue and editor HTML. Keep previous assets for rollback. Restore both old rules and pages to disable reporting; preserve private data separately per retention policy.

Unlike the Docker collector, the editor stores SQLite outside public_html in a private sibling directory .openmermaid-usage. Dedupe hashes expire after eight days and are pruned on activity; only lifetime and pending counters, day and minute quotas accompany them. No raw event log, per-address rate table, visitor identifiers or daily history. Global and per-template quotas limit new events to 240 and 120 per minute respectively. Monitor disk growth and host throttling; the public handler forwards a fixed counts GET with no visitor headers. The host may keep standard access logs and backups. No field vitals are sent. Provider approval, consent and the [agency rollout](PRODUCTION_ADS_ROLLOUT.md) are separate work.

Both rehearsals use Debian Apache 2, OpenSSL, curl and Playwright Chromium. Use `--apache` alone for HTTP and HTTPS checks, or omit both flags for package validation alone. Run the two profiles sequentially because the local virtual hosts use the same loopback ports. Browser tests use a self-signed certificate; they do not verify provider TLS or authentication.

The [operator dashboard](OPERATIONS.md) is independent of both packages. Keep the protected console on its own website at `ops.openmermaid.org`. Keep the management process on loopback.

### Rehearse an update and rollback

The [seller record](../ops/hostinger/ads.txt) is a public-only addition to the deployed V3 inventory. The aggregate production packager now includes it when the ownership ID matches. Preserve it across older rollbacks and static fallback restores unless separately instructed to withdraw it. Verify plain-text HTTP 200 on the apex and 404 on the editor. This is independent of serving ads.

1. Build the candidate with the production profile above or the [private testing profile](#local-qualification). Keep the same environment for the test. Never mix profiles or change the hostnames of an archived package.
2. Choose a previous inventory from a verified deployment receipt. Do not infer the deployed version from file dates.
3. Copy the complete archive into `reports/hostinger/<inventory-sha256>/` for production or `reports/staging/<inventory-sha256>/` for private testing. Include `package.json`, both host directories, and their hidden rules. Do not copy credentials or the private database.
4. Replace the placeholder with the 64 lowercase hexadecimal digits from the receipt:

```bash
OM_PREVIOUS_PACKAGE='<inventory-sha256>' node scripts/test-hostinger.mjs --apache --browser
```

5. Check both inventory IDs in the output. Expect the previous, updated, restored and re-updated clients to pass. Record the IDs and results in the [verification record](V3_VERIFICATION.md).

The rehearsal saves an Ocean blue draft in the updated editor, opens it in the restored editor, then checks its source and palette again in the updated editor. A four-theme release displays new light palettes as Default and Midnight blue as Dark. Opening a saved draft without editing preserves its original palette for the next upgrade. Saving through that older release or recovering its pending draft can replace the palette with the fallback; the source remains editable. Do not rely on the four-theme release to open new-palette snapshot URLs. Keep a compatible reader available for those links and prefer the tested ten-theme static fallback if disabling reporting. Existing private ten-theme records predating the adapter are not rewritten on read; keep the private rollback on its ten-theme pair.

The test serves disposable copies on loopback. It retains fingerprinted assets on their original hosts and checks the HTML against each inventory. It also checks deferred controls and local document recovery. The test does not upload files, execute PHP, or validate the provider's caches. Test the collector separately. CI uses the static fallback as the previous pair. Repeat the test with the deployment receipt before release.

## Owner checks before any change

1. Confirm control of the domain, the actual hosting product, two available custom website slots, independent roots, HTTPS on both names and the ability to apply directory rules and response headers. Do not upgrade or buy anything automatically. If either root or the isolation policy is unavailable, stop.
2. Review [prior editor origins](SELF_HOSTING.md#protect-existing-libraries-before-splitting-origins), including www and temporary domains. Do not turn a former editor origin into an ad-supported site. Retain any prior library at its original origin pending migration.
3. Back up existing files, hidden rules, DNS zone, redirects and cache settings. Record current DNS values and TTLs, unrelated sites, mail and verification records. Agree an operator, rollback window, explicit publication decision and [launch checks](RELEASE_CHECKLIST.md). Do not share private credentials in chat.

## After explicit authorization only

1. In hPanel use [Add website → PHP/HTML → Start empty](https://www.hostinger.com/support/1583214-how-to-add-a-website-in-hostinger/) for each hostname. Prefer a [separate website for the subdomain](https://www.hostinger.com/support/how-to-replace-your-main-website-at-hostinger-and-keep-your-subdomains/), not a directory inside the public site. Never expose the app as `openmermaid.org/app/`. If a name is in use, stop rather than removing that site.
2. Confirm the root for each website in [File Manager](https://www.hostinger.com/support/4548688-basic-actions-in-the-file-manager-in-hostinger/). Stage the contents of the matching hostname directory, including [hidden .htaccess rules](https://www.hostinger.com/support/1583307-how-to-create-an-htaccess-file-at-hostinger/). Never upload the parent, inventory, repository, environment files, backups, archives or combined `dist/`. Keep previous hashed assets for in-flight sessions. Publish assets before HTML, editor before public links.
3. Use only hPanel-provided DNS targets for the approved hostnames. Do not replace nameservers or unrelated records. Confirm certificates, HTTPS enforcement and cache behavior for each origin. Leave automatic script insertion, HTML rewriting and site-wide advertising disabled. Avoid permanent redirects until continuity is proven.
4. Check actual responses, including through any CDN. Require correct MIME, caching, compression, [security headers](SECURITY_HEADERS.md), true 404s and unchanged CSP hashes. Verify public `/editor/?template=gantt-starter` redirects to the intended app with query intact; test an old fragment using synthetic data. Require public `/renderer/` and app `/templates/` to return 404. Verify the two origins cannot serve one another's HTML, including via aliases or nested directories.
5. Open a template, edit, reload, export SVG and PNG and reopen a share in a fresh browser. Verify that no ad, CMP or analytics requests occur. The private and static profiles must not contact the collector. For production, allow the public counts feed but verify that no usage event leaves the browser before opt-in. Check canonical URLs, sitemap, robots, machine index, no indexing of private state and mobile behavior. Record response samples and hashes without fragments or user content. Do not declare the site ready if a host rule was ignored.

## Rollback

For a robots-only change, preserve both existing responses, compare each new
file with its package inventory, and replace only the two root files. Verify
HTTP 200, plain text, the public sitemap index and renderer exclusion on each
host. Staging instead disallows all paths. Do not weaken the application CSP
for Lighthouse: Chromium can reject its in-page `Network.loadNetworkResource`
request for robots.txt under `connect-src 'none'`. Check direct navigation
and report that audit separately. If necessary restore the prior robots files.

On incorrect routing, failed persistence, unexpected requests, missing headers or broken rendering, stop promotion. Restore the matched previous files and rules on both sites and any changed DNS or redirects from the recorded snapshot. If this was the first launch, return to the previous unpublished state. Purge stale HTML at the host and CDN, retain older immutable assets and retest both names. Never clear browser storage or redirect away from a library to mask a failure.
