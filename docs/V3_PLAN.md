# Open Mermaid V3 product direction

Decision recorded on 2026-12-28. V3 is the planned Templates Studio release. This document describes the product, not a shipped version. The [V3 implementation plan](V3_IMPLEMENTATION_PLAN.md) contains the full work order and release checks.

## Start with the question the diagram should answer

Someone planning a release might ask, "If testing slips, when can we ship?" Knowing the word "Gantt" should not be a prerequisite. Someone who already knows the syntax should still be able to open the source in one action.

V3 builds on the [V2 example handoff](V2_IMPLEMENTATION_PLAN.md#v2-09-resolve-public-examples-into-editor-drafts). V2 opens the same example the visitor saw. V3 helps the visitor choose that example, adapt it to a task, and leave with editable Mermaid source.

The primary test is a first-time visitor who finds a suitable template, changes it, and exports a correct diagram without help in two minutes. This is a target. A faster flow that gives the wrong answer fails.

## Offer three starting points

The home page and the editor's template picker both lead to **Help me choose**, **Browse templates**, and **Search**. Keep the ordinary editor link and existing template links direct. Never put a wizard in front of a returning user's documents.

- **Help me choose** opens Diagram Finder for people who can describe the problem but do not know the diagram type.
- **Browse templates** shows collections and visual examples. Users can compare shapes before they commit to a format.
- **Search** accepts a task, a phrase, a diagram name, or a Mermaid directive. A search for "project timeline" should find the release plan as well as the Gantt starter.

The catalogue keeps search and **Help me choose** above the first row. Filters stay within reach without pushing the examples out of view. A card shows the actual diagram, a task title, the question it answers, difficulty, and whether guided changes are available. Show syntax maturity separately. A simple task can use experimental syntax.

Every template tile shows a small rendering of that template's own source. This applies to the catalogue, the editor picker, recommendations, collections, and saved lists. A generic diagram icon cannot substitute for the example. Offer a larger preview by keyboard and touch as well as pointer. Keep a text description available.

## Separate choosing from editing

### Diagram Finder

Finder asks about the reader's goal. It never asks for project names, diagram text, or company data. The first question is **What would you like to show?** Illustrated choices cover a process, interactions, a timeline, a hierarchy, data relationships, a journey, decisions, comparisons, and ideas. **I'm not sure** starts with examples.

Aim for two to four short questions. Stop sooner when another answer would not change the recommendation. Keep **Back**, **Skip**, **Show matches**, and **Browse all** available. Preserve the visitor's previous search and filters on exit.

For example, someone selects **How systems interact**, then **A user signs in**. Finder asks, **What should the reader understand?** The answer changes which diagram leads:

| Reader's question                 | First choice          | Why                                                                |
| --------------------------------- | --------------------- | ------------------------------------------------------------------ |
| Who sends each message, and when? | Sign-in sequence      | Follow the browser, application, and identity provider in order.   |
| What happens if a check fails?    | Sign-in decision flow | Compare rejection, retry, and recovery paths.                      |
| Which systems participate?        | Sign-in architecture  | See the boundaries between components without the message history. |
| When does access end?             | Session lifecycle     | Follow expiration, renewal, and sign-out as state changes.         |

Show one recommendation and up to two useful alternatives. Each includes its own preview, a reason, and a tradeoff. Let people compare without creating documents. When the answers do not distinguish a winner, label the group **Good starting points**. Never present a guess as a confident match.

### Guided customization

**Customize visually** opens an optional form in the editor. **Open in editor** goes straight to the example source. Only templates with a tested form offer both actions. A starter remains useful without a form.

On a wide screen, put the form beside the live diagram. On a narrow screen, switch between **Customize** and **Preview** without losing inputs. Show the standard **Source** and **Preview** controls when the user enters the full editor. Preserve zoom, fit, and keyboard access. Use the [existing visual system](DESIGN.md).

Start with realistic defaults and a short set of meaningful choices. For sign-in, offer application and provider labels, a second factor, and a failure branch. For a release, offer a freeze date, task durations, and a calendar choice. Never ask for credentials. Show what changed and explain only what the template can establish.

For the [release example](../src/data/templates.ts), a one-day freeze starts on March 1, 2027. Tests and notes both start on March 2. Launch waits for both. These outcomes use calendar days:

| Tests  | Notes  | Earliest launch | What the reader learns                          |
| ------ | ------ | --------------- | ----------------------------------------------- |
| 4 days | 2 days | March 6         | Tests finish last. March 6 is a Saturday.       |
| 4 days | 3 days | March 6         | One extra day of writing does not delay launch. |
| 4 days | 6 days | March 8         | Notes now determine the date.                   |

The user can reset the form, cancel without creating a document, or open the result as a new local document. The source becomes authoritative. V3 does not attempt to reconstruct form fields from arbitrary Mermaid. Returning to a form can produce another copy but can never overwrite manual edits. The exported `.mmd` needs no Open Mermaid metadata.

## Make each template worth keeping

Begin with 20 guided templates, including improvements to the existing recipes. Grow the complete catalogue to 100 distinct templates. Expand toward 150 to 200 only when each addition answers a different question. Count maintained templates, not field combinations, alternate titles, color themes, or translations. Keep syntax starters for every supported family.

Group related tasks into collections. A release collection can link a schedule, a release gate, and a rollback decision. These answer different questions about the same project. Give each example visible source, an accessible description, a worked change with its expected result, common mistakes, and links to related tasks. A guide teaches a broader skill across examples. Avoid repeating the template page as a guide.

Support favorites and recently used templates on the editor origin. Keep the public catalogue independent of personal history. Distinguish **Recently added** from **Recently used**. Show **Popular** only when the existing aggregate data supports it. Popularity must not decide which diagram fits a task.

## Use local rules and reviewed examples

V3 requires no AI backend. It also uses no browser model, embedding service, AI SDK, API key, or hosted search. Editors curate task names, synonyms, contrasts, field constraints, and examples in the repository. The browser matches those terms, ranks candidates, and chooses the next question. A versioned generator turns validated fields into Mermaid source. The same inputs and released definitions produce the same result.

This choice limits the product to known tasks and tested variations. Finder cannot interpret arbitrary requirements or promise a custom design for an unknown problem. When coverage ends, it offers a related starter, the full catalogue, or the source editor. No hidden AI fallback or funding decision is required.

Keep public pages static, searchable, and useful without JavaScript. Load Finder on demand. Only the editor origin handles user fields and source. Keep Mermaid in the sandboxed renderer. No account, new server endpoint, or change to Hostinger is required for discovery or customization.

V3 does not expand the [advertising inventory](../src/lib/advertising/contracts.ts). Keep ads out of Finder, comparison, customization, and the editor. The optional [aggregate counts](AGGREGATE_TELEMETRY.md) remain separate. No wizard answers, field values, or search terms become telemetry.

## Decide whether V3 works

Judge correctness before speed. Test whether people choose the right diagram, recognize why it fits, change it safely, and export an accurate result. Compare the guided path with direct search on matched tasks. Keep both paths even if one wins on average.

Require real task trials before claiming that beginners finish in two minutes. Require comparable evidence before claiming an advantage over other providers. Preserve the [performance budgets](PERFORMANCE_MEASUREMENT.md), [accessibility checks](ACCESSIBILITY.md), and [origin boundaries](ARCHITECTURE.md) through every content batch.
