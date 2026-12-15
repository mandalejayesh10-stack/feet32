# Decision Drift Detector

Built for the **Atlassian Codegeist Hackathon** (Forge + Rovo) · **Live Demo:** [https://codegeist.ai.studio](https://codegeist.ai.studio)

Most engineering teams don't lose technical decisions because nobody wrote them down. They lose them because a decision sits in an old Confluence page or a buried Jira comment, the person who made it moves on, and two months later someone files a ticket proposing the exact thing the team already ruled out.

**Decision Drift Detector** turns explicit decisions into structured records inside a Forge-backed Decision Ledger, checks new and edited Jira issues against active decisions, and flags contradictions right inside the Jira issue panel before anyone writes code.

---

## How the Solution Works

The app follows a four-step loop: **Capture -> Detect -> Resolve -> Trace**.

1. **Capture (explicit only):** Instead of trying to guess decisions from random chat messages, the parser only records lines explicitly marked with `Decision:` in Jira comments or Confluence pages, or tickets promoted via the **Mark as Decision** Jira issue action.
2. **Detect:** Whenever a Jira issue is created or updated (`avi:jira:created:issue`, `avi:jira:updated:issue`), the detector checks it against active ledger records. If it finds a high-confidence contradiction, it shows a flag in the `jira:issuePanel` quoting the original decision, author, date, and source link. If the ticket aligns, it stays silent.
3. **Resolve without erasing history:** Engineers can amend the ticket to match the decision, dismiss the flag, or formally **supersede** the old decision with a written reason. Superseded records stay in the ledger permanently with `supersedes` / `supersededBy` links.
4. **Trace via Rovo:** A custom Rovo agent (**Decision Historian**) lets anyone ask *"Why do we use pgvector instead of Pinecone?"* and pulls the full timeline—who made the original call, why, and what replaced it.

---

## Algorithm Breakdown

All core logic lives in `src/domain/driftEngine.ts` (and mirrors in `forge/`) so it is deterministic, fast, and unit-tested without needing an external LLM call for every ticket edit.

### 1. Explicit Block Parsing (`parseDecisionBlocks`)
- Splits incoming Confluence/Jira text by line and looks for lines matching `Decision: ...` (including bulleted lists).
- Pulls multi-line continuations until an empty line or a metadata heading (`Context:`, `Rationale:`, `Status:`, `Owner:`).
- Extracts normalized keywords (`>= 4` chars), grabs the first clause as `chosenApproach`, and scans negation patterns (`do not`, `never`, `avoid`, `instead of`, `not`) to populate `forbiddenAlternatives`.

### 2. Precision-First Contradiction Detection (`detectDriftForIssue`)
We intentionally favored **precision over recall** so developers don't start ignoring noisy warnings.
- Filters the ledger down to `status === 'active'` decisions.
- **Scope gate:** Skips a decision unless either a Jira component matches or the ticket text shares at least 2 keywords with the decision.
- **Pass 1 (Forbidden alternative check):** Splits the ticket summary + description into sentences. If a sentence mentions one of the decision's `forbiddenAlternatives` *and* does not negate it itself (ignoring phrases like *"do not use Pinecone"* or *"avoid Kafka"*), it records that exact sentence as `ticketEvidence`.
- **Pass 2 (Chosen approach reversal):** If Pass 1 finds nothing, it checks whether any sentence pairs tokens from the decision's `chosenApproach` with replacement verbs (`replace`, `remove`, `drop`, `migrate away from`, `move off`, `deprecate`, `rip out`).
- Only emits a `ConflictFlag` when concrete sentence-level evidence is found.

### 3. Immutable Supersession & Lineage Graph (`supersedeDecision`, `traceDecisionLineage`)
- Superseding marks the old record `superseded`, sets `supersededBy` on the old record and `supersedes` on the new one, and stores the written reason on both.
- When Rovo queries the ledger, each decision is scored against the prompt (+100 exact ID match, +40 chosen approach match, +25 text match, +20 forbidden alternative match, +15 per keyword hit).
- Starting from the top match, the tracer walks backward along `supersedes` links (using a `visited` set to guard against cycles) to find the origin, then walks forward along `supersededBy` links to build the chronological chain.

---

## Why Use It

- **Catches rework early:** Flags conflicting architecture at ticket creation instead of a week later during PR or security review (the included Q3 Replay demonstrates 14 engineering days saved across 3 real-world conflict patterns).
- **No alert fatigue:** Silent on aligned tickets and backed by exact source quotes rather than vague confidence scores.
- **Survives team turnover:** Keeps the reasoning behind technical choices searchable even after original authors leave.
- **Native to Atlassian:** Built directly on Forge triggers, Jira UI modules, Forge Storage, Rovo agent actions, and an optional Teamwork Graph hook (`ENABLE_TEAMWORK_GRAPH=true`).

---

## How We Built It (Team of Two)

We built this as a two-person team working side by side throughout Codegeist:

- **Core Engine & Forge Runtime:** Designed the deterministic drift detection algorithm (`parseDecisionBlocks`, `detectDriftForIssue`, supersession chains, and lineage traversal), wrote the unit test suite, and wired up the Forge manifest, Jira/Confluence triggers, Forge Storage ledger, and Rovo Decision Historian actions.
- **Custom UI & Interactive Experience:** Built the React + TypeScript interface, Jira issue panel simulator, live decision-to-ticket topology radar, keystroke contradiction sandbox, Q3 rework replay, and responsive layout polish.
- **Working Side by Side:** We defined the shared TypeScript interfaces (`Decision`, `ConflictFlag`, `LineageTrace`) together up front so frontend and Forge backend could move in parallel without blocking each other, then paired on conflict edge cases, false-positive filtering, and end-to-end testing against the seeded Q3 scenarios.

---

## Architecture & Project Structure

The repo is split cleanly into two layers: the **Forge runtime backend** (`forge/`) and the **interactive React + TypeScript frontend** (`src/`), which compiles into `dist/` as the Forge Custom UI bundle and also runs standalone for demos.

```text
Jira / Confluence Event
   │
   ├─► forge/src/triggers/        (captures "Decision:" blocks & checks ticket edits)
   │        │
   │        ▼
   ├─► driftEngine.ts             (deterministic parser, conflict matcher & lineage tracer)
   │        │
   │        ▼
   ├─► forge/src/services/        (Forge Storage ledger + optional Teamwork Graph edges)
   │        │
   ├─► forge/src/resolvers/       (serves active flags & resolution actions to Jira panel)
   └─► forge/src/agents/          (Rovo Decision Historian lineage queries)
```

### Directory Breakdown

```text
.
├── src/                                  # Frontend app & Forge Custom UI source
│   ├── domain/
│   │   ├── driftEngine.ts                # Core parsing, drift detection, supersession & lineage engine
│   │   └── driftEngine.test.ts           # Unit tests for all four engine behaviors
│   ├── data/
│   │   └── seededDataset.ts              # Labelled demo decisions, Jira tickets & Q3 replay scenarios
│   ├── components/
│   │   ├── JiraIssueSimulator.tsx        # Jira issue queue, Forge issue panel & conflict resolution UI
│   │   ├── DecisionLedgerView.tsx        # Searchable immutable ledger & Confluence block capture
│   │   ├── RovoAgentPanel.tsx            # Decision Historian chat & lineage chain viewer
│   │   ├── QuarterReplayView.tsx         # Live replay of 3 Q3 rework tickets against active rules
│   │   ├── DecisionGraphVisualizer.tsx   # Interactive decision-to-ticket topology & conflict radar
│   │   ├── LiveDriftPlayground.tsx       # Keystroke-reactive contradiction tester
│   │   ├── DriftLoopShowcase.tsx         # Four-stage workflow walkthrough
│   │   ├── FloatingRovoDrawer.tsx        # Quick-trace Rovo widget accessible from any tab
│   │   ├── CommandPalette.tsx            # Keyboard-first quick jump (Cmd/Ctrl + K)
│   │   ├── ForgeArchitectureView.tsx     # Forge module overview & CLI deploy helper
│   │   ├── LineageConstellationCanvas.tsx # WebGL background constellation & topographic shader
│   │   ├── MotionPrimitives.tsx          # Shared UI interaction primitives
│   │   └── IntroBootCurtain.tsx          # Initial load transition shutter
│   ├── App.tsx                           # Application shell, navigation & shared ledger state
│   └── index.css                         # Tailwind theme tokens & UI animations
│
├── forge/                                # Native Atlassian Forge application
│   ├── manifest.yml                      # Forge triggers, Jira modules, Rovo agent & permissions
│   └── src/
│       ├── triggers/
│       │   ├── issueTrigger.ts           # Runs drift detection on Jira issue create/update
│       │   ├── commentTrigger.ts         # Extracts "Decision:" blocks from Jira comments
│       │   └── confluenceTrigger.ts      # Extracts "Decision:" blocks from Confluence pages
│       ├── resolvers/
│       │   └── issuePanelResolver.ts     # Bridge between Jira issue panel UI and Forge Storage
│       ├── agents/
│       │   └── decisionHistorian.ts      # Rovo agent actions (trace-decision-lineage, search)
│       ├── services/
│       │   ├── ledgerStore.ts            # Forge Storage persistence for decisions & flags
│       │   └── teamworkGraph.ts          # Optional DECIDES_FOR / SUPERSEDES / FLAGGED_ON edges
│       └── domain/
│           ├── driftEngine.ts            # Shared deterministic drift logic for Forge runtime
│           └── types.ts                  # Shared TypeScript interfaces
│
├── package.json                          # Frontend scripts & dependencies
└── vite.config.ts                        # Vite build config outputting Custom UI to dist/
```

---

## Run Locally

Requires **Node.js 20+** and npm.

> **Live Demo:** If you don't want to set it up locally (or run into local environment issues), you can try the hosted version directly at [https://codegeist.ai.studio](https://codegeist.ai.studio).

```bash
# 1. Clone the repo
git clone <your-repo-url>
cd <repo-folder>

# 2. Install dependencies
npm install

# 3. Run unit tests & typecheck
npm run test
npm run lint

# 4. Start the local dev server (http://localhost:3000)
npm run dev
```

To create a production bundle:

```bash
npm run build
npm run preview
```

---

## Deploy to Atlassian Forge

Make sure you have the [Forge CLI](https://developer.atlassian.com/platform/forge/cli-reference/) installed and logged in (`forge login`).

```bash
# Build the Custom UI bundle first
npm run build

# Build and deploy the Forge app
cd forge
npm install
npm run build
forge register
forge deploy
forge install
```
