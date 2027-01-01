# Open Mermaid · manual display review

Review materials only. Do not upload this directory to any website. The active release contains a homepage ownership tag but no Google JavaScript. Site review was submitted by the operator; approval has not been verified.

## Account handoff

1. In AdSense → Ads → By ad unit → Display, create **Open Mermaid · Content stripe · v1**, horizontal preview, responsive. Keep Auto ads off. Record only the numeric data-ad-slot; no credentials. One unit covers both detail types. Confirm the publisher ID against the account.
2. The owner-confirmed [seller record](../ops/hostinger/ads.txt) is published at https://openmermaid.org/ads.txt. DIRECT describes the account relationship, not a direct advertising campaign. Compare the draft against the live file and AdSense. Never publish it on app or ops. HTTP success does not prove Google accepted the record.
3. Inventory lists the approved public paths. The stripe follows the first guide section or precedes template common errors. Reserve 728×90, 468×60 or 320×100 by available width. Below 320 available pixels do not request a unit. No refresh, auto placement, overlay, editor or catalogue ad. The fragment is intentionally inert. Use the supported provider code after approval, not a self-authored creative.
4. Import monthly aggregate rows into the protected Advertising tab using adsense-report.csv columns. Use YYYY-MM, one currency, integer counts and decimal earnings. Do not paste visitor records. Compare impressions, clicks, CTR, page RPM and earnings against AdSense, not template-use counts. A missing report is not zero revenue.

## Consent setup (draft, not published)

In Privacy & messaging prepare European regulations messages for the EEA, UK and Switzerland. Select openmermaid.org, English and https://openmermaid.org/privacy/. Review partners, purposes and language. Offer consent, refusal and management on the initial screen. Keep Google's revocation link. Prepare US state messages and applicable opt-outs separately, including GPC tests. Have the owner review geographic coverage, retention and the updated privacy notice before publication. Template sharing is unrelated to ad consent.

The optional choices.mjs helper binds an initially hidden footer button labelled “Privacy and cookie settings” to the Google callback queue and applicable loaded TCF state. It does not grant permission, load a provider, or implement a US opt-out. Test actual regional message delivery, re-opening and withdrawal, blocked CMP, no-fill and failure paths. No unit until a reviewed provider integration resolves choices; no manual inference from the presence of a consent string. Keep a working visible privacy link independent of script availability.

## Reproduce and release

From the production-shaped ad-off build with verification, run `pnpm ads:prepare`. Optionally supply REVIEW_ADSENSE_SLOT. Run `pnpm ads:baseline /path/to/separate/synthetic/dist` against the checked .test simulation. Node 24 and project Chromium required. The evidence is in reports/ad-review. The CI rehearsal builds its own matched off and synthetic pair. Never use a rehearsal artifact for deployment.

The six comparisons use three fresh local Chromium loads per mode at each width, with network interception. Compare median LCP (≤2500 ms) and peak summed layout-shift entries (≤0.1 and increase ≤0.01). This is a conservative shift proxy, not field CLS. Simulated immediate acceptance and synthetic fill do not measure real Google payloads, latency, viewability or field INP. Measure actual provider behavior separately. Baseline.json includes manifest hashes and all 36 samples. Regenerate protected evidence using the same build environment.

Blocking work before serving: actual account approval, unit, seller and privacy confirmation, a reviewed Hostinger response-nonce implementation with fail-closed static fallback, provider loader and CMP integration, real-device network and performance qualification, and explicit release authorization. Retain the current ad-off pair for rollback. Follow docs/PRODUCTION_ADS_ROLLOUT.md. Do not weaken CSP or remove the synthetic-domain guard.

References: [Google CMP](https://support.google.com/adsense/answer/16918505), [privacy callbacks](https://developers.google.com/funding-choices/fc-api-docs), [responsive sizes](https://support.google.com/adsense/answer/9183363), [seller records](https://support.google.com/adsense/answer/12171612).
