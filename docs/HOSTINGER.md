# Hostinger Business web hosting

Target: the existing Business website plan, **not** a VPS. Use two empty custom PHP/HTML websites as static file hosts. No PHP application, Docker daemon, Caddy installation, database, Node service, credentials or paid add-on is needed by the editor. Keep [Docker behind Caddy](SELF_HOSTING.md) available for a future operator-managed server.

This is an operator procedure, not authorization. The hosting account, available slots, DNS, certificates, header support, prior libraries and live responses have not been verified. Nothing here requires access to an account to build locally.

## Local qualification

See the [local rehearsal record](evidence/V2_HOSTINGER.md) for verified hashes and scope.

For **private testing**, use only these proposed, non-production roots in a separate checkout:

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

Keep both outputs from the **same** manifest under `reports/hostinger/`. Archive their inventory, checksums, source revision, lockfile and tests outside the web roots. Keep local Web Vitals diagnostics; no aggregate collector or live provider belongs in this profile. Provider approval, consent and the [agency rollout](PRODUCTION_ADS_ROLLOUT.md) are separate work.

Both rehearsals use Debian Apache 2, OpenSSL, curl and Playwright Chromium. Use `--apache` alone for HTTP and HTTPS checks, or omit both flags for package validation alone. Run the two profiles sequentially because the local virtual hosts use the same loopback ports. Browser tests use a self-signed certificate; they do not verify provider TLS or authentication.

The [operator dashboard](OPERATIONS.md) is independent of both packages. A read-only copy at `ops.openmermaid.org` would require a third, access-controlled website. Keep the management process on loopback.

## Owner checks before any change

1. Confirm control of the domain, the actual hosting product, two available custom website slots, independent roots, HTTPS on both names and the ability to apply directory rules and response headers. Do not upgrade or buy anything automatically. If either root or the isolation policy is unavailable, stop.
2. Review [prior editor origins](SELF_HOSTING.md#protect-existing-libraries-before-splitting-origins), including www and temporary domains. Do not turn a former editor origin into an ad-supported site. Retain any prior library at its original origin pending migration.
3. Back up existing files, hidden rules, DNS zone, redirects and cache settings. Record current DNS values and TTLs, unrelated sites, mail and verification records. Agree an operator, rollback window, explicit publication decision and [launch checks](RELEASE_CHECKLIST.md). Do not share private credentials in chat.

## After explicit authorization only

1. In hPanel use [Add website → PHP/HTML → Start empty](https://www.hostinger.com/support/1583214-how-to-add-a-website-in-hostinger/) for each hostname. Prefer a [separate website for the subdomain](https://www.hostinger.com/support/how-to-replace-your-main-website-at-hostinger-and-keep-your-subdomains/), not a directory inside the public site. Never expose the app as `openmermaid.org/app/`. If a name is in use, stop rather than removing that site.
2. Confirm the root for each website in [File Manager](https://www.hostinger.com/support/4548688-basic-actions-in-the-file-manager-in-hostinger/). Stage the contents of the matching hostname directory, including [hidden .htaccess rules](https://www.hostinger.com/support/1583307-how-to-create-an-htaccess-file-at-hostinger/). Never upload the parent, inventory, repository, environment files, backups, archives or combined `dist/`. Keep previous hashed assets for in-flight sessions. Publish assets before HTML, editor before public links.
3. Use only hPanel-provided DNS targets for the approved hostnames. Do not replace nameservers or unrelated records. Confirm certificates, HTTPS enforcement and cache behavior for each origin. Leave automatic script insertion, HTML rewriting and site-wide advertising disabled. Avoid permanent redirects until continuity is proven.
4. Check actual responses, including through any CDN. Require correct MIME, caching, compression, [security headers](SECURITY_HEADERS.md), true 404s and unchanged CSP hashes. Verify public `/editor/?template=gantt-starter` redirects to the intended app with query intact; test an old fragment using synthetic data. Require public `/renderer/` and app `/templates/` to return 404. Verify the two origins cannot serve one another's HTML, including via aliases or nested directories.
5. Open a template, edit, reload, export SVG and PNG and reopen a share in a fresh browser. Verify no ad, CMP, analytics or collector requests. Check canonical URLs, sitemap, robots, machine index, no indexing of private state and mobile behavior. Record response samples and hashes without fragments or user content. Do not declare the site ready if a host rule was ignored.

## Rollback

For a robots-only change, preserve both existing responses, compare each new
file with its package inventory, and replace only the two root files. Verify
HTTP 200, plain text, the public sitemap index and renderer exclusion on each
host. Staging instead disallows all paths. Do not weaken the application CSP
for Lighthouse: Chromium can reject its in-page `Network.loadNetworkResource`
request for robots.txt under `connect-src 'none'`. Check direct navigation
and report that audit separately. If necessary restore the prior robots files.

On incorrect routing, failed persistence, unexpected requests, missing headers or broken rendering, stop promotion. Restore the matched previous files and rules on both sites and any changed DNS or redirects from the recorded snapshot. If this was the first launch, return to the previous unpublished state. Purge stale HTML at the host and CDN, retain older immutable assets and retest both names. Never clear browser storage or redirect away from a library to mask a failure.
