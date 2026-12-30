import { DEFAULT_MERMAID_SOURCE } from './default-source.ts';
import { taskMetadata } from './template-tasks.ts';
import type { TemplateMetadata } from './template-taxonomy.ts';

export type DiagramMaturity = 'stable' | 'beta' | 'experimental';
export type TemplateKind = 'starter' | 'recipe';
export type TemplateCategory =
  | 'process-workflow'
  | 'software-systems'
  | 'data-comparison'
  | 'strategy-analysis'
  | 'syntax-diagnostics';

export const templateCategoryLabels: Readonly<Record<TemplateCategory, string>> = {
  'process-workflow': 'Process & workflow',
  'software-systems': 'Software & systems',
  'data-comparison': 'Data & comparison',
  'strategy-analysis': 'Strategy & analysis',
  'syntax-diagnostics': 'Syntax & diagnostics',
};

export const templateCategoryOrder: readonly TemplateCategory[] = [
  'process-workflow',
  'software-systems',
  'data-comparison',
  'strategy-analysis',
  'syntax-diagnostics',
];

interface TemplateContent {
  slug: string;
  name: string;
  diagramType: string;
  kind: TemplateKind;
  category: TemplateCategory;
  recommendedRank: number;
  maturity: DiagramMaturity;
  summary: string;
  useWhen: string;
  source: string;
  sourceDescription: string;
  commonErrors: readonly string[];
  relatedGuide: string;
  keywords: readonly string[];
  visualKind: 'flow' | 'sequence' | 'chart' | 'structure';
}

export type DiagramTemplate = Readonly<TemplateContent> & TemplateMetadata;

/**
 * The in-repository catalog tracks every diagram family documented by the pinned
 * Mermaid release. Mermaid does not expose formal runtime maturity metadata, so
 * this conservative map follows the pinned documentation and graduation notes,
 * not Open Mermaid support quality. Early-maturity entries are labeled in UI.
 */
