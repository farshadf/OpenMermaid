# Hostinger manual stripe: disabled release candidate

This is a separate public-site overlay, not a mode of the editor, collector or ops console.
Do not deploy it, enable Auto ads or publish either CMP draft during review.
No provider requests are made by the staging or verification commands.

## Prepare and verify

Start from a reviewed indexed Hostinger package with the homepage ownership meta tag, ads off,
and both robots files. Use Node 24, Linux, Apache 2 with mod_php 8.1+, curl, openssl and project
Chromium. Use only trusted locally generated files. The slot is the numeric ID of the reviewed
responsive display unit, not an API credential.

```sh
REVIEW_ADSENSE_SLOT=<numeric-unit-id> pnpm ads:stage <hostinger-package-digest>
pnpm ads:verify reports/stripes/review-XXXXXXXX
```

Replace the angle-bracket arguments and directory with actual values. The first command verifies
the inventory and emits a new directory with a PHP handler, candidate and original Apache rules,
and a private review receipt. No permit is generated. Keep the receipt and rollback file outside
the website. Restage after any page, inventory, runtime, policy, slot or server rule change.

The verifier uses a disposable loopback HTTPS origin on port 18769. Only that listener receives
page requests. It intercepts the exact Google script with a local fixture and blocks other origins.
It tests all approved routes, changed bytes, nonce rotation, protected paths, GPC, timing,
consent changes, width, in-page shutdown and restoring static HTML. It cannot validate live
Google callbacks, cookie behavior, real fill or LiteSpeed compatibility.

The verifier also compares 36 fresh Chromium loads against the same public package with its permit absent. It writes `baseline.json` beside the review, bound by digest to the final verification receipt. A failed or interrupted run invalidates the receipt. See [V3.1 readiness](V3_1_READINESS.md) for remaining hosted checks.

## Behavior and review gates

- Exact clean GET/HEAD requests on openmermaid.org only. No query, editor, index, tool or
  dashboard inventory. A missing or mismatched permit returns ad-off HTML. A different source
  digest uses the packaged ad-off backup. Server errors may require immediate rules rollback.
- Only transformed responses have response-specific script nonces, strict-dynamic, selected
  resource destinations and strict-origin-when-cross-origin. HTML handled by PHP is private,
  no-store. Verify actual Hostinger headers, PHP execution, cache bypass, validators, routing,
  sibling directory access and failure behavior on an authorized isolated host first.
  Strict-dynamic trusts descendants of nonced scripts; this is not a complete vendor allowlist.
- Google AdSense bootstrap is needed for Google messaging. It contacts Google **before** a
  manual unit is requested. No bootstrap on an initial fragment, GPC or embedded document.
  Never send editor state or custom identifiers. Keep Auto ads disabled in the account.
- [Google messaging callbacks](https://developers.google.com/funding-choices/fc-api-docs)
  are independent of template reporting. Both European and US signals must resolve.
  The [TCF gate](https://support.google.com/adsense/answer/9804260) checks explicit Google
  vendor and purpose flags, not just API readiness. Keep Google's native US opt-out link;
  subsequent GPP changes stop the unit. Missing, denied and ambiguous signals fail closed.
  If Google omits a regional signal the result may be no fill; verify by geography, never
  assume missing means permission. Check provider restrictions, vendor list and notices.
- The app requests at most one manual unit near the viewport after a fresh same-origin
  permit check. Reserved sizes follow [Google responsive examples](https://support.google.com/adsense/answer/9183363).
  No requests for widths under 320 CSS pixels, no automatic retries or refresh.
- Before any controlled launch require approval from Google and the owner, seller validation,
  updated live privacy disclosures, regional message publication and real-device tests of
  acceptance, denial, revocation, US opt-out and GPC. Verify actual script ordering, permitted
  origins, no unexpected network data, no editor leakage, real fill and no-fill geometry,
  performance and rollback. The ops monitor expects ads off; update that expectation before launch.

## Emergency stop and rollback

1. When separately authorized, the only files for the public root are stripe.php and
   candidate.htaccess as .htaccess. First verify the remote rules match rollback.htaccess
   and archive the deployed package. Never copy to app or ops. Leave the switch absent.
2. The release switch is a plain file named .openmermaid-stripe **one directory above**
   the public document root containing exactly the review.json release digest and one LF.
   It is an operator control, not authentication. No HTTP toggle exists. Do not create it
   without the separate production decision.
3. To stop, rename that file out of the way. Verify a fresh GET and HEAD on a guide and
   template show no X-OM-Stripe header, loader or stripe. New pages revert to static content.
   Already open pages check again before a manual push. In-flight requests, loaded provider
   scripts and existing impressions cannot be recalled. Disable serving in AdSense separately
   if necessary.
4. Restore the verified original .htaccess on the public site, purge any host caches,
   recheck canonical routes, no-referrer, editor isolation and telemetry, then retire the handler.
   Keep the permit absent and document the incident. Do not reuse a retired permit.
