# Release planning trial

Use five people who have never used Templates Studio. Give each a fresh browser profile on the same candidate. Do not show the editor or explain the controls first. Keep the answer key out of view. Use only synthetic data and record no identifying details.

## Participant card

> Your team freezes changes on March 1, 2027, for one day. Testing takes four days and release notes take six. Both start after the freeze and run in parallel. Count weekends. Show the earliest launch date and download an editable diagram.

## Observer instructions

1. Record the candidate revision, device class and browser. Open [the local catalogue](http://127.0.0.1:4381/templates/) on the test machine. Start timing when the task and page are both visible.
2. Let the participant choose any route. Do not coach, name the diagram type, or require a particular button. Stop timing on download. Record the first point of confusion, any intervention, or abandonment.
3. Reopen the downloaded source in a separate clean editor profile. Verify a one-day freeze starting March 1, four days of testing and six days of notes, both after the freeze. Weekends count. The launch must depend on **both** tasks and render on March 8, 2027. A picture or a fixed milestone without dependencies fails.
4. Count a pass only for a correct example and correct editable file, without help, in at most 120 seconds. Count timeouts, errors and abandonment as failures. Do not replace failed participants.

| Trial | Device and browser | Seconds | Route and first friction | File verified | Pass |
| ----- | ------------------ | ------- | ------------------------ | ------------- | ---- |
| 1     |                    |         |                          |               |      |
| 2     |                    |         |                          |               |      |
| 3     |                    |         |                          |               |      |
| 4     |                    |         |                          |               |      |
| 5     |                    |         |                          |               |      |

Record the outcome in [V3 verification](V3_VERIFICATION.md). The minimum is four passes out of five. Investigate all failures before expanding the forms. A changed workflow needs a fresh trial. Automated runs and team walkthroughs do not count. See [V3-14](V3_IMPLEMENTATION_PLAN.md#v3-14-test-the-tasks-and-the-interface) for later tasks.