const templateContent = [
  {
    slug: 'flowchart-starter',
    kind: 'starter',
    category: 'process-workflow',
    recommendedRank: 1,
    name: 'Flowchart starter',
    diagramType: 'Flowchart',
    maturity: 'stable',
    summary: 'Map a decision or process with a clear beginning, branch, and outcome.',
    useWhen: 'Use a flowchart for processes, decisions, system paths, and troubleshooting trees.',
    source: DEFAULT_MERMAID_SOURCE,
    sourceDescription: 'A left-to-right process that loops until a change is ready to ship.',
    commonErrors: [
      'Reusing a node ID for two concepts causes Mermaid to merge them.',
      'Special punctuation in labels may need quotation marks.',
    ],
    relatedGuide: 'flowcharts',
    keywords: ['process', 'decision', 'workflow'],
    visualKind: 'flow',
  },
  {
    slug: 'sequence-starter',
    kind: 'starter',
    category: 'software-systems',
    recommendedRank: 2,
    name: 'Sequence diagram starter',
    diagramType: 'Sequence diagram',
    maturity: 'stable',
    summary: 'Show a request and response across a browser, service, and data store.',
    useWhen: 'Use a sequence diagram when order, ownership, and message direction matter.',
    source: `sequenceDiagram
  autonumber
  actor User
  participant Browser
  participant Store as Local store
  User->>Browser: Save diagram
  Browser->>Store: Write revision
  Store-->>Browser: Saved
  Browser-->>User: Show confirmation`,
    sourceDescription: 'A save interaction between a user, browser, and local store.',
    commonErrors: [
      'Participant IDs cannot contain spaces unless you define an alias.',
      'Use ->> and -->> consistently so call and response directions stay readable.',
    ],
    relatedGuide: 'sequence-diagrams',
    keywords: ['api', 'messages', 'interaction'],
    visualKind: 'sequence',
  },
  {
    slug: 'class-starter',
    kind: 'starter',
    category: 'software-systems',
    recommendedRank: 3,
    name: 'Class diagram starter',
    diagramType: 'Class diagram',
    maturity: 'stable',
    summary: 'Describe a small document model and its repository contract.',
    useWhen: 'Use a class diagram for domain models, interfaces, and object relationships.',
    source: `classDiagram
  class DiagramDocument {
    +string id
    +string title
    +string source
    +save()
  }
  class DiagramRepository {
    <<interface>>
    +list()
    +put(document)
  }
  DiagramRepository ..> DiagramDocument : stores`,
    sourceDescription: 'A document class used by a repository interface.',
    commonErrors: [
      'Method signatures with punctuation are easiest to read one per line.',
      'Choose the relationship arrow that matches the intended semantics.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['uml', 'model', 'interface'],
    visualKind: 'structure',
  },
  {
    slug: 'state-starter',
    kind: 'starter',
    category: 'process-workflow',
    recommendedRank: 4,
    name: 'State diagram starter',
    diagramType: 'State diagram',
    maturity: 'stable',
    summary: 'Model the lifecycle of a locally edited diagram.',
    useWhen: 'Use a state diagram for lifecycles, finite states, and valid transitions.',
    source: `stateDiagram-v2
  [*] --> Draft
  Draft --> Validating: edit
  Validating --> Ready: valid
  Validating --> Draft: error
  Ready --> Draft: edit
  Ready --> [*]: export`,
    sourceDescription: 'A diagram moves from draft through validation to export.',
    commonErrors: [
      'Declare the v2 syntax when relying on modern state-diagram behavior.',
      'A transition needs both a source and destination state.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['state machine', 'lifecycle', 'transition'],
    visualKind: 'flow',
  },
  {
    slug: 'er-starter',
    kind: 'starter',
    category: 'software-systems',
    recommendedRank: 5,
    name: 'Entity relationship starter',
    diagramType: 'Entity relationship diagram',
    maturity: 'stable',
    summary: 'Sketch documents, folders, and revisions with explicit cardinality.',
    useWhen: 'Use an ER diagram for database entities, records, keys, and cardinality.',
    source: `erDiagram
  FOLDER ||--o{ DIAGRAM : contains
  DIAGRAM ||--o{ REVISION : records
  FOLDER {
    string id PK
    string name
  }
  DIAGRAM {
    string id PK
    string title
  }
  REVISION {
    int number PK
    string source
  }`,
    sourceDescription: 'Folders contain diagrams, and diagrams record revisions.',
    commonErrors: [
      'Cardinality markers must appear on both ends of a relationship.',
      'Attribute declarations use type, name, and optional key marker in that order.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['database', 'schema', 'cardinality'],
    visualKind: 'structure',
  },
  {
    slug: 'journey-starter',
    kind: 'starter',
    category: 'process-workflow',
    recommendedRank: 6,
    name: 'User journey starter',
    diagramType: 'User journey',
    maturity: 'stable',
    summary: 'Describe a beginner’s path from choosing a template to exporting.',
    useWhen: 'Use a journey diagram to compare steps, satisfaction, and participants.',
    source: `journey
  title Create a first diagram
  section Start
    Choose a template: 5: User
    Edit the labels: 4: User
  section Finish
    Check the preview: 5: User, Browser
    Export SVG: 5: User, Browser`,
    sourceDescription: 'A four-step journey from a template to an SVG export.',
    commonErrors: [
      'Scores must use the supported numeric range.',
      'Separate the score and actors with colons exactly as shown.',
    ],
    relatedGuide: 'accessible-diagrams',
    keywords: ['ux', 'experience', 'journey'],
    visualKind: 'chart',
  },
  {
    slug: 'gantt-starter',
    kind: 'starter',
    category: 'process-workflow',
    recommendedRank: 7,
    name: 'Gantt chart starter',
    diagramType: 'Gantt chart',
    maturity: 'stable',
    summary: 'Plan a small release with dependencies and milestones.',
    useWhen: 'Use a Gantt chart when duration, sequencing, and dependencies matter.',
    source: `gantt
  title Documentation release
  dateFormat YYYY-MM-DD
  axisFormat %b %d
  tickInterval 1day
  section Prepare
  Draft content :done, draft, 2026-07-01, 3d
  Review :active, review, after draft, 2d
  section Publish
  Release :milestone, release, after review, 0d`,
    sourceDescription: 'A documentation release moving from drafting to review and publication.',
    commonErrors: [
      'Dates must match the declared dateFormat.',
      'Dependency IDs must refer to an earlier task ID.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['project', 'timeline', 'planning'],
    visualKind: 'chart',
  },
  {
    slug: 'pie-starter',
    kind: 'starter',
    category: 'data-comparison',
    recommendedRank: 8,
    name: 'Pie chart starter',
    diagramType: 'Pie chart',
    maturity: 'stable',
    summary: 'Show a simple part-to-whole breakdown with honest labels.',
    useWhen: 'Use a pie chart only for a few non-negative parts of one whole.',
    source: `pie showData
  title Documentation effort
  "Examples" : 45
  "Explanations" : 35
  "Review" : 20`,
    sourceDescription: 'Documentation effort split among examples, explanations, and review.',
    commonErrors: [
      'Category labels should be quoted.',
      'Too many slices are difficult to compare; consider an XY chart instead.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['proportion', 'percentage', 'chart'],
    visualKind: 'chart',
  },
  {
    slug: 'quadrant-starter',
    kind: 'starter',
    category: 'data-comparison',
    recommendedRank: 9,
    name: 'Quadrant chart starter',
    diagramType: 'Quadrant chart',
    maturity: 'stable',
    summary: 'Compare tasks across effort and expected impact.',
    useWhen: 'Use a quadrant chart to position items against two bounded dimensions.',
    source: `quadrantChart
  title Work prioritization
  x-axis Low effort --> High effort
  y-axis Low impact --> High impact
  quadrant-1 Plan carefully
  quadrant-2 Do next
  quadrant-3 Reconsider
  quadrant-4 Quick wins
  Templates: [0.25, 0.80]
  Export polish: [0.55, 0.70]
  Custom themes: [0.75, 0.45]`,
    sourceDescription: 'Three product tasks positioned by effort and impact.',
    commonErrors: [
      'Point coordinates must be normalized between zero and one.',
      'Keep axis directions explicit so readers interpret the quadrants correctly.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['priority', 'matrix', 'comparison'],
    visualKind: 'chart',
  },
  {
    slug: 'requirement-starter',
    kind: 'starter',
    category: 'software-systems',
    recommendedRank: 10,
    name: 'Requirement diagram starter',
    diagramType: 'Requirement diagram',
    maturity: 'stable',
    summary: 'Connect a privacy requirement to the component that satisfies it.',
    useWhen: 'Use a requirement diagram for traceability between requirements and elements.',
    source: `requirementDiagram
  requirement local_data {
    id: REQ1
    text: Diagram source stays local by default
    risk: high
    verifymethod: test
  }
  element browser_store {
    type: IndexedDB repository
    docref: architecture
  }
  browser_store - satisfies -> local_data`,
    sourceDescription: 'A browser store satisfies the local-data privacy requirement.',
    commonErrors: [
      'Requirement and element blocks need unique identifiers.',
      'Relationship keywords and arrow spacing are part of the grammar.',
    ],
    relatedGuide: 'privacy-first-sharing',
    keywords: ['traceability', 'compliance', 'requirements'],
    visualKind: 'structure',
  },
  {
    slug: 'gitgraph-starter',
    kind: 'starter',
    category: 'process-workflow',
    recommendedRank: 11,
    name: 'Git graph starter',
    diagramType: 'Git graph',
    maturity: 'experimental',
    summary: 'Explain a short branch, merge, and release history.',
    useWhen: 'Use a Git graph to teach or document a compact version-control history.',
    source: `gitGraph LR:
  commit id: "scaffold"
  branch feature
  checkout feature
  commit id: "editor"
  checkout main
  merge feature id: "merge"
  commit id: "v1" tag: "v1.0.0"`,
    sourceDescription: 'A feature branch is merged before a tagged release.',
    commonErrors: [
      'Checkout only branches that already exist.',
      'Commit IDs and tags with punctuation should be quoted.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['git', 'branch', 'release'],
    visualKind: 'flow',
  },
  {
    slug: 'info-starter',
    kind: 'starter',
    category: 'syntax-diagnostics',
    recommendedRank: 12,
    name: 'Mermaid info starter',
    diagramType: 'Mermaid info diagram',
    maturity: 'stable',
    summary: 'Render the exact Mermaid release used by the current Open Mermaid build.',
    useWhen: 'Use the info diagram when a bug report or document needs the renderer version.',
    source: `info`,
    sourceDescription: 'The built-in info diagram reports the pinned Mermaid runtime version.',
    commonErrors: [
      'The info diagram takes no nodes or edges.',
      'Use the reported version together with the source when filing a rendering issue.',
    ],
    relatedGuide: 'mermaid-basics',
    keywords: ['version', 'runtime', 'diagnostics'],
    visualKind: 'structure',
  },
  {
    slug: 'event-modeling-starter',
    kind: 'starter',
    category: 'process-workflow',
    recommendedRank: 13,
    name: 'Event modeling starter',
    diagramType: 'Event modeling diagram',
    maturity: 'stable',
    summary: 'Trace a local save as commands, events, interfaces, and read models over time.',
    useWhen:
      'Use event modeling to reason about how user intent changes system state across a timeline.',
    source: `eventmodeling
  tf 01 ui DiagramEditor
  tf 02 cmd SaveDiagram
  tf 03 evt DiagramSaved
  tf 04 rmo LocalLibrary`,
    sourceDescription:
      'A diagram editor issues a save command, records an event, and updates the local library.',
    commonErrors: [
      'Every time frame needs a unique identifier.',
      'Use a supported entity token such as ui, cmd, evt, pcr, or rmo.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['events', 'commands', 'domain', 'timeline'],
    visualKind: 'sequence',
  },
  {
    slug: 'swimlane-starter',
    kind: 'starter',
    category: 'process-workflow',
    recommendedRank: 14,
    name: 'Swimlane starter',
    diagramType: 'Swimlane diagram',
    maturity: 'beta',
    summary: 'Show a workflow that crosses author, browser, and review responsibilities.',
    useWhen: 'Use a swimlane diagram when process ownership and handoffs matter together.',
    source: `swimlane-beta LR
  subgraph Author
    draft[Draft source]
    revise[Revise diagram]
  end
  subgraph Browser
    validate{Valid Mermaid?}
    export[Export SVG]
  end
  subgraph Reviewer
    approve[Approve diagram]
  end
  draft --> validate
  validate -->|No| revise --> validate
  validate -->|Yes| approve --> export`,
    sourceDescription:
      'An author and browser iterate until a reviewer approves the diagram for export.',
    commonErrors: [
      'Top-level subgraphs define the lanes and each must end with end.',
      'This Mermaid 11.16 beta syntax may evolve in later releases.',
    ],
    relatedGuide: 'flowcharts',
    keywords: ['ownership', 'handoff', 'process', 'lanes'],
    visualKind: 'flow',
  },
  {
    slug: 'treeview-starter',
    kind: 'starter',
    category: 'software-systems',
    recommendedRank: 15,
    name: 'TreeView starter',
    diagramType: 'TreeView diagram',
    maturity: 'beta',
    summary: 'Present a project or document hierarchy in a familiar file-tree form.',
    useWhen: 'Use TreeView for directories, nested artifacts, and other indented hierarchies.',
    source: `treeView-beta
  open-mermaid/
    src/
      editor.tsx
      renderer.ts
    docs/
      SECURITY.md
    README.md`,
    sourceDescription: 'A compact project tree with source, documentation, and readme files.',
    commonErrors: [
      'Indentation defines parent-child relationships, so keep it consistent.',
      'A trailing slash marks a directory rather than a file.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['files', 'directory', 'hierarchy', 'tree'],
    visualKind: 'structure',
  },
  {
    slug: 'ishikawa-starter',
    kind: 'starter',
    category: 'strategy-analysis',
    recommendedRank: 16,
    name: 'Ishikawa starter',
    diagramType: 'Ishikawa diagram',
    maturity: 'beta',
    summary: 'Organize possible causes of a slow preview into a fishbone analysis.',
    useWhen: 'Use an Ishikawa diagram to explore categories of causes behind one outcome.',
    source: `ishikawa-beta
  Slow preview
    Source
      Oversized labels
      Too many edges
    Browser
      Busy main thread
      Low memory
    Rendering
      Complex layout
      Large SVG`,
    sourceDescription:
      'Potential source, browser, and rendering causes branch toward a slow preview.',
    commonErrors: [
      'The first indented label after the declaration is the effect being analyzed.',
      'Indentation creates the cause hierarchy; mixing levels changes the fishbone.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['fishbone', 'root cause', 'quality', 'analysis'],
    visualKind: 'structure',
  },
  {
    slug: 'venn-starter',
    kind: 'starter',
    category: 'data-comparison',
    recommendedRank: 17,
    name: 'Venn diagram starter',
    diagramType: 'Venn diagram',
    maturity: 'beta',
    summary: 'Show where accessible, portable, and editable output needs overlap.',
    useWhen: 'Use a Venn diagram for overlap among a small number of defined sets.',
    source: `venn-beta
  title "Useful diagram output"
  set Accessible
  set Portable
  set Editable
  union Accessible,Portable["Shareable"]
  union Accessible,Portable,Editable["Source plus SVG"]`,
    sourceDescription:
      'Three output qualities overlap, with source plus SVG occupying the shared center.',
    commonErrors: [
      'Declare every set before referring to it in a union.',
      'Use quoted display labels when they contain spaces.',
    ],
    relatedGuide: 'exporting-diagrams',
    keywords: ['sets', 'overlap', 'comparison'],
    visualKind: 'chart',
  },
  {
    slug: 'wardley-starter',
    kind: 'starter',
    category: 'strategy-analysis',
    recommendedRank: 18,
    name: 'Wardley map starter',
    diagramType: 'Wardley map',
    maturity: 'beta',
    summary: 'Place a browser product and its dependencies by visibility and evolution.',
    useWhen: 'Use a Wardley map for value chains, maturity, sourcing, and strategy discussion.',
    source: `wardley-beta
  title Standalone diagram editor
  anchor Diagram author [0.95, 0.85]
  component Editor experience [0.78, 0.68]
  component Mermaid renderer [0.55, 0.72]
  component Browser platform [0.30, 0.92]
  Diagram author -> Editor experience
  Editor experience -> Mermaid renderer
  Mermaid renderer -> Browser platform`,
    sourceDescription:
      'A diagram author depends on the editor, renderer, and increasingly mature browser platform.',
    commonErrors: [
      'Coordinates are visibility first and evolution second, not conventional x then y.',
      'Keep both coordinate values between zero and one.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['strategy', 'maturity', 'value chain', 'map'],
    visualKind: 'chart',
  },
  {
    slug: 'cynefin-starter',
    kind: 'starter',
    category: 'strategy-analysis',
    recommendedRank: 19,
    name: 'Cynefin starter',
    diagramType: 'Cynefin framework diagram',
    maturity: 'beta',
    summary: 'Classify product decisions by how clearly cause and effect can be understood.',
    useWhen: 'Use Cynefin to choose a response style for clear, complex, or chaotic work.',
    source: `cynefin-beta
  title Diagram editor decisions
  complex
    "New interaction pattern"
  complicated
    "Renderer performance tuning"
  clear
    "Run formatting"
  chaotic
    "Active security incident"
  confusion
    "Untriaged browser failure"
  chaotic --> complex : "Stabilized"`,
    sourceDescription: 'Engineering decisions are categorized into five sense-making domains.',
    commonErrors: [
      'Domain names are fixed: complex, complicated, clear, chaotic, and confusion.',
      'Keep item labels quoted and transitions between different domains.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['complexity', 'decision', 'sense making', 'framework'],
    visualKind: 'chart',
  },
  {
    slug: 'railroad-starter',
    kind: 'starter',
    category: 'syntax-diagnostics',
    recommendedRank: 20,
    name: 'Railroad DSL starter',
    diagramType: 'Railroad syntax diagram',
    maturity: 'beta',
    summary: 'Draw a compact grammar using Mermaid’s explicit railroad construction DSL.',
    useWhen: 'Use the railroad DSL when you want direct control over grammar constructs.',
    source: `railroad-beta
  title "Open Mermaid share fragment"
  share = sequence(terminal("#v1:"), nonterminal("payload")) ;
  payload = oneOrMore(nonterminal("base64url")) ;
  base64url = choice(terminal("A-Z"), terminal("a-z"), terminal("0-9"), terminal("-"), terminal("_")) ;`,
    sourceDescription: 'A share fragment consists of a version prefix and base64url payload.',
    commonErrors: [
      'Every rule ends with a semicolon.',
      'Use explicit terminal and nonterminal constructors in this dialect.',
    ],
    relatedGuide: 'mermaid-basics',
    keywords: ['grammar', 'syntax', 'railroad', 'dsl'],
    visualKind: 'flow',
  },
  {
    slug: 'railroad-ebnf-starter',
    kind: 'starter',
    category: 'syntax-diagnostics',
    recommendedRank: 21,
    name: 'Railroad EBNF starter',
    diagramType: 'Railroad EBNF diagram',
    maturity: 'beta',
    summary: 'Visualize a small grammar written in Extended Backus–Naur Form.',
    useWhen: 'Use the EBNF dialect when your grammar already uses EBNF operators.',
    source: `railroad-ebnf-beta
  title "Open Mermaid share fragment"
  share = "#v1:" payload ;
  payload = base64url+ ;
  base64url = "A-Z" | "a-z" | "0-9" | "-" | "_" ;`,
    sourceDescription: 'An EBNF grammar for a versioned base64url share fragment.',
    commonErrors: [
      'Every production ends with a semicolon.',
      'Use a vertical bar for alternatives and suffix operators for repetition.',
    ],
    relatedGuide: 'mermaid-basics',
    keywords: ['grammar', 'ebnf', 'railroad', 'syntax'],
    visualKind: 'flow',
  },
  {
    slug: 'railroad-abnf-starter',
    kind: 'starter',
    category: 'syntax-diagnostics',
    recommendedRank: 22,
    name: 'Railroad ABNF starter',
    diagramType: 'Railroad ABNF diagram',
    maturity: 'beta',
    summary: 'Visualize an internet-style grammar written in Augmented Backus–Naur Form.',
    useWhen: 'Use the ABNF dialect for protocol and standards-oriented grammars.',
    source: `railroad-abnf-beta
  title "Open Mermaid share fragment"
  share = "#v1:" payload ;
  payload = 1*base64url ;
  base64url = ALPHA / DIGIT / "-" / "_" ;`,
    sourceDescription: 'An ABNF grammar for a versioned share fragment and its payload.',
    commonErrors: [
      'ABNF alternatives use a slash rather than a vertical bar.',
      'Rule names may contain hyphens, but every production still needs a semicolon.',
    ],
    relatedGuide: 'mermaid-basics',
    keywords: ['grammar', 'abnf', 'protocol', 'railroad'],
    visualKind: 'flow',
  },
  {
    slug: 'railroad-peg-starter',
    kind: 'starter',
    category: 'syntax-diagnostics',
    recommendedRank: 23,
    name: 'Railroad PEG starter',
    diagramType: 'Railroad PEG diagram',
    maturity: 'beta',
    summary: 'Visualize a grammar written as parsing expression rules.',
    useWhen: 'Use the PEG dialect when ordered choices and PEG repetition match your parser.',
    source: `railroad-peg-beta
  title "Open Mermaid share fragment"
  share <- "#v1:" payload ;
  payload <- base64url+ ;
  base64url <- "A-Z" / "a-z" / "0-9" / "-" / "_" ;`,
    sourceDescription: 'A PEG grammar for a versioned share fragment and base64url payload.',
    commonErrors: [
      'PEG productions use the left-arrow token rather than an equals sign.',
      'A slash is an ordered choice, so alternative order can matter.',
    ],
    relatedGuide: 'mermaid-basics',
    keywords: ['grammar', 'peg', 'parser', 'railroad'],
    visualKind: 'flow',
  },
  {
    slug: 'incident-triage-recipe',
    kind: 'recipe',
    category: 'process-workflow',
    recommendedRank: 24,
    name: 'Incident triage recipe',
    diagramType: 'Flowchart recipe',
    maturity: 'stable',
    summary: 'Coordinate detection, severity assessment, mitigation, and follow-up.',
    useWhen:
      'Follow a confirmed alert through the high and low impact branches. Both responders mitigate the issue and schedule a review. An unconfirmed alert closes before paging anyone.',
    source: `flowchart TD
  Alert([Alert received]) --> Confirm{Real incident?}
  Confirm -->|No| Close[Document and close]
  Confirm -->|Yes| Severity{User impact?}
  Severity -->|High| Page[Page incident lead]
  Severity -->|Low| Queue[Assign responder]
  Page --> Mitigate[Mitigate and communicate]
  Queue --> Mitigate
  Mitigate --> Review[Schedule follow-up review]`,
    sourceDescription:
      'An incident moves from alert confirmation through severity-based response to review.',
    commonErrors: [
      'Do not put credentials, customer names, or private incident details in a shared template.',
      'Label each decision edge so the escalation path is unambiguous.',
    ],
    relatedGuide: 'flowcharts',
    keywords: ['incident', 'operations', 'triage', 'recipe'],
    visualKind: 'flow',
  },
  {
    slug: 'api-retry-recipe',
    kind: 'recipe',
    category: 'software-systems',
    recommendedRank: 25,
    name: 'API retry sequence recipe',
    diagramType: 'Sequence diagram recipe',
    maturity: 'stable',
    summary: 'Explain a bounded retry with backoff and a final user-visible failure.',
    useWhen:
      'Trace a request that succeeds on the second attempt. It returns a result immediately, skipping the two-second delay and the final request.',
    source: `sequenceDiagram
  participant Client
  participant Service
  loop Up to 3 attempts
    Client->>Service: Request
    break Success
      Service-->>Client: Return result and stop
    end
    Service-->>Client: Temporary failure
    alt Last attempt
      Client->>Client: Show error
    else Retry available
      Client->>Client: Retry waits 1s, 2s
    end
  end`,
    sourceDescription:
      'The client waits one second before its first retry and two before its second. Any success returns the result. Only three consecutive failures show an error.',
    commonErrors: [
      'State an actual retry limit; an unbounded loop hides failure behavior.',
      'Document idempotency and timeout details in supporting prose when they affect safety.',
    ],
    relatedGuide: 'sequence-diagrams',
    keywords: ['api', 'retry', 'backoff', 'recipe'],
    visualKind: 'sequence',
  },
  {
    slug: 'release-gate-recipe',
    kind: 'recipe',
    category: 'process-workflow',
    recommendedRank: 26,
    name: 'Release gate recipe',
    diagramType: 'State diagram recipe',
    maturity: 'stable',
    summary: 'Show which checks can advance or stop a release candidate.',
    useWhen:
      'Start with a blocked candidate. The only way back to verification is to fix it, rebuild it and pass the checks again. After release, a regression can trigger rollback.',
    source: `stateDiagram-v2
  [*] --> Candidate
  Candidate --> Verified: all gates pass
  Candidate --> Blocked: a gate fails
  Blocked --> Candidate: fix and rebuild
  Verified --> Released: promote artifact
  Released --> RolledBack: critical regression
  Released --> [*]: stable
  RolledBack --> Candidate: prepare correction`,
    sourceDescription:
      'A candidate advances through verification and can return through a rollback path.',
    commonErrors: [
      'A release diagram should show failure and rollback paths, not only the happy path.',
      'Keep the diagram about state; put detailed test commands in the release runbook.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['release', 'quality', 'rollback', 'recipe'],
    visualKind: 'flow',
  },
  {
    slug: 'sankey-starter',
    kind: 'starter',
    category: 'data-comparison',
    recommendedRank: 27,
    name: 'Sankey diagram starter',
    diagramType: 'Sankey diagram',
    maturity: 'stable',
    summary: 'Show how visits flow into editing, sharing, and exporting.',
    useWhen: 'Use a Sankey diagram for weighted flow between stages or categories.',
    source: `sankey
Landing,Editor,80
Templates,Editor,45
Editor,Export,70
Editor,Share,30`,
    sourceDescription: 'Weighted paths from discovery pages through editing to output actions.',
    commonErrors: [
      'Each row must contain source, target, and numeric value.',
      'Commas inside names require the escaping rules documented by Mermaid.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['flow', 'weighted', 'analytics'],
    visualKind: 'chart',
  },
  {
    slug: 'xychart-starter',
    kind: 'starter',
    category: 'data-comparison',
    recommendedRank: 28,
    name: 'XY chart starter',
    diagramType: 'XY chart',
    maturity: 'stable',
    summary: 'Plot render time measurements across increasing source sizes.',
    useWhen: 'Use an XY chart for values along a continuous or ordered axis.',
    source: `xychart
  title "Render time by source size"
  x-axis "Lines" [10, 50, 100, 250]
  y-axis "Milliseconds" 0 --> 200
  line [12, 30, 62, 145]`,
    sourceDescription: 'A line showing render time as source length grows.',
    commonErrors: [
      'Each series needs the same number of values as the x-axis.',
      'Quote labels that include spaces.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['line', 'bar', 'metrics'],
    visualKind: 'chart',
  },
  {
    slug: 'block-starter',
    kind: 'starter',
    category: 'software-systems',
    recommendedRank: 29,
    name: 'Block diagram starter',
    diagramType: 'Block diagram',
    maturity: 'stable',
    summary: 'Lay out an application boundary and its local components.',
    useWhen: 'Use a block diagram when spatial grouping matters more than message order.',
    source: `block
  columns 2
  A["Source"]
  B["Preview"]
  C["Local store"]
  D["Export"]
  A --> B
  A --> C
  B --> D`,
    sourceDescription: 'Source feeds a preview and local store, while the preview feeds export.',
    commonErrors: [
      'Column spans cannot exceed the declared column count.',
      'Define blocks before referencing them in links.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['system', 'layout', 'components'],
    visualKind: 'structure',
  },
  {
    slug: 'packet-starter',
    kind: 'starter',
    category: 'software-systems',
    recommendedRank: 30,
    name: 'Packet diagram starter',
    diagramType: 'Packet diagram',
    maturity: 'stable',
    summary: 'Document a compact binary message header.',
    useWhen: 'Use a packet diagram for bit ranges and protocol fields.',
    source: `packet
  0-7: "Version"
  8-15: "Flags"
  16-31: "Payload length"
  32-63: "Revision"`,
    sourceDescription: 'A 64-bit header with version, flags, length, and revision fields.',
    commonErrors: [
      'Bit ranges cannot overlap.',
      'Keep ranges in ascending order so the layout is easy to verify.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['protocol', 'binary', 'bits'],
    visualKind: 'structure',
  },
  {
    slug: 'kanban-starter',
    kind: 'starter',
    category: 'process-workflow',
    recommendedRank: 31,
    name: 'Kanban starter',
    diagramType: 'Kanban diagram',
    maturity: 'stable',
    summary: 'Track a few documentation tasks through a lightweight board.',
    useWhen: 'Use a Kanban diagram to communicate work state at a point in time.',
    source: `kanban
  Backlog
    docs[Write export guide]
    a11y[Review accessibility]
  Doing
    templates[Add templates]
  Done
    shell[Build editor shell]`,
    sourceDescription: 'Documentation tasks arranged into backlog, doing, and done columns.',
    commonErrors: [
      'Indent task lines beneath their column.',
      'Use unique task IDs even when visible labels are different.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['board', 'tasks', 'workflow'],
    visualKind: 'structure',
  },
  {
    slug: 'architecture-starter',
    kind: 'starter',
    category: 'software-systems',
    recommendedRank: 32,
    name: 'Architecture diagram starter',
    diagramType: 'Architecture diagram',
    maturity: 'beta',
    summary: 'Show the standalone browser boundary and local storage dependency.',
    useWhen: 'Use an architecture diagram for services, groups, and infrastructure links.',
    source: `architecture-beta
  group browser(internet)[Browser]
  service editor(server)[Editor] in browser
  service renderer(server)[Sandboxed renderer] in browser
  service store(database)[IndexedDB] in browser
  editor:R -- L:renderer
  editor:B -- T:store`,
    sourceDescription: 'An editor, renderer, and local database all inside one browser group.',
    commonErrors: [
      'Connection sides use the supported T, B, L, and R markers.',
      'A service can reference a group only after the group is declared.',
    ],
    relatedGuide: 'privacy-first-sharing',
    keywords: ['infrastructure', 'system', 'services'],
    visualKind: 'structure',
  },
  {
    slug: 'mindmap-starter',
    kind: 'starter',
    category: 'strategy-analysis',
    recommendedRank: 33,
    name: 'Mindmap starter',
    diagramType: 'Mindmap',
    maturity: 'experimental',
    summary: 'Explore the features around a browser-based diagram workspace.',
    useWhen: 'Use a mindmap for informal exploration and hierarchical brainstorming.',
    source: `mindmap
  root((Open Mermaid))
    Create
      Templates
      Live preview
    Keep local
      Browser storage
      Source files
    Share
      Fragment link
      SVG and PNG`,
    sourceDescription: 'Open Mermaid features grouped into create, local, and share branches.',
    commonErrors: [
      'Indentation defines the hierarchy.',
      'Avoid mixing tabs and spaces in the same tree.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['brainstorm', 'tree', 'ideas'],
    visualKind: 'structure',
  },
  {
    slug: 'timeline-starter',
    kind: 'starter',
    category: 'process-workflow',
    recommendedRank: 34,
    name: 'Timeline starter',
    diagramType: 'Timeline',
    maturity: 'experimental',
    summary: 'Tell the story of a small product release in chronological order.',
    useWhen: 'Use a timeline for milestones and events where exact durations are secondary.',
    source: `timeline
  title Open Mermaid v1
  Plan : Define the independence contract
  Build : Create the local editor
        : Add safe exports
  Verify : Test browsers and accessibility
  Release : Publish static files`,
    sourceDescription: 'A release progresses from planning through building and verification.',
    commonErrors: [
      'Events without a period must align beneath the previous period.',
      'Use a Gantt chart instead when duration and dependency are essential.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['history', 'milestones', 'chronology'],
    visualKind: 'flow',
  },
  {
    slug: 'c4-starter',
    kind: 'starter',
    category: 'software-systems',
    recommendedRank: 35,
    name: 'C4 context starter',
    diagramType: 'C4 diagram',
    maturity: 'experimental',
    summary: 'Place the standalone application in its user and browser context.',
    useWhen: 'Use C4 syntax for a software-architecture view at a defined level of detail.',
    source: `C4Context
  title System context for Open Mermaid
  Person(author, "Diagram author", "Creates Mermaid diagrams")
  System(openmermaid, "Open Mermaid", "Static browser application")
  System_Ext(browserStore, "Browser storage", "Keeps local documents")
  Rel(author, openmermaid, "Creates diagrams with")
  Rel(openmermaid, browserStore, "Stores documents in")`,
    sourceDescription: 'A diagram author uses Open Mermaid, which stores documents in the browser.',
    commonErrors: [
      'C4 identifiers must be unique within the diagram.',
      'This syntax is experimental upstream and can change between Mermaid releases.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['c4', 'context', 'architecture'],
    visualKind: 'structure',
  },
  {
    slug: 'radar-starter',
    kind: 'starter',
    category: 'data-comparison',
    recommendedRank: 36,
    name: 'Radar chart starter',
    diagramType: 'Radar chart',
    maturity: 'beta',
    summary: 'Compare two options across a compact set of named dimensions.',
    useWhen: 'Use a radar chart carefully for multivariate profiles with the same scale.',
    source: `radar-beta
  title Diagram formats
  axis fidelity, size, portability, editability
  curve svg{5, 4, 5, 3}
  curve png{4, 2, 4, 1}
  max 5
  min 0`,
    sourceDescription: 'SVG and PNG compared across fidelity, size, portability, and editability.',
    commonErrors: [
      'Every curve needs one value for every axis.',
      'All dimensions should use a comparable scale.',
    ],
    relatedGuide: 'exporting-diagrams',
    keywords: ['multivariate', 'comparison', 'chart'],
    visualKind: 'chart',
  },
  {
    slug: 'treemap-starter',
    kind: 'starter',
    category: 'data-comparison',
    recommendedRank: 37,
    name: 'Treemap starter',
    diagramType: 'Treemap',
    maturity: 'beta',
    summary: 'Show a hierarchical allocation of documentation topics.',
    useWhen: 'Use a treemap for hierarchical part-to-whole data with non-negative sizes.',
    source: `treemap-beta
  "Documentation"
    "Guides": 40
    "Templates": 35
    "Policies": 25`,
    sourceDescription: 'Documentation space divided among guides, templates, and policies.',
    commonErrors: [
      'Child rows must be indented under their parent.',
      'Values should be non-negative and use one consistent unit.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['hierarchy', 'allocation', 'area'],
    visualKind: 'chart',
  },
  {
    slug: 'release-gantt-recipe',
    name: 'Release Gantt with parallel checks',
    kind: 'recipe',
    category: 'process-workflow',
    recommendedRank: 38,
    diagramType: 'Gantt chart recipe',
    maturity: 'stable',
    summary: 'Find the earliest launch date when testing and release notes can run in parallel.',
    useWhen:
      'Change the freeze date and the duration of each check. Extend the notes task beyond testing and watch the launch move. Keep both IDs after “after” so the later task determines the milestone.',
    source: `gantt
  title Release window (March)
  dateFormat YYYY-MM-DD
  axisFormat %d
  tickInterval 1day
  todayMarker off
  section Build
  Freeze :freeze, 2027-03-01, 1d
  section Checks
  Tests :tests, after freeze, 4d
  Notes :notes, after freeze, 2d
  section Ship
  Launch :milestone, launch, after tests notes, 0d`,
    sourceDescription:
      'The freeze starts March 1. Tests and notes begin March 2. Notes finish first, so testing sets the March 6 launch.',
    commonErrors: [
      'List dependency IDs with a space between them. A comma starts the next task field.',
      'This example counts calendar days. Check weekend and holiday exclusions before promising a date.',
    ],
    relatedGuide: 'release-dependencies',
    keywords: ['milestone', 'release', 'schedule', 'dependencies', 'project plan'],
    visualKind: 'chart',
  },
  {
    slug: 'oauth-code-recipe',
    name: 'OAuth authorization code sequence',
    kind: 'recipe',
    category: 'software-systems',
    recommendedRank: 39,
    diagramType: 'Sequence diagram recipe',
    maturity: 'stable',
    summary:
      'Show which steps travel through the browser and where the client exchanges the code for a token.',
    useWhen:
      'Follow the code through the browser, then look for the two messages that bypass it. Use this view to explain the exchange between a server-side client and an authorization server. The diagram omits protocol details.',
    source: `sequenceDiagram
  accTitle: OAuth code exchange
  accDescr: The browser carries the code. The web app exchanges it directly for a token.
  participant B as Browser
  participant C as Web app
  participant S as Authorization server
  B->>C: Connect account
  C-->>B: Redirect with code challenge
  B->>S: Request authorization
  S-->>B: Redirect with code after approval
  B->>C: Return code
  C->>S: Exchange code with verifier
  S-->>C: Access token`,
    sourceDescription:
      'The web app sends a challenge through the browser, receives an authorization code and presents its verifier directly to the server. The token returns to the web app.',
    commonErrors: [
      'Keep the code and access token on separate arrows. Never paste real credentials into labels.',
      'Use participant IDs in message lines. Repeating a display name can create an extra lifeline.',
    ],
    relatedGuide: 'sequence-diagrams',
    keywords: ['oauth', 'pkce', 'authorization', 'redirect', 'token'],
    visualKind: 'sequence',
  },
  {
    slug: 'order-schema-recipe',
    name: 'Database relationships for order items',
    kind: 'recipe',
    category: 'software-systems',
    recommendedRank: 40,
    diagramType: 'Entity relationship diagram recipe',
    maturity: 'stable',
    summary:
      'Model a many-to-many relationship between orders and products, including the quantity on each line.',
    useWhen:
      'Start with one submitted order and two products. Add one line per product, then add a second order for the same product. Keep quantity on the line so each order can have its own value.',
    source: `erDiagram
  PURCHASE ||--|{ LINE : includes
  PRODUCT ||--o{ LINE : appears_on
  PURCHASE {
    int id PK
  }
  PRODUCT {
    int id PK
    string name
  }
  LINE {
    int purchase_id PK, FK
    int product_id PK, FK
    int quantity
  }`,
    sourceDescription:
      'A purchase has one or more lines. Each line names one purchase and one product. A product may have no sales or appear on many lines.',
    commonErrors: [
      'The composite key permits one line per product per purchase. Add a line number to distinguish repeated items if needed.',
      'A mandatory line excludes empty baskets. For drafts that may be empty, change the line end from |{ to o{.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['database', 'schema', 'er diagram', 'many to many', 'order', 'foreign key'],
    visualKind: 'structure',
  },
  {
    slug: 'sign-in-sequence',
    name: 'Sign-in with a second factor',
    kind: 'recipe',
    category: 'software-systems',
    recommendedRank: 41,
    diagramType: 'Sequence diagram recipe',
    maturity: 'stable',
    summary:
      'Follow a sign-in challenge between a user, an app, and an identity service. Compare a successful check with a rejection.',
    useWhen:
      'Use this view when two teams disagree about who prompts the user. Read the messages above the split once, then follow just one of the two outcomes.',
    source: `sequenceDiagram
  actor U as User
  participant A as Web app
  participant I as Identity service
  U->>A: Sign in
  A->>I: Start verification
  I->>U: Request second factor
  U->>I: Respond to challenge
  alt All checks pass
    I-->>A: Verified
    A-->>U: Start session
  else Check fails
    I-->>A: Rejected
    A-->>U: No session
  end`,
    sourceDescription:
      'The identity service asks the user for a second factor. The web app starts a session only after verification. A rejected check ends without a session.',
    commonErrors: [
      'Moving Start session below end puts it on both paths, including the failure path.',
      'The challenge goes to the user, not the app. Check the arrowheads on the request and response.',
    ],
    relatedGuide: 'sign-in-messages-or-decisions',
    keywords: ['authentication', 'login', 'challenge', 'MFA', '2FA', 'verification'],
    visualKind: 'sequence',
  },
  {
    slug: 'sign-in-decisions',
    name: 'Sign-in retries and account recovery',
    kind: 'recipe',
    category: 'process-workflow',
    recommendedRank: 42,
    diagramType: 'Flowchart recipe',
    maturity: 'stable',
    summary:
      'Trace a failed login through a retry limit. Show when another attempt is available and when to offer recovery instead.',
    useWhen:
      'Use this flowchart to check the choices on an error screen. Start with a failed attempt and follow the return arrow. Compare a successful second attempt with another failure.',
    source: `flowchart TD
  Start([Sign in]) --> Check{Checks pass?}
  Check -->|Yes| Access[Grant access]
  Check -->|No| Limit{2 failures reached?}
  Limit -->|No| Retry[Try again]
  Retry --> Check
  Limit -->|Yes| Denied[Access denied]
  Denied --> Recover[Offer account recovery]`,
    sourceDescription:
      'A first failure allows one more attempt. A second failure leads to denial and an offer of account recovery. Only a successful check grants access.',
    commonErrors: [
      'Two attempts include the first try. Counting two retries instead adds a third attempt.',
      'Offering recovery does not complete it. A shortcut from the offer to Grant access would skip verification.',
    ],
    relatedGuide: 'sign-in-messages-or-decisions',
    keywords: ['login', 'retry', 'rejection', 'attempts', 'account recovery', 'decision tree'],
    visualKind: 'flow',
  },
  {
    slug: 'sign-in-architecture',
    name: 'Sign-in system boundaries',
    kind: 'recipe',
    category: 'software-systems',
    recommendedRank: 43,
    diagramType: 'Flowchart recipe',
    maturity: 'stable',
    summary:
      'Map the browser, gateway, application service, and external identity provider. Separate component ownership from the order of requests.',
    useWhen:
      'Use this map to agree on the scope of a system review. Count the links that cross the application boundary, then identify the component on each side.',
    source: `flowchart LR
  Browser["Browser"]
  subgraph App[Application boundary]
    Gateway["API gateway"] --- Service[Application service]
  end
  Provider["Identity provider"]
  Browser --- Gateway
  Gateway --- Provider`,
    sourceDescription:
      'The API gateway and application service sit inside the application boundary. The browser and identity provider sit outside it. Both connect to the gateway.',
    commonErrors: [
      'Declaring the provider inside the subgraph groups it with the application. Keep its declaration after end.',
      'A line shows a connection. Its position does not tell you which component sends a request first.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['login', 'architecture', 'gateway', 'identity provider', 'trust boundary'],
    visualKind: 'structure',
  },
  {
    slug: 'session-lifecycle',
    name: 'Session renewal, expiry, and sign-out',
    kind: 'recipe',
    category: 'process-workflow',
    recommendedRank: 44,
    diagramType: 'State diagram recipe',
    maturity: 'stable',
    summary:
      'Show how an active session can renew, expire, or end when the user signs out. Trace the path back to a new sign-in.',
    useWhen:
      'Use a state diagram to compare what the same event means at different times. Start at Active and follow renewal. Then start at SignedOut and look for a renewal arrow.',
    source: `stateDiagram-v2
  [*] --> SignedOut
  SignedOut --> Active: sign in
  Active --> ResetTimer: renew before expiry
  ResetTimer --> Active
  Active --> Expired: 30 minutes without renewal
  Expired --> SignedOut: request new sign-in
  Active --> SignedOut: sign out`,
    sourceDescription:
      'Renewal resets the timer and returns to Active. Without renewal the session expires after 30 minutes. Sign-out ends it immediately. Both routes require another sign-in to return to Active.',
    commonErrors: [
      'An arrow from Expired to Active labeled renew would allow a late renewal in this model.',
      'Keep sign-out separate from expiry. One follows a user action and the other follows a timer.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['login', 'logout', 'session timeout', 'expiration', 'renewal', 'state machine'],
    visualKind: 'flow',
  },
  {
    slug: 'purchase-approval',
    name: 'Purchase approval by amount',
    kind: 'recipe',
    category: 'process-workflow',
    recommendedRank: 45,
    diagramType: 'Flowchart recipe',
    maturity: 'stable',
    summary:
      'Check whether a manager can approve a purchase alone or must also ask Finance. Test the exact amount that triggers a second review.',
    useWhen:
      'Ask two reviewers to trace a purchase of 500. If one stops at the manager and the other asks Finance, read the wording in the amount diamond together.',
    source: `flowchart TD
  Request["Purchase 500"] --> First{"Manager approves?"}
  First -->|No| Reject[Decline]
  First -->|Yes| Limit{At least 500?}
  Limit -->|No| Approve[Approve]
  Limit -->|Yes| Second{"Finance approves?"}
  Second -->|Yes| Approve
  Second -->|No| Reject`,
    sourceDescription:
      'The manager reviews every purchase. At 500 or more, Finance must also agree. Either reviewer can decline the request.',
    commonErrors: [
      'More than 500 skips Finance at exactly 500. Use At least 500 to include that amount.',
      'A small purchase still needs the manager. Testing the amount before the first approval can create a shortcut.',
    ],
    relatedGuide: 'approval-thresholds',
    keywords: ['procurement', 'spending limit', 'expense', 'manager', 'finance'],
    visualKind: 'flow',
  },
  {
    slug: 'employee-onboarding',
    name: 'Employee onboarding schedule',
    kind: 'recipe',
    category: 'process-workflow',
    recommendedRank: 46,
    diagramType: 'Gantt chart recipe',
    maturity: 'stable',
    summary:
      'Plan equipment and paperwork for a new hire. Compare the first day of access when the teams work together or one after the other.',
    useWhen:
      'Find out which team can move the start date. Shortening a two-day equipment task will not help while the three-day paperwork task still sets the date.',
    source: `gantt
  title Onboarding
  dateFormat YYYY-MM-DD
  axisFormat %d
  tickInterval 1day
  todayMarker off
  section Setup
  IT equipment :kit, 2027-03-01, 2d
  HR paperwork :forms, 2027-03-01, 3d
  section Start
  Access :milestone, access, after kit forms, 0d`,
    sourceDescription:
      'IT and HR start on March 1. Equipment takes two days and paperwork takes three. Access starts on March 4, once both tasks finish.',
    commonErrors: [
      'Using after kit alone would allow access on March 3, while HR is still working. Include forms too.',
      'The Access milestone marks an instant. Giving it a duration can shift the marker away from the finish of the last task.',
    ],
    relatedGuide: 'release-dependencies',
    keywords: ['new employee', 'HR', 'IT', 'equipment', 'paperwork', 'first day'],
    visualKind: 'chart',
  },
  {
    slug: 'support-routing',
    name: 'Support ticket routing',
    kind: 'recipe',
    category: 'process-workflow',
    recommendedRank: 47,
    diagramType: 'Flowchart recipe',
    maturity: 'stable',
    summary:
      'Route billing, technical, and unclassified tickets to named teams. Keep the priority flag separate from the choice of queue.',
    useWhen:
      'Walk a new agent through an urgent billing request and a ticket with no clear topic. Both need an owner, even when the agent cannot classify the issue.',
    source: `flowchart TD
  Start([Ticket]) --> Urgent{Urgent?}
  Urgent -->|Yes| Flag[Flag priority]
  Flag --> Topic{Topic?}
  Urgent -->|No| Topic
  Topic -->|Billing| Billing["Accounts"]
  Topic -->|Technical| Tech["Help desk"]
  Topic -->|Other| Fallback["Service desk"]`,
    sourceDescription:
      'Urgent tickets get a priority flag. All tickets then go to Accounts for billing, Help desk for technical questions, or Service desk for anything else.',
    commonErrors: [
      'Ending the urgent path at Flag priority leaves the ticket unassigned. Connect it back to Topic.',
      'An Other branch needs a team that checks the queue. An endpoint named Unknown does not identify an owner.',
    ],
    relatedGuide: 'flowcharts',
    keywords: ['help desk', 'customer support', 'queue', 'priority', 'fallback'],
    visualKind: 'flow',
  },
  {
    slug: 'refund-decision',
    name: 'Refund eligibility and exclusions',
    kind: 'recipe',
    category: 'process-workflow',
    recommendedRank: 48,
    diagramType: 'Flowchart recipe',
    maturity: 'stable',
    summary:
      'Check a return on the last eligible day. See how an item exclusion changes the answer even when the request arrives on time.',
    useWhen:
      'Compare two requests for the same purchase. Hold the item type fixed and move the request date by one day. Then keep the date fixed and change the item type.',
    source: `flowchart TD
  Request["Request 2027-03-14"] --> Item{Excluded item?}
  Item -->|Yes| Reject[Not eligible]
  Item -->|No| Cutoff{By 2027-03-14 inclusive?}
  Cutoff -->|Yes| Accept[Eligible]
  Cutoff -->|No| Reject`,
    sourceDescription:
      'For a March 1 purchase, this example counts March 1 as day one of a 14-day window. A March 14 request qualifies unless the item is excluded. A March 15 request is too late.',
    commonErrors: [
      'Adding 14 days to March 1 gives March 15. When the purchase counts as day one, add only 13 days.',
      'An on-time request must still pass the item check. Do not send it straight to Eligible.',
    ],
    relatedGuide: 'approval-thresholds',
    keywords: ['returns', 'deadline', 'return window', 'exception', 'cutoff'],
    visualKind: 'flow',
  },
  {
    slug: 'customer-journey',
    name: 'Customer journey',
    kind: 'recipe',
    category: 'process-workflow',
    recommendedRank: 49,
    diagramType: 'User journey recipe',
    maturity: 'stable',
    summary:
      'Compare how a customer feels while browsing, paying, and receiving an order. Find the low point without changing the order of the steps.',
    useWhen:
      'Start a design review by naming the step you want to investigate. In this example the customer rates payment lowest. Ask what you would need to observe to explain that score.',
    source: `journey
  title Customer experience
  section Order
    Browse: 4: Customer
    Pay: 2: Customer
    Receive: 5: Customer`,
    sourceDescription:
      'The customer gives Browse 4 out of 5, Pay 2, and Receive 5. The score drops at payment and rises again at delivery.',
    commonErrors: [
      'Sorting by score puts payment before browsing. Keep the lines in the order the customer encounters them.',
      'Changing the actor on just one step assigns that score to someone else. Use the same actor for all three steps to follow one customer.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['checkout', 'payment', 'delivery', 'satisfaction', 'friction', 'UX'],
    visualKind: 'chart',
  },
  {
    slug: 'deployment-pipeline',
    name: 'Deployment pipeline',
    kind: 'recipe',
    category: 'software-systems',
    recommendedRank: 50,
    diagramType: 'Flowchart recipe',
    maturity: 'stable',
    summary:
      'Follow one build from staging to production. Check what happens when smoke tests fail or a reviewer declines the release.',
    useWhen:
      'Ask a reviewer to find every route into production. Trace each route backward to confirm that the team tested the same build it plans to ship.',
    source: `flowchart TD
  Build[Build artifact] --> Stage["Staging"]
  Stage --> Check{"Smoke tests"}
  Check -->|Fail| Stop[Stop promotion]
  Check -->|Pass| Approval{Manual approval?}
  Approval -->|No| Stop
  Approval -->|Yes| Live["Production"]`,
    sourceDescription:
      'The build enters staging. Failed smoke tests stop it there. After a pass, a reviewer can either stop the release or approve that build for production.',
    commonErrors: [
      'A second arrow from Staging straight to Production bypasses both checks.',
      'Adding a fresh build after approval changes what goes live. If the artifact changes, send it through staging again.',
    ],
    relatedGuide: 'flowcharts',
    keywords: ['CI', 'CD', 'continuous delivery', 'smoke tests', 'release pipeline'],
    visualKind: 'flow',
  },
  {
    slug: 'rollback-decision',
    name: 'Rollback decision',
    kind: 'recipe',
    category: 'software-systems',
    recommendedRank: 51,
    diagramType: 'Flowchart recipe',
    maturity: 'stable',
    summary:
      'Name the person who restores service and the check that confirms recovery. Send a failed restore or a failed check to the incident lead.',
    useWhen:
      'Rehearse a rollback where the previous version starts but customers still see errors. Find the person who needs to know and the check that caught the problem.',
    source: `flowchart TD
  Trigger["High error rate"] --> Restore["On-call engineer restores"]
  Restore -->|Failed| Escalate
  Restore -->|Restored| Verify{"Health check"}
  Verify -->|Fail| Escalate["Notify Incident lead"]
  Verify -->|Pass| Ready[Recovery confirmed]`,
    sourceDescription:
      'A high error rate prompts the on-call engineer to restore service. Only a passing health check confirms recovery. Either failure notifies the incident lead.',
    commonErrors: [
      'A successful restore can still leave customers unable to use the service. Keep the health check before Recovery confirmed.',
      'A failed restore never reaches the health check. Give it its own arrow to the escalation owner.',
    ],
    relatedGuide: 'flowcharts',
    keywords: ['restore service', 'on-call', 'health check', 'escalation', 'incident'],
    visualKind: 'flow',
  },
  {
    slug: 'data-import',
    name: 'Data import',
    kind: 'recipe',
    category: 'software-systems',
    recommendedRank: 52,
    diagramType: 'Flowchart recipe',
    maturity: 'stable',
    summary:
      'Show where each row of an order file goes. Separate rows with an order ID from those that need review.',
    useWhen:
      'Take two rows from the same file, one with an order ID and one without. Follow each row separately to see why a single file can produce two different outcomes.',
    source: `flowchart TD
  Read["CSV file"] --> Check{"Has order ID?"}
  Check -->|Yes| Accept["Orders"]
  Check -->|No| Review["Review queue"]`,
    sourceDescription:
      'A row with an order ID goes to Orders. A row without an ID goes only to the review queue. There is no direct route from the queue into Orders.',
    commonErrors: [
      'Checking the file header only tells you the column exists. The question here applies to each row.',
      'Connecting the review queue directly to Orders lets a row skip validation. Send corrected rows back to the check.',
    ],
    relatedGuide: 'flowcharts',
    keywords: ['CSV', 'order ID', 'row validation', 'review queue', 'ETL'],
    visualKind: 'flow',
  },
  {
    slug: 'team-structure',
    name: 'Team structure',
    kind: 'recipe',
    category: 'process-workflow',
    recommendedRank: 53,
    diagramType: 'Flowchart recipe',
    maturity: 'stable',
    summary:
      'Show whether two leads report to the same director or one manages the other. Compare the number of direct reports in each arrangement.',
    useWhen:
      'Review a proposed team change by following the incoming arrow for each role. The box at the other end names that person’s direct manager.',
    source: `flowchart TD
  Manager["Director"] --> First["Design lead"]
  Manager --> Second["Engineering lead"]`,
    sourceDescription:
      'The director manages the design lead and the engineering lead. The leads are peers. Neither manages the other.',
    commonErrors: [
      'Arrows point from manager to direct report here. Reversing just one arrow changes who appears to lead the team.',
      'A return arrow to the director would make someone their own manager through a chain of reports. Leave feedback links out of this chart.',
    ],
    relatedGuide: 'choosing-a-diagram',
    keywords: ['organizational chart', 'hierarchy', 'manager', 'reports', 'leadership'],
    visualKind: 'structure',
  },
  {
    slug: 'project-milestones',
    name: 'Project milestones',
    kind: 'recipe',
    category: 'process-workflow',
    recommendedRank: 54,
    diagramType: 'Timeline recipe',
    maturity: 'experimental',
    summary:
      'Put three dated events and their owners on one timeline. Reschedule a demo without shifting the kickoff or launch.',
    useWhen:
      'Use this view for a status meeting where people need dates and contacts. If a delay should move the launch automatically, use a Gantt chart with dependencies.',
    source: `timeline
  title Project milestones
  2027-03-01 : Kickoff - Product
  2027-03-08 : Demo - Design
  2027-03-15 : Launch - Engineering`,
    sourceDescription:
      'Product owns the March 1 kickoff, Design owns the March 8 demo, and Engineering owns the March 15 launch. Each event has its own date.',
    commonErrors: [
      'The visual form sorts dates. When editing source directly, move the whole line to keep the events in order.',
      'Equal spacing between events does not mean equal time between dates. Read the labels to compare gaps.',
    ],
    relatedGuide: 'milestones-or-dependencies',
    keywords: ['kickoff', 'demo', 'launch', 'owners', 'event dates', 'roadmap'],
    visualKind: 'flow',
  },
] as const satisfies readonly TemplateContent[];

export type TemplateSlug = (typeof templateContent)[number]['slug'];

export const diagramTemplates: readonly DiagramTemplate[] = templateContent.map((template) => ({
  ...template,
  ...taskMetadata[template.slug],
}));

export const stableTemplates = diagramTemplates.filter(
  (template) => template.maturity === 'stable',
);

export function getTemplate(slug: string): DiagramTemplate | undefined {
  return diagramTemplates.find((template) => template.slug === slug);
}
