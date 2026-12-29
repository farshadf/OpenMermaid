export interface GuideSection {
  heading: string;
  paragraphs: readonly string[];
  bullets?: readonly string[];
}

export interface DiagramGuide {
  slug: string;
  title: string;
  description: string;
  readingMinutes: number;
  source: string;
  sourceDescription: string;
  visualKind: 'flow' | 'sequence' | 'chart' | 'structure';
  sections: readonly GuideSection[];
  commonErrors: readonly string[];
  relatedTemplates: readonly string[];
  updatedAt: string;
}

export const guides: readonly DiagramGuide[] = [
  {
    slug: 'mermaid-basics',
    title: 'Mermaid basics: from text to diagram',
    description:
      'Learn the small set of habits that make Mermaid diagrams easy to write and maintain.',
    readingMinutes: 6,
    source: `flowchart TD
  Idea[Write the idea] --> Syntax[Choose a diagram type]
  Syntax --> Preview[Check the preview]
  Preview --> Valid{Looks right?}
  Valid -->|No| Syntax
  Valid -->|Yes| Export[Share or export]`,
    sourceDescription: 'A beginner workflow from an idea to a checked export.',
    visualKind: 'flow',
    sections: [
      {
        heading: 'Start with the relationship you need to explain',
        paragraphs: [
          'Mermaid turns a plain-text description into a diagram. The first line selects a diagram grammar, such as flowchart, sequenceDiagram, or classDiagram. The lines that follow describe nodes, messages, or data for that grammar.',
          'Write the smallest useful diagram first. Add one relationship at a time and let the live validator identify the line that needs attention. Short IDs and clear visible labels make later edits easier.',
        ],
      },
      {
        heading: 'Keep source readable',
        paragraphs: [
          'Whitespace and indentation do not mean the same thing in every grammar, but consistent formatting helps people review the source. Use one concept per line, stable IDs, and comments for decisions that are not obvious from the visual.',
        ],
        bullets: [
          'Give every concept a unique, durable ID.',
          'Quote labels that contain punctuation or grammar characters.',
          'Prefer several focused diagrams over one dense canvas.',
          'Add accTitle and accDescr metadata when the grammar supports it.',
        ],
      },
      {
        heading: 'Validation and preview are separate checks',
        paragraphs: [
          'Valid syntax can still produce a diagram that is hard to understand. After the parser accepts the source, check reading order, contrast, labels, and whether the diagram still works at narrow widths. Preserve the source because it is often more accessible than the generated graphic.',
        ],
      },
    ],
    commonErrors: [
      'Starting with an unsupported or misspelled diagram declaration.',
      'Using the same ID for unrelated concepts.',
      'Pasting Markdown fences into an editor that expects only Mermaid source.',
    ],
    relatedTemplates: ['flowchart-starter', 'sequence-starter', 'class-starter'],
    updatedAt: '2026-07-21',
  },
  {
    slug: 'flowcharts',
    title: 'Build clear Mermaid flowcharts',
    description:
      'Choose direction, shapes, labels, and branches that remain understandable as a process grows.',
    readingMinutes: 7,
    source: `flowchart LR
  Report[Issue reported] --> Reproduce{Can reproduce?}
  Reproduce -->|No| Ask[Request details]
  Ask --> Report
  Reproduce -->|Yes| Fix[Implement fix]
  Fix --> Verify{Tests pass?}
  Verify -->|No| Fix
  Verify -->|Yes| Close([Close issue])`,
    sourceDescription: 'An issue-resolution flow with labeled decisions and bounded loops.',
    visualKind: 'flow',
    sections: [
      {
        heading: 'Pick a direction that matches the story',
        paragraphs: [
          'Top-to-bottom layouts work well for procedures and narrow screens. Left-to-right layouts fit compact pipelines and timelines. Direction is a reading-order decision, not decoration, so choose it before a graph becomes crowded.',
        ],
      },
      {
        heading: 'Use shapes consistently',
        paragraphs: [
          'A rectangle can represent an action, a diamond a decision, and a rounded terminal a start or end. Consistency lets readers scan the diagram without decoding every node from scratch.',
        ],
        bullets: [
          'Label decision edges with the answer or condition.',
          'Keep node text short and put supporting detail in nearby prose.',
          'Break cross-cutting processes into linked diagrams.',
        ],
      },
      {
        heading: 'Control complexity',
        paragraphs: [
          'If many edges cross or a node has several unrelated responsibilities, split the flow by stage. Subgraphs can clarify real boundaries, but too many nested boxes add noise. Test the result at the size where it will actually be read.',
        ],
      },
    ],
    commonErrors: [
      'An unlabeled decision branch forces readers to guess what each path means.',
      'IDs that contain spaces or grammar characters can be parsed differently than expected.',
      'Click directives are intentionally constrained by strict security settings.',
    ],
    relatedTemplates: ['flowchart-starter', 'state-starter', 'gitgraph-starter'],
    updatedAt: '2026-07-21',
  },
  {
    slug: 'sequence-diagrams',
    title: 'Explain interactions with sequence diagrams',
    description: 'Make actors, calls, responses, loops, and alternatives easy to follow.',
    readingMinutes: 7,
    source: `sequenceDiagram
  autonumber
  actor Author
  participant Editor
  participant Renderer
  Author->>Editor: Change source
  Editor->>Renderer: Render revision 8
  alt Valid source
    Renderer-->>Editor: Sanitized preview
    Editor-->>Author: Show revision 8
  else Syntax error
    Renderer-->>Editor: Diagnostic
    Editor-->>Author: Keep last valid preview
  end`,
    sourceDescription:
      'The editor handles valid and invalid renderer responses without losing the last preview.',
    visualKind: 'sequence',
    sections: [
      {
        heading: 'Name participants for the reader',
        paragraphs: [
          'Declare participants in the order that supports a natural left-to-right conversation. Aliases let you keep a compact source ID while showing a clear display name. Use actor when a person or external role is meaningfully different from a system participant.',
        ],
      },
      {
        heading: 'Separate calls from responses',
        paragraphs: [
          'Solid and dotted arrows can distinguish requests from responses. This convention is useful only when you apply it consistently. Autonumber can make a busy interaction easier to discuss in prose and reviews.',
        ],
      },
      {
        heading: 'Use control blocks with restraint',
        paragraphs: [
          'alt, opt, loop, and par blocks explain meaningful control flow. Give each branch a specific condition and keep nesting shallow. When state becomes more important than message order, a state diagram may communicate the idea better.',
        ],
      },
    ],
    commonErrors: [
      'A message targets a participant ID that was never declared.',
      'An alt, loop, or critical block is missing its closing end.',
      'Long message labels make lifelines too wide on mobile screens.',
    ],
    relatedTemplates: ['sequence-starter', 'state-starter', 'flowchart-starter'],
    updatedAt: '2026-07-21',
  },
  {
    slug: 'choosing-a-diagram',
    title: 'Choose the right Mermaid diagram',
    description: 'Match the question you are answering to a diagram grammar before writing syntax.',
    readingMinutes: 8,
    source: `flowchart TD
  Question{What matters most?}
  Question -->|Order of messages| Sequence[Sequence diagram]
  Question -->|Process or decision| Flow[Flowchart]
  Question -->|Lifecycle| State[State diagram]
  Question -->|Data relationships| ER[ER diagram]
  Question -->|Values over an axis| XY[XY chart]`,
    sourceDescription: 'A decision tree matching five common questions to diagram types.',
    visualKind: 'flow',
    sections: [
      {
        heading: 'Begin with the reader’s question',
        paragraphs: [
          'A good diagram removes uncertainty about one kind of relationship. Processes need paths, conversations need time order, domain models need structure, and measurements need honest scales. Selecting a grammar by appearance alone usually creates extra explanation work.',
        ],
      },
      {
        heading: 'A practical matching guide',
        paragraphs: ['Use the narrowest diagram type that expresses the important relationship.'],
        bullets: [
          'Flowchart: decisions, procedures, and dependency paths.',
          'Sequence: messages and ownership over time.',
          'State: valid lifecycle transitions.',
          'Class or ER: structure and relationships.',
          'Gantt or timeline: scheduled work or milestones.',
          'XY, pie, radar, Sankey, or treemap: quantitative comparisons with appropriate scales.',
        ],
      },
      {
        heading: 'Treat upstream maturity as a maintenance signal',
        paragraphs: [
          'Mermaid labels some grammars beta or experimental. Open Mermaid makes those labels visible because syntax and output can change between pinned Mermaid releases. Keep source under version control and revalidate experimental diagrams before upgrading Mermaid.',
        ],
      },
    ],
    commonErrors: [
      'Using a timeline when exact duration and dependencies require a Gantt chart.',
      'Using a pie chart for values that are not parts of one whole.',
      'Forcing a dense system model into a flowchart when a structural grammar would be clearer.',
    ],
    relatedTemplates: ['flowchart-starter', 'sequence-starter', 'er-starter', 'xychart-starter'],
    updatedAt: '2026-07-21',
  },
  {
    slug: 'accessible-diagrams',
    title: 'Make Mermaid diagrams more accessible',
    description: 'Pair a readable source and text explanation with a carefully labeled visual.',
    readingMinutes: 8,
    source: `flowchart LR
  Source[Readable source text] --> Title[Meaningful title]
  Title --> Description[Concise description]
  Description --> Visual[Checked visual output]
  Visual --> Context[Supporting prose]`,
    sourceDescription:
      'Accessible publishing combines source, title, description, visual output, and prose.',
    visualKind: 'flow',
    sections: [
      {
        heading: 'A generated graphic is not automatically accessible',
        paragraphs: [
          'Mermaid can add accessible title and description metadata, but authors still decide whether wording, order, color, density, and surrounding context work for their audience. Open Mermaid preserves source and prompts for accTitle and accDescr; it cannot guarantee arbitrary user-authored diagrams meet an accessibility standard.',
        ],
      },
      {
        heading: 'Provide an equivalent route to the information',
        paragraphs: [
          'Keep the source available when publishing and add a short prose explanation of the conclusion the diagram supports. For complex data, a table or ordered list may be a better equivalent than a long image description.',
        ],
        bullets: [
          'Use a unique, meaningful diagram title.',
          'Describe the purpose and conclusion, not every decorative detail.',
          'Do not rely on color alone for status or direction.',
          'Check zoom, forced colors, narrow layouts, and keyboard reading order.',
        ],
      },
      {
        heading: 'Test the exported context',
        paragraphs: [
          'An SVG embedded in a web page behaves differently from a PNG pasted into a document. Check the final publishing surface, preserve sufficient contrast against its background, and keep a text alternative next to raster exports.',
        ],
      },
    ],
    commonErrors: [
      'Claiming conformance based only on an automated scan.',
      'Using generic alternative text such as “diagram” without its purpose.',
      'Removing the source and explanation after exporting a raster image.',
    ],
    relatedTemplates: ['flowchart-starter', 'journey-starter', 'sequence-starter'],
    updatedAt: '2026-07-21',
  },
  {
    slug: 'privacy-first-sharing',
    title: 'Share Mermaid source with privacy in mind',
    description: 'Understand what an Open Mermaid fragment link contains before you copy it.',
    readingMinutes: 6,
    source: `flowchart LR
  Source[Diagram source] --> Compress[Compress locally]
  Compress --> Fragment[URL fragment]
  Fragment --> Recipient[Recipient opens link]
  Recipient --> Decode[Decode locally]`,
    sourceDescription:
      'Diagram source is compressed into a fragment and decoded in the recipient’s browser.',
    visualKind: 'flow',
    sections: [
      {
        heading: 'A fragment avoids one network path, not every exposure',
        paragraphs: [
          'Open Mermaid snapshot links put compressed diagram data after the # character. Browsers normally omit that fragment from the HTTP request, so a static host does not need the source to deliver the page. The link is still readable data, not encryption.',
        ],
      },
      {
        heading: 'Treat the entire link like the document',
        paragraphs: [
          'Recipients, browser history, clipboard utilities, password managers, screenshots, screen sharing, extensions, and any application where you paste the link may see the fragment. Do not use fragment sharing for secrets or regulated content unless your own policy explicitly allows it.',
        ],
        bullets: [
          'Review the source before creating a snapshot.',
          'Remove credentials, tokens, personal data, and confidential names.',
          'Prefer a local .mmd file and an approved secure channel for sensitive material.',
          'Remember that an immutable snapshot does not update when the local document changes.',
        ],
      },
      {
        heading: 'Local is the default boundary',
        paragraphs: [
          'The standalone application stores documents in the browser. Diagram content leaves the local workspace only when the user explicitly shares, exports, copies, uploads, or pastes it somewhere else. A deployment may separately offer opt-in aggregate template-use reporting, but that report contains only an allowlisted template identifier and never the diagram or document metadata.',
        ],
      },
    ],
    commonErrors: [
      'Describing a compressed fragment as encrypted.',
      'Assuming deleting local history invalidates copies already sent to other people.',
      'Sharing a link through a service without considering that service’s retention policy.',
    ],
    relatedTemplates: ['requirement-starter', 'architecture-starter', 'flowchart-starter'],
    updatedAt: '2026-07-21',
  },
  {
    slug: 'exporting-diagrams',
    title: 'Choose SVG or PNG for a Mermaid export',
    description: 'Select a format, scale, and background that fit the destination.',
    readingMinutes: 6,
    source: `flowchart TD
  Need{Where will it go?}
  Need -->|Web or design tool| SVG[Export sanitized SVG]
  Need -->|Document or chat| PNG[Export PNG]
  PNG --> Scale{Need more pixels?}
  Scale -->|Normal| One[1x]
  Scale -->|High density| Two[2x or 3x]`,
    sourceDescription: 'A decision flow for selecting SVG or a scaled PNG.',
    visualKind: 'flow',
    sections: [
      {
        heading: 'Prefer SVG when the destination supports it',
        paragraphs: [
          'SVG remains crisp at different sizes and keeps text as vector content. Open Mermaid exports only its sanitized renderer output. Some publishing systems rewrite or rasterize SVG, so verify the actual destination rather than assuming every viewer behaves the same.',
        ],
      },
      {
        heading: 'Use PNG for broad compatibility',
        paragraphs: [
          'PNG is a fixed-size raster image. Choose 1x for ordinary screen use and 2x or 3x when a high-density display or larger placement needs more pixels. Higher scale increases memory use and file size; it does not add information to a dense source diagram.',
        ],
        bullets: [
          'Transparent backgrounds work when the destination provides reliable contrast.',
          'Use an explicit light or dark background for presentations and documents.',
          'Keep a source .mmd file so the diagram remains editable.',
          'Check labels at the final displayed size.',
        ],
      },
      {
        heading: 'Export is a deliberate data action',
        paragraphs: [
          'Downloaded source and images leave browser-managed storage and follow the security and backup rules of the destination device. Review file names and diagram content before sending either format to another service.',
        ],
      },
    ],
    commonErrors: [
      'Using a transparent background when text loses contrast on the destination.',
      'Assuming a 3x PNG makes small source labels easier to understand at the same display size.',
      'Discarding the editable source after exporting an image.',
    ],
    relatedTemplates: ['flowchart-starter', 'radar-starter', 'sequence-starter'],
    updatedAt: '2026-07-21',
  },
  {
    slug: 'troubleshoot-mermaid',
    title: 'Fix Mermaid pasted from Markdown or a chat',
    description:
      'Separate a Markdown wrapper from a syntax error, then repair a broken label without rewriting the diagram.',
    readingMinutes: 3,
    source: `flowchart LR
  accTitle: Repair a pasted diagram
  accDescr: Extract one diagram, check it and correct its labels until it renders.
  A["Extract one block"] --> B{"Valid syntax?"}
  B -->|No| C["Check labels (and quotes)"]
  C --> B
  B -->|Yes| D["Review the result"]`,
    sourceDescription:
      'Start with a single block. If validation fails, check the labels and try again. Review the meaning of the finished diagram.',
    visualKind: 'flow',
    sections: [
      {
        heading: 'Keep a copy and isolate one diagram',
        paragraphs: [
          'A chat reply may include notes, a line beginning with three backticks and the word mermaid, the actual source, and another line of backticks. The backticks belong to Markdown. Keep the diagram between those lines, starting with its declaration or its original frontmatter.',
          'Use the source cleaner to review a proposed extraction. If there are several examples, choose one complete block yourself. Preserve the original until you have compared the labels, arrows and comments.',
        ],
      },
      {
        heading: 'Test one label at a time',
        paragraphs: [
          'Try the example and remove the closing quote after “(and quotes)” on line five. Look at the reported line and the one before it. A parser may stop only when it reaches the next arrow. Restore the quote or undo the edit and check that the loop returns to the decision.',
          'For a flowchart label such as C[Check labels (and quotes)], put straight double quotes around the label inside the square brackets. Do not replace punctuation throughout the file. Parentheses outside a label may define a node shape.',
        ],
      },
      {
        heading: 'Check meaning after cleanup',
        paragraphs: [
          'Compare both outcomes of the decision against the original. A diagram with the Yes and No branches reversed can still pass validation. Update accTitle and accDescr when the outcome changes, and keep a text explanation beside the published image.',
        ],
      },
    ],
    commonErrors: [
      'A decorative arrow such as → is not the flowchart connector -->. Change the connector only, not arrows in label text.',
      'Two declarations usually indicate two examples. Open them separately instead of deleting the second declaration.',
      'A tool may emit syntax from a different Mermaid release. Compare the first line with a supported starter before changing labels.',
    ],
    relatedTemplates: ['flowchart-starter', 'incident-triage-recipe', 'info-starter'],
    updatedAt: '2026-12-28',
  },
  {
    slug: 'release-dependencies',
    title: 'Which task controls a release date?',
    description:
      'Use a Mermaid Gantt chart to test a delay. See why two short tasks can hold up a release even when testing takes longer than either one.',
    readingMinutes: 3,
    source: `gantt
  title June release
  accTitle: June release dependencies
  accDescr: Testing runs alongside drafting and review. Launch waits for both paths.
  dateFormat YYYY-MM-DD
  axisFormat %d
  tickInterval 1day
  todayMarker off
  section Build
  Freeze :freeze, 2027-06-07, 1d
  section Checks
  Tests :tests, after freeze, 4d
  Draft :draft, after freeze, 2d
  Review :review, after draft, 1d
  section Ship
  Launch :milestone, launch, after tests review, 0d`,
    sourceDescription:
      'Tests and the draft start on June 8. Review follows the draft and finishes June 11. Tests finish June 12, so the launch diamond sits on June 12.',
    visualKind: 'chart',
    sections: [
      {
        heading: 'Read the launch line first',
        paragraphs: [
          'Select Edit this example. Find “after tests review” on the last line. Those two IDs tell Mermaid to wait for both checks. The launch takes zero days, so the diamond marks the instant the later check finishes.',
          'Trace each check back to the freeze. Tests take four days. Drafting takes two days, then review takes one. The paths start together, so compare four days with three. Adding all seven would count the same days twice.',
        ],
      },
      {
        heading: 'Give the reviewer one more day',
        paragraphs: [
          'On the Review line, change 1d to 2d. The bar now ends beside the end of Tests. The launch diamond stays on June 12. Review used its one spare day.',
          'Change 2d to 3d on that same line. Review now ends on June 13. The diamond moves one day to the right. Testing still takes longer than any single task, but the five days of drafting and review now control the date.',
        ],
      },
      {
        heading: 'Check the dependency before you promise a date',
        paragraphs: [
          'Leave review at three days. Remove only the word review from the Launch line. Mermaid still draws the chart. The diamond moves to June 12, while review continues past it. Undo the edit to restore the missing requirement.',
          'Try shortening Tests to 3d. The launch stays on June 13. To bring it forward one day, shorten review by one day instead. Confirm the change with the reviewer before you share the chart.',
          'This example counts calendar days. June 12 and 13, 2027, fall on a weekend. If your team ships only on weekdays, check the next available release window separately.',
        ],
      },
    ],
    commonErrors: [
      'Starting Review after the freeze lets it overlap the draft. Use after draft when the reviewer needs the finished text.',
      'Putting a comma between tests and review splits the dependency list. Separate the two IDs with a space.',
      'A fixed launch date hides delays. Keep the dependencies on the milestone when the date should follow the work.',
    ],
    relatedTemplates: ['release-gantt-recipe', 'release-gate-recipe', 'timeline-starter'],
    updatedAt: '2026-12-28',
  },
  {
    slug: 'sign-in-messages-or-decisions',
    title: 'Show sign-in as messages or decisions',
    description:
      'A user fails a sign-in check. Use a Mermaid sequence diagram to show who reports the failure, then a flowchart to decide whether to offer another try.',
    readingMinutes: 3,
    source: `sequenceDiagram
  accTitle: First and final sign-in failures
  accDescr: The app offers a retry after the first failure and recovery after the second.
  actor U as User
  participant A as App
  participant I as Identity service
  U->>A: Sign in
  A->>I: Verify
  I-->>A: First failure
  A-->>U: Try again
  U->>A: Retry
  A->>I: Verify
  I-->>A: Second failure
  A-->>U: Offer recovery`,
    sourceDescription:
      'The identity service reports both failures to the app. The app asks the user to try again after the first failure. After the second, it offers recovery instead.',
    visualKind: 'sequence',
    sections: [
      {
        heading: 'Trace one visit',
        paragraphs: [
          'A reviewer asks who tells the user to try again. Read across the first two return arrows. The identity service reports the failure to the app. The app sends the retry message to the user.',
          'Now read the second pair. The participants stay the same, but the app offers recovery. This diagram records one visit. It does not tell you what would happen if the second check passed.',
        ],
      },
      {
        heading: 'Change the second response',
        paragraphs: [
          'Select Edit this example. On the last two arrows, replace Second failure with Verified and Offer recovery with Start session. Keep the sender and receiver of each arrow unchanged.',
          'Trace the new visit. The first attempt still fails. The second ends with a session instead of a recovery offer. Update accTitle and accDescr to describe that outcome before exporting the diagram.',
        ],
      },
      {
        heading: 'Compare both visits on one flowchart',
        paragraphs: [
          'Open Sign-in retries and account recovery below. Start at Checks pass? and follow No. After one failure, the answer to 2 failures reached? is No. Try again returns you to the first question.',
          'On the second visit to Checks pass?, follow Yes for the edited example. Then trace No for the original example. You can explain both visits with one flowchart without repeating the messages.',
        ],
        bullets: [
          'For a handoff between teams, use the sequence to name the sender and receiver.',
          'For a review of the error screen, use the flowchart to show which choices remain.',
        ],
      },
    ],
    commonErrors: [
      'A retry arrow that points to Grant access skips the check. Return it to the decision instead.',
      'An offer of recovery is not a new session. Keep those outcomes separate.',
      'Changing only the final message leaves a failure immediately before Start session. Check both return arrows together.',
    ],
    relatedTemplates: ['sign-in-decisions', 'sign-in-sequence', 'session-lifecycle'],
    updatedAt: '2026-12-29',
  },
  {
    slug: 'approval-thresholds',
    title: 'Test an approval threshold',
    description:
      'Trace purchases of 499, 500, and 501 through a Mermaid flowchart. See why a single word changes who must approve the middle request.',
    readingMinutes: 3,
    source: `flowchart TD
  accTitle: Second approval starts at 500
  accDescr: After manager approval, 499 is ready to order. Both 500 and 501 need Finance.
  Below[499] --> Limit{At least 500?}
  Equal[500] --> Limit
  Above[501] --> Limit
  Limit -->|No| Ready[Ready to order]
  Limit -->|Yes| Review[Ask Finance]`,
    sourceDescription:
      'The manager has already agreed to each request. Only 499 can proceed immediately. Both 500 and 501 go to Finance for a second decision.',
    visualKind: 'flow',
    sections: [
      {
        heading: 'Test the amount on the line',
        paragraphs: [
          'A team agrees to ask Finance for a second approval on purchases of 500 or more. A reviewer tests 100 and 900. Both routes look right, yet the diagram could still be wrong at 500.',
          'Start at each amount above the diamond. Ask the same question each time: is the amount at least 500? Write down the next step before editing the source.',
        ],
        bullets: [
          '499: No. Place the order.',
          '500: Yes. Wait for Finance.',
          '501: Yes. Wait for Finance.',
        ],
      },
      {
        heading: 'Change one question and trace again',
        paragraphs: [
          'Select Edit this example. In the diamond, replace At least 500? with More than 500? Leave the arrows alone. Mermaid draws both possible routes, so you need to trace the amounts yourself.',
          'Only 500 switches sides. It now reaches Ready to order without a second review. Restore At least 500? to match the original rule. If the team intended the new rule, update accTitle and accDescr to reflect it.',
        ],
      },
      {
        heading: 'Try the same test with a date',
        paragraphs: [
          'Open Refund eligibility and exclusions below. For a March 1 purchase, this example counts the purchase date as day one of a 14-day window. Test March 13, 14, and 15 with Excluded item off.',
          'The first two requests qualify. The last does not. Now select Excluded item and try March 14 again. The item check comes first, so even a request on the final eligible day fails.',
        ],
      },
    ],
    commonErrors: [
      'Testing only 499 and 501 misses the one amount where the two rules differ.',
      'Ask Finance is a handoff, not an approval. Use the purchase template to show what happens if Finance declines.',
      'Changing the request and the threshold together makes it hard to tell which change moved the decision.',
    ],
    relatedTemplates: ['purchase-approval', 'refund-decision', 'flowchart-starter'],
    updatedAt: '2026-12-29',
  },
  {
    slug: 'milestones-or-dependencies',
    title: 'When to use milestones instead of dependencies',
    description:
      'A team briefing and a handoff share a date. Delay the review in a Mermaid Gantt chart to see which event moves and when a timeline is enough.',
    readingMinutes: 3,
    source: `gantt
  title May handoff
  accTitle: Briefing and handoff on May 5
  accDescr: The briefing has a fixed date. The handoff waits for a two-day review.
  dateFormat YYYY-MM-DD
  axisFormat %d
  tickInterval 1day
  todayMarker off
  section Work
  Review :review, 2027-05-03, 2d
  section Events
  Briefing :milestone, meeting, 2027-05-05, 0d
  Handoff :milestone, transfer, after review, 0d`,
    sourceDescription:
      'Review starts May 3 and takes two days. The two diamonds line up on May 5. The team booked the briefing for that date, but the handoff depends on finishing the review.',
    visualKind: 'chart',
    sections: [
      {
        heading: 'Ask which date can move',
        paragraphs: [
          'The team can brief its partners on progress even if the review runs late. It cannot hand over the work until review ends. On the first chart both events look equally certain.',
          'Compare the last two lines. Both use milestone and 0d because neither event takes up time on this schedule. The briefing names a date. The handoff names the task it must wait for.',
        ],
      },
      {
        heading: 'Add two days to the review',
        paragraphs: [
          'Select Edit this example. Change 2d to 4d on the Review line. The handoff diamond moves to May 7. The briefing stays on May 5, while the review is still in progress.',
          'Now replace 2027-05-05 on the Briefing line with after review. The briefing joins the handoff on May 7. This version makes sense only if the meeting also requires finished work. Undo that change and update accTitle and accDescr to reflect the two dates.',
        ],
      },
      {
        heading: 'Publish an event list',
        paragraphs: [
          'If partners only need the current dates and contacts, open Project milestones below and select Customize visually. Enter Start review on May 3, Briefing on May 5, and Handoff on May 7. Use 2027 for all three dates and assign each event an owner.',
          'Move Start review to May 4. The timeline keeps the other dates as entered. Choose the Gantt chart instead if a reader needs to know how a later start affects the handoff.',
        ],
      },
    ],
    commonErrors: [
      'Two diamonds in the same column can follow different rules. Read the date or dependency on each line.',
      'A milestone marks an instant. Put the four days on Review, not Handoff.',
      'A timeline can put events in order without calculating the time between them. Do not infer the wait from the spacing.',
    ],
    relatedTemplates: ['project-milestones', 'release-gantt-recipe', 'timeline-starter'],
    updatedAt: '2026-12-29',
  },
] as const;

export function getGuide(slug: string): DiagramGuide | undefined {
  return guides.find((guide) => guide.slug === slug);
}
