# V3.1 · production monitoring and advertising readiness

Operational update, 2027-01-01 UTC. The public application and editor remain on V3.0.0-rc.1. Advertising is **disabled**, not authorized for launch. No provider code, serving permit, account change, consent publication or editor update was deployed.

## Integrated run

1. **Freeze the control.** Use the last verified deployment receipt, not a fresh build with the same version string. Application revision `c0a6d0b`, Hostinger inventory `6831d1272cef0a261ee0702da40518025d1472943e2e408b91c2cd5a673fea5c`, manifest `066c4397e9dfd12cb13fafb9b65db1bba209ed100b48d1cb5471c65677c032cb`. Keep the original rollback pair. The owner-approved public [seller file](../ops/hostinger/ads.txt) is a subsequent addition, not part of that receipt. Verified plain text on the apex and absent on the editor.
2. **Rehearse locally.** Follow [Hostinger stripes](HOSTINGER_STRIPES.md) for the reviewed manual display unit. Use the same package for control and candidate. Verifier revision `538867a`, candidate `4c8b10b92cee241b6d71cc95b59afa71b5b1021f100ef38a22bdbbd87313100d`. Reject unmatched receipts, stale evidence, changed files and interrupted runs. No provider network access in the rehearsal.
3. **Verify the application and operations separately.** Run unit, operations, CI configuration, PHP health/usage, dependency checks, desktop browser workflows and Apache packaging checks. Use a clean checkout for [evidence export](OPERATIONS.md#advertising-readiness) with the frozen dist and matching deployment records. Do not relabel prior Lighthouse or image scans as fresh runs.
4. **Publish within scope.** Only the seller line on the public site, the reviewed protected health probe, console and evidence on ops, and one 15-minute Hostinger job. Verify remote files, authentication before and after transfer, and scheduler output. Preserve the dashboard password. No email alerts or ad activation controls.
5. **Confirm as operator.** Sign in to [Operations](https://ops.openmermaid.org/), refresh Overview and check the scheduled timestamp. In Advertising verify Disabled, the matching digest prefix, 19 scenarios, 44 restored routes and six performance rows. If degraded, review current incidents and refresh stale evidence. Ready for review is not approval. Active describes sampled markup, not impressions. Emergency stop requires immediate [operator action](HOSTINGER_STRIPES.md#emergency-stop-and-rollback).

## Evidence and limits

- 714 unit tests, 23 operations tests and PHP checks passed. Browser workflow subset: 144 passed and 15 skipped across Chromium, Firefox and WebKit. The separate console workflow passed on all three. Packaging passed on local Apache with render, reload, exports and legacy share. Production dependency audit reported zero findings. All 130 production versions matched the existing SBOM.
- 19 synthetic scenarios passed, including blocked scripts, no fill, provider error, missing decisions, GPC, width limits and withdrawal during the final permit check. Nonce checks and byte-identical rollback passed for all 44 routes.
- 36 fresh local loads: two pages × three widths × three runs × two modes. Median LCP ranges: 160–316 ms control, 144–376 ms simulation. Maximum summed layout shift was below 0.003 in both. Limits: 2,500 ms median LCP, 0.1 maximum shift and 0.01 maximum increase. These are not field vitals or real provider costs.
- Hostinger reported healthy. The protected files challenged anonymous users; the two private test origins also returned 401. The locally exercised console is not a signed-in hosted acceptance test. No claim of provider approval, full release qualification, continuous uptime or hosted overlay compatibility.

## Separate gates before serving

- Verify AdSense site approval, seller recognition and Auto ads off in the account. Keep offerwalls and recovery disabled. Approve the privacy change, actual partners and both regional messages before publishing. Do not infer approvals from a checklist, uploaded file or crawler response.
- With separate permission, test the hosting behavior only on the [two protected origins](HOSTINGER.md#local-qualification) using an inert fixture, no real unit or production permit. Keep authentication and noindex. Check nonce uniqueness across GETs, matching CSP, no shared caching, direct handler denial, HEAD consistency, missing permit, expired release, cleanup and rollback. Do not weaken the production hostname guard. If Hostinger cannot support isolation, stop.
- Obtain explicit authorization for any controlled live test. Verify consent, refusal, re-opening, withdrawal, US opt-out, GPC, unavailable CMP, cookies and network behavior by region. Confirm no provider contact on the editor, renderer, indexes, tools or ops. Check actual fill/no-fill geometry and performance separately, then rehearse emergency removal. Do not simulate real impressions, click ads or assume provider callbacks from fixtures.
- Require a distinct owner decision before general serving. Rehearse again after seven days or any input change, including a changed privacy page. Import only [aggregate reports](ADS_REVIEW.md), not visitor records. Stop on unexpected placements, stale permissions, failed isolation or budget regression.

## Proposed privacy section for review only

Not live copy. Replace the current advertising section only once actual behavior, consent links, recipients, retention and applicable disclosures have been reviewed. Update the effective date with the release.

> Selected guide and template pages use Google AdSense. The editor and diagram renderer do not include our advertising integration. Google and its partners may receive your IP address, browser and device details, page address, consent choices and ad interactions. They may use cookies or similar technologies to deliver and measure ads, prevent fraud and, where permitted, personalize ads. Consent tools may contact Google before an ad is requested.
>
> Where available, use Privacy and cookie settings or the US state opt-out link to review or change your choices. Sharing template counts is separate from advertising consent. You can use the editor without agreeing to personalized advertising. See [how Google uses data](https://policies.google.com/technologies/partner-sites) and [My Ad Center](https://myadcenter.google.com/). For questions contact Wise Media LLC at info@wise-media.info.
