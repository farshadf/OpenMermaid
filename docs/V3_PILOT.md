# Templates Studio task trials

Use five people who have never used Templates Studio **per task** (15 different people for all three cards). Give each a fresh browser profile on the same candidate. Do not show the editor or explain the controls first. Keep the answer key out of view. Use only synthetic data and record no identifying details.

Before the first session, run `pnpm test:artifact` in the built checkout. Record `git rev-parse HEAD` and `sha256sum dist/openmermaid-artifact-manifest.json`. Serve that directory with `pnpm preview --host 127.0.0.1 --port 4381`. If a preview is already running, compare its manifest digest with the local one before using it. Do not rebuild or switch versions during a trial.

### Operator preflight

Before participants arrive, run `pnpm exec playwright test tests/e2e/studio-trial-files.spec.ts` against the built candidate. The default Playwright configuration uses port 4321, so verify any existing server on that port first. The test searches for each task, changes the fields, inspects the actual download and reopens it in a fresh browser context. A passing run checks the file workflow only. Keep these scripted steps and results separate from participant instructions and scores.

## Participant cards

Give each participant just one task. Use five first-time participants per task. The first card is the release pilot; the other two test different decisions. Do not combine their results.

### Release date

> Your team freezes changes on March 1, 2027, for one day. Testing takes four days and release notes take six. Both start after the freeze and run in parallel. Count weekends. Show the earliest launch date and download an editable diagram.

### Failed sign-in

> A person gets three chances to sign in, counting the first try. A successful check lets them in. After the third failure, deny access and offer account recovery. Show what happens after each outcome and download an editable diagram.

### Spending approval

> A manager must approve every purchase. Starting at 750, Finance must also agree. Make an editable diagram for a purchase of exactly 750. Show how a refusal by either reviewer stops the order. Download the file.

## Observer instructions

1. Record the candidate revision, device class and browser. Open [the local catalogue](http://127.0.0.1:4381/templates/) on the test machine. Start timing when the task and page are both visible.
2. Let the participant choose any route. Do not coach, name the diagram type, or require a particular button. Stop timing on download. Record the first point of confusion, any intervention, or abandonment.
3. Reopen the downloaded source in a separate clean editor profile. Check the relevant answer below. A picture alone fails.
4. Count a pass only for a correct example and correct editable file, without help, in at most 120 seconds. Count timeouts, errors and abandonment as failures. Do not replace failed participants.

### Answer key (observer only)

- Release: both tasks follow a one-day freeze starting March 1. Testing lasts four days and notes six. With weekends counted, launch waits on **both** and renders on March 8, 2027. A fixed date without dependencies fails.
- Sign-in: trace three consecutive failures. The first two return to the check. The third denies access and offers recovery. Recovery must not grant access. Success on any permitted attempt does.
- Spending: the amount and threshold are both 750. Trace the manager and Finance approvals at 750 and 751. At 749 the manager alone can approve. Neither refusal reaches approval.

Copy this blank table for each task and revision. For a separate route comparison, assign fresh participants to Finder or browse/search, alternating which route runs first. Keep the task, device and time limit matched. Do not count assigned-route comparisons toward unaided discovery.

| Trial | Device and browser | Seconds | Route and first friction | File verified | Pass |
| ----- | ------------------ | ------- | ------------------------ | ------------- | ---- |
| 1     |                    |         |                          |               |      |
| 2     |                    |         |                          |               |      |
| 3     |                    |         |                          |               |      |
| 4     |                    |         |                          |               |      |
| 5     |                    |         |                          |               |      |

Record the outcome in [V3 verification](V3_VERIFICATION.md). The minimum is four passes out of five. Investigate all failures before expanding the forms. A changed workflow needs a fresh trial. Automated runs and team walkthroughs do not count. See [V3-14](V3_IMPLEMENTATION_PLAN.md#v3-14-test-the-tasks-and-the-interface) for later tasks.
