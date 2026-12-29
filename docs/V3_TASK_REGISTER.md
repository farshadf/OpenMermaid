# V3 guided task register

The [implementation plan](V3_IMPLEMENTATION_PLAN.md#v3-11-commission-four-batches-of-five) defines the batches. This register records why each task belongs, how to disprove an incorrect result, and what still needs review. It does not add entries to the site.

## Inventory

At `e21534b` the local build contains 34 syntax starters and 10 guided recipes. Batches C and D would bring the total to 54 entries, including 20 guided recipes. A form, alias, or variation does not add an entry.

The authoring records in [template tasks](../src/data/template-tasks.ts) and [templates](../src/data/templates.ts) identify each starter, its guide, and its related alternatives. The proposed IDs below do not reserve URLs. Use the [trial protocol](V3_PILOT.md) for participant evidence.

## A. Release and operations

| Task                     | Reader question and distinction                                                               | Guide                | Example and counterexample                                                                                                     |
| ------------------------ | --------------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `release-gantt-recipe`   | When can we launch? Unlike a milestone list, this schedule computes the date from two checks. | Release dependencies | A March 1 freeze followed by four days of tests and six of notes gives March 8. Three days of notes give March 6, not March 5. |
| `release-gate-recipe`    | Is this candidate eligible to ship? The schedule cannot answer that.                          | Choosing a diagram   | Passing checks allow promotion. A blocked build must return for another check. A direct path to production fails.              |
| `incident-triage-recipe` | Who handles the first response? A cause diagram cannot assign an owner.                       | Flowcharts           | High impact pages the lead. An unconfirmed alert closes without paging anyone.                                                 |
| `api-retry-recipe`       | When does the client stop retrying? The sequence starter has no retry policy.                 | Sequence diagrams    | Two retries allow three requests. Success on the second request must skip the third. The loop exits on success.                |
| `order-schema-recipe`    | Can this order contain the same product twice? The generic ER starter lacks line identity.    | Choosing a diagram   | A separate line number permits repeats. An order and product key alone must reject two separate lines for that pair.           |

## B. Sign-in and sessions

| Task                   | Reader question and distinction                                                                                   | Guide                                   | Example and counterexample                                                                                                        |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `oauth-code-recipe`    | Which participant exchanges the code? A sign-in decision tree cannot show who sends the token.                    | Sequence diagrams                       | The web app exchanges the code. A denial returns without an exchange. The current source covers success only.                     |
| `sign-in-sequence`     | In what order does each participant respond? Unlike OAuth, this shows the user challenge.                         | Sign-in messages or decisions, proposed | The second factor precedes session creation. A rejected challenge ends without a session.                                         |
| `sign-in-decisions`    | When should the user retry or recover? Unlike a sequence, this traces a policy.                                   | Sign-in messages or decisions, proposed | With two attempts, the first failure permits retry. The second failure leads to recovery, never access.                           |
| `sign-in-architecture` | Which components communicate across the trust boundary? The message sequence does not define component placement. | Choosing a diagram                      | Place the external provider outside the application boundary. The layout must not imply that the provider is part of the gateway. |
| `session-lifecycle`    | Which events end a session? A successful sign-in does not answer that.                                            | Choosing a diagram                      | Renewal before expiry keeps the session active. Renewal after sign-out cannot reactivate it without a new sign-in.                |

## C. Business decisions and experience

| Task                  | Reader question and distinction                                                                   | Guide                         | Example and counterexample                                                                                        |
| --------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `purchase-approval`   | Who must approve this amount? Unlike the release gate, the branch depends on a numeric threshold. | Approval thresholds, proposed | If a second approval starts at 500, 499 bypasses it. Both 500 and 501 require it.                                 |
| `employee-onboarding` | When can someone start work? The team chart shows supervisors, not prerequisites.                 | Release dependencies          | Equipment and paperwork may run together. Finishing equipment early must not bypass paperwork.                    |
| `support-routing`     | Which team receives this ticket? Incident triage assigns severity, not product queues.            | Flowcharts                    | Billing reaches accounts. An unknown topic reaches the staffed fallback, not an unlabeled endpoint.               |
| `refund-decision`     | Is this request still eligible? Unlike a spending threshold, the rule uses dates and exclusions.  | Approval thresholds, proposed | With March 14 as the inclusive cutoff, March 14 passes and March 15 fails. An excluded item fails on either date. |
| `customer-journey`    | At which stage does the experience deteriorate? Ticket routing does not show sentiment.           | Choosing a diagram            | Scores of 4, 2, and 5 put the low point at stage two. Changing the score must not reorder the stages.             |

## D. Delivery, data, and planning

| Task                  | Reader question and distinction                                                                                   | Guide                                | Example and counterexample                                                                             |
| --------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `deployment-pipeline` | Where does the artifact go after each test? The release gate tracks one decision, not environments.               | Flowcharts                           | A passed staging test allows promotion. A failed test stops the same artifact before production.       |
| `rollback-decision`   | Who restores service and verifies recovery? A release gate shows rollback as a state, not the recovery procedure. | Flowcharts                           | A successful restore still needs verification. Failed verification must escalate to an owner.          |
| `data-import`         | Where do rejected records go? An ER diagram describes stored relationships, not routing.                          | Flowcharts                           | Valid rows reach the destination. An invalid row enters review with no direct path to accepted output. |
| `team-structure`      | Who reports to whom? A swimlane describes work rather than reporting lines.                                       | Choosing a diagram                   | Two people can share one manager. A manager cannot report through either person back to themselves.    |
| `project-milestones`  | Which events happen on these dates? Unlike a dependency schedule, dates stand independently.                      | Milestones or dependencies, proposed | Sort events by date. Moving one event must not shift unrelated dates.                                  |

## Review decisions

No maintainer or human reviewer has accepted a batch. The collection names above are editorial groups, not public filter IDs. Record a separate row for each task if a batch has different owners or outcomes. Before accepting an entry, record its guide, visual checks, semantic counterexample, and exact revision.

| Scope             | Maintainer | Review date | Outcome                                                                   |
| ----------------- | ---------- | ----------- | ------------------------------------------------------------------------- |
| Release schedule  | Unassigned | Pending     | Owner accepted continuation. Participant counts and timings not supplied. |
| Remaining A tasks | Unassigned | Pending     | Implemented in `05db92e`. Human review pending.                           |
| B                 | Unassigned | Pending     | Implemented in `e21534b`. Human review pending.                           |
| C                 | Unassigned | Pending     | Five proposals.                                                           |
| D                 | Unassigned | Pending     | Five proposals.                                                           |
