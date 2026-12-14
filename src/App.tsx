import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Menu, RotateCcw, X } from 'lucide-react';
import { SEEDED_DECISIONS, SEEDED_ISSUES } from './data/seededDataset';
import {
  ConflictFlag,
  Decision,
  JiraIssue,
  detectDriftForIssue,
  parseDecisionBlocks,
  supersedeDecision,
} from './domain/driftEngine';
import { JiraIssueSimulator } from './components/JiraIssueSimulator';
import { DecisionLedgerView } from './components/DecisionLedgerView';
import { RovoAgentPanel } from './components/RovoAgentPanel';
import { QuarterReplayView } from './components/QuarterReplayView';
import { ForgeArchitectureView } from './components/ForgeArchitectureView';
import { LineageConstellationCanvas } from './components/LineageConstellationCanvas';

gsap.registerPlugin(ScrollTrigger);

type TabId = 'jira' | 'ledger' | 'rovo' | 'replay' | 'forge';

interface TabMeta {
  id: TabId;
  index: string;
  navLabel: string;
  headline: string;
  subtitle: string;
}

const TAB_META: Record<TabId, TabMeta> = {
  jira: {
    id: 'jira',
    index: '01',
    navLabel: 'Issue Panel',
    headline: 'Detect contradiction drift before code is written.',
    subtitle:
      'Inspect live Jira tickets against the Decision Ledger. High-confidence contradictions surface with exact quotes, owners, and one-click resolution.',
  },
  ledger: {
    id: 'ledger',
    index: '02',
    navLabel: 'Decision Ledger',
    headline: 'An immutable record of every architectural choice.',
    subtitle:
      'Explicit decisions captured from Confluence pages, Jira comments, and issue actions—preserved with supersession chains and never silently overwritten.',
  },
  rovo: {
    id: 'rovo',
    index: '03',
    navLabel: 'Rovo Historian',
    headline: 'Trace the exact lineage behind why it exists.',
    subtitle:
      'Ask the Decision Historian Rovo agent why your stack looks the way it does and inspect original owners, dates, challenges, and written change rationales.',
  },
  replay: {
    id: 'replay',
    index: '04',
    navLabel: 'Q3 Replay',
    headline: 'Rework from last quarter, caught at ticket creation.',
    subtitle:
      'Three real-world Q3 rework scenarios replayed live through the precision-first drift engine using the seeded dataset.',
  },
  forge: {
    id: 'forge',
    index: '05',
    navLabel: 'Forge Spec',
    headline: 'Engineered natively for Atlassian Forge and Rovo.',
    subtitle:
      'Event triggers, Jira UI modules, Forge Storage ledger persistence, and Teamwork Graph hooks packaged in forge/manifest.yml.',
  },
};

function buildInitialFlags(
  issues: JiraIssue[],
  decisions: Decision[]
): Record<string, ConflictFlag[]> {
  const map: Record<string, ConflictFlag[]> = {};
  for (const issue of issues) {
    map[issue.key] = detectDriftForIssue(issue, decisions);
  }
  return map;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('jira');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [decisions, setDecisions] = useState<Decision[]>(SEEDED_DECISIONS);
  const [issues, setIssues] = useState<JiraIssue[]>(SEEDED_ISSUES);
  const [selectedIssueKey, setSelectedIssueKey] = useState<string>(
    SEEDED_ISSUES[0].key
  );
  const [decisionCounter, setDecisionCounter] = useState<number>(15);
  const [issueCounter, setIssueCounter] = useState<number>(430);
  const [flagsByIssue, setFlagsByIssue] = useState<
    Record<string, ConflictFlag[]>
  >(() => buildInitialFlags(SEEDED_ISSUES, SEEDED_DECISIONS));

  const mastheadRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const openFlagCount = useMemo(
    () =>
      Object.values(flagsByIssue)
        .flat()
        .filter((f) => f.status === 'open').length,
    [flagsByIssue]
  );

  const activeDecisionCount = useMemo(
    () => decisions.filter((d) => d.status === 'active').length,
    [decisions]
  );

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      if (mastheadRef.current) {
        gsap.fromTo(
          mastheadRef.current.querySelectorAll('[data-masthead-reveal]'),
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            stagger: 0.06,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      }

      if (stageRef.current) {
        gsap.fromTo(
          stageRef.current,
          { y: 14, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.45,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      }
    });

    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [activeTab]);

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleResetDemo = () => {
    setDecisions(SEEDED_DECISIONS);
    setIssues(SEEDED_ISSUES);
    setSelectedIssueKey(SEEDED_ISSUES[0].key);
    setDecisionCounter(15);
    setIssueCounter(430);
    setFlagsByIssue(buildInitialFlags(SEEDED_ISSUES, SEEDED_DECISIONS));
  };

  const handleCreateIssue = (input: {
    key?: string;
    summary: string;
    description: string;
    components: string[];
    reporter: string;
  }) => {
    const key = input.key ?? `ENG-${issueCounter}`;
    if (!input.key) setIssueCounter((c) => c + 1);

    const newIssue: JiraIssue = {
      key,
      summary: input.summary,
      description: input.description,
      components: input.components,
      reporter: input.reporter,
      createdAt: new Date().toISOString().slice(0, 10),
      status: 'Open',
      comments: [],
    };

    const detected = detectDriftForIssue(newIssue, decisions);
    setIssues((prev) => [newIssue, ...prev]);
    setFlagsByIssue((prev) => ({ ...prev, [key]: detected }));
    setSelectedIssueKey(key);
  };

  const handleAddComment = (issueKey: string, author: string, body: string) => {
    const today = new Date().toISOString().slice(0, 10);
    setIssues((prev) =>
      prev.map((issue) =>
        issue.key === issueKey
          ? {
              ...issue,
              comments: [
                ...issue.comments,
                {
                  id: `c-${Date.now()}`,
                  author,
                  body,
                  createdAt: today,
                },
              ],
            }
          : issue
      )
    );

    const targetIssue = issues.find((i) => i.key === issueKey);
    const nextId = `D-${decisionCounter}`;
    const parsed = parseDecisionBlocks(body, {
      nextId,
      sourceType: 'jira-comment',
      sourceLabel: `Jira ${issueKey} comment`,
      sourceLink: `https://your-site.atlassian.net/browse/${issueKey}`,
      owner: author,
      date: today,
      components: targetIssue?.components ?? [],
    });

    if (parsed.length > 0) {
      setDecisionCounter((c) => c + parsed.length);
      setDecisions((prev) => [...parsed, ...prev]);
    }
  };

  const handleMarkIssueAsDecision = (issue: JiraIssue) => {
    const nextId = `D-${decisionCounter}`;
    setDecisionCounter((c) => c + 1);

    const newDecision: Decision = {
      id: nextId,
      title: issue.summary,
      text: `Decision: ${issue.summary}. ${issue.description}`,
      sourceQuote: issue.description || issue.summary,
      sourceType: 'jira-issue-action',
      sourceLabel: `Jira ${issue.key} (Marked as Decision)`,
      sourceLink: `https://your-site.atlassian.net/browse/${issue.key}`,
      owner: issue.reporter,
      date: new Date().toISOString().slice(0, 10),
      status: 'active',
      components: issue.components,
      keywords: issue.summary
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 4)
        .slice(0, 10),
      chosenApproach: issue.summary,
      forbiddenAlternatives: [],
    };

    setDecisions((prev) => [newDecision, ...prev]);
    setActiveTab('ledger');
  };

  const handleAmendTicket = (
    issueKey: string,
    flagId: string,
    note: string
  ) => {
    setIssues((prev) =>
      prev.map((i) => (i.key === issueKey ? { ...i, status: 'Amended' } : i))
    );
    setFlagsByIssue((prev) => ({
      ...prev,
      [issueKey]: (prev[issueKey] ?? []).map((f) =>
        f.id === flagId
          ? { ...f, status: 'resolved-amended', resolutionNote: note }
          : f
      ),
    }));
  };

  const handleSupersedeDecision = (
    issueKey: string,
    flagId: string,
    decisionId: string,
    input: {
      reason: string;
      newTitle: string;
      chosenApproach: string;
      author: string;
    }
  ) => {
    const newId = `D-${decisionCounter}`;
    setDecisionCounter((c) => c + 1);

    const { decisions: updatedDecisions, created } = supersedeDecision(
      decisions,
      decisionId,
      {
        newId,
        newTitle: input.newTitle,
        newText: `Decision: Adopt ${input.chosenApproach}. Reason: ${input.reason}`,
        chosenApproach: input.chosenApproach,
        forbiddenAlternatives: [],
        reason: input.reason,
        author: input.author,
        date: new Date().toISOString().slice(0, 10),
        sourceLink: `https://your-site.atlassian.net/browse/${issueKey}`,
        sourceLabel: `Jira ${issueKey} (Supersession)`,
      }
    );

    setDecisions(updatedDecisions);
    setFlagsByIssue((prev) => ({
      ...prev,
      [issueKey]: (prev[issueKey] ?? []).map((f) =>
        f.id === flagId
          ? {
              ...f,
              status: 'resolved-superseded',
              resolutionNote: `Superseded ${decisionId} -> ${created.id}: ${input.reason}`,
            }
          : f
      ),
    }));
  };

  const handleDismissFlag = (issueKey: string, flagId: string) => {
    setFlagsByIssue((prev) => ({
      ...prev,
      [issueKey]: (prev[issueKey] ?? []).map((f) =>
        f.id === flagId
          ? {
              ...f,
              status: 'dismissed',
              resolutionNote: 'Dismissed by engineer',
            }
          : f
      ),
    }));
  };

  const handleCaptureDecisionBlock = (input: {
    rawText: string;
    sourceType: 'confluence-page' | 'jira-comment';
    sourceLabel: string;
    owner: string;
    components: string[];
  }) => {
    const nextId = `D-${decisionCounter}`;
    const parsed = parseDecisionBlocks(input.rawText, {
      nextId,
      sourceType: input.sourceType,
      sourceLabel: input.sourceLabel,
      sourceLink:
        'https://your-site.atlassian.net/wiki/spaces/ENG/pages/captured',
      owner: input.owner,
      date: new Date().toISOString().slice(0, 10),
      components: input.components,
    });
    if (parsed.length > 0) {
      setDecisionCounter((c) => c + parsed.length);
      setDecisions((prev) => [...parsed, ...prev]);
    }
  };

  const currentMeta = TAB_META[activeTab];
  const navOrder: TabId[] = ['jira', 'ledger', 'rovo', 'replay', 'forge'];

  return (
    <div className="min-h-screen bg-[#F2ECDD] text-[#0F2438] flex flex-col overflow-x-clip">
      {/* Three-Zone Editorial Top Bar */}
      <header className="sticky top-0 z-30 bg-[#F2ECDD]/95 border-b border-[#D4CBB8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3 sm:gap-6 lg:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleSelectTab('jira')}
            className="font-display text-[15px] sm:text-xl font-semibold tracking-normal text-[#0F2438] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
          >
            Decision Drift Detector
          </button>

          {/* Zone 2: Clean Single-Line Editorial Navigation Links */}
          <nav
            aria-label="Primary Views"
            className="hidden lg:flex items-center gap-7"
          >
            {navOrder.map((tabId) => {
              const meta = TAB_META[tabId];
              const isActive = activeTab === tabId;
              const inlineCount =
                tabId === 'jira' && openFlagCount > 0
                  ? openFlagCount
                  : tabId === 'ledger'
                    ? decisions.length
                    : undefined;

              return (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => handleSelectTab(tabId)}
                  data-active={isActive}
                  className={`nav-underline py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#0F2438]'
                      : 'text-[#4B5A6C] hover:text-[#0F2438]'
                  }`}
                >
                  {meta.navLabel}
                  {inlineCount !== undefined && (
                    <span
                      className={`ml-1.5 font-mono text-xs tabular-nums ${
                        tabId === 'jira' && openFlagCount > 0
                          ? 'text-[#B62020] font-bold'
                          : 'text-[#4B5A6C]'
                      }`}
                    >
                      ({inlineCount})
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs font-semibold tracking-wide bg-[#0F2438] text-[#F2ECDD] hover:bg-[#1B354F] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset Demo
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#D4CBB8] text-[#0F2438] hover:bg-[#ECE4D2] transition-colors cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Responsive Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#D4CBB8] bg-[#F7F3E8] px-5 py-4">
            <nav className="flex flex-col divide-y divide-[#D4CBB8]">
              {navOrder.map((tabId) => {
                const meta = TAB_META[tabId];
                const isActive = activeTab === tabId;
                const inlineCount =
                  tabId === 'jira' && openFlagCount > 0
                    ? openFlagCount
                    : tabId === 'ledger'
                      ? decisions.length
                      : undefined;

                return (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => handleSelectTab(tabId)}
                    className={`flex items-center justify-between py-3 text-left text-sm font-medium min-h-[44px] cursor-pointer ${
                      isActive ? 'text-[#0F2438] font-semibold' : 'text-[#4B5A6C]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="font-mono text-xs text-[#4B5A6C] tabular-nums">
                        {meta.index}.
                      </span>
                      <span>{meta.navLabel}</span>
                    </span>
                    {inlineCount !== undefined && (
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          tabId === 'jira' && openFlagCount > 0
                            ? 'text-[#B62020] font-bold'
                            : 'text-[#4B5A6C]'
                        }`}
                      >
                        {inlineCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      {/* Deep Ink Navy Editorial Masthead with Ambient Three.js Lineage Field */}
      <section className="relative overflow-hidden bg-[#0F2438] text-[#F2ECDD] border-b border-[#1B354F]">
        <LineageConstellationCanvas
          decisionCount={decisions.length}
          openFlagCount={openFlagCount}
        />

        {/* Measured Contrast Scrim for Guaranteed Legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0F2438] via-[#0F2438]/90 to-[#0F2438]/45 pointer-events-none"
        />

        <div
          ref={mastheadRef}
          className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-10 sm:py-12"
        >
          <div className="max-w-3xl space-y-4">
            <div
              data-masthead-reveal
              className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#7EB2D8]"
            >
              <span className="tabular-nums">{currentMeta.index}.</span>
              <span>{currentMeta.navLabel}</span>
              <span aria-hidden="true" className="text-[#F2ECDD]/35">
                /
              </span>
              <span className="text-[#F2ECDD]/80">Atlassian Forge + Rovo</span>
              <span aria-hidden="true" className="text-[#F2ECDD]/35">
                /
              </span>
              <span className="text-[#F2ECDD]/80">Seeded Dataset Active</span>
            </div>

            <h1
              data-masthead-reveal
              className="editorial-headline text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold leading-[1.08] text-[#F2ECDD]"
            >
              {currentMeta.headline}
            </h1>

            <p
              data-masthead-reveal
              className="text-sm sm:text-base text-[#F2ECDD]/80 leading-relaxed max-w-2xl"
            >
              {currentMeta.subtitle}
            </p>
          </div>

          {/* Real Live Ledger Metrics Strip (Zero Fabricated Numbers) */}
          <div
            data-masthead-reveal
            className="mt-8 pt-6 border-t border-[#F2ECDD]/15 grid grid-cols-2 sm:grid-cols-4 gap-6"
          >
            <div>
              <div className="text-xs text-[#F2ECDD]/60">Active Decisions</div>
              <div className="mt-1 font-display text-2xl sm:text-3xl font-semibold tabular-nums text-[#F2ECDD]">
                {activeDecisionCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#F2ECDD]/60">Ledger Records</div>
              <div className="mt-1 font-display text-2xl sm:text-3xl font-semibold tabular-nums text-[#F2ECDD]">
                {decisions.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#F2ECDD]/60">Open Drift Flags</div>
              <div
                className={`mt-1 font-display text-2xl sm:text-3xl font-semibold tabular-nums ${
                  openFlagCount > 0 ? 'text-[#F09A9A]' : 'text-[#7EB2D8]'
                }`}
              >
                {openFlagCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#F2ECDD]/60">Core Loop</div>
              <div className="mt-2 font-mono text-xs text-[#7EB2D8] tracking-tight">
                Capture → Detect → Resolve → Trace
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Workspace Stage */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        <div ref={stageRef}>
          {activeTab === 'jira' && (
            <JiraIssueSimulator
              issues={issues}
              decisions={decisions}
              flagsByIssue={flagsByIssue}
              selectedIssueKey={selectedIssueKey}
              onSelectIssue={setSelectedIssueKey}
              onCreateIssue={handleCreateIssue}
              onAddComment={handleAddComment}
              onMarkIssueAsDecision={handleMarkIssueAsDecision}
              onAmendTicket={handleAmendTicket}
              onSupersedeDecision={handleSupersedeDecision}
              onDismissFlag={handleDismissFlag}
            />
          )}

          {activeTab === 'ledger' && (
            <DecisionLedgerView
              decisions={decisions}
              onCaptureDecisionBlock={handleCaptureDecisionBlock}
            />
          )}

          {activeTab === 'rovo' && <RovoAgentPanel decisions={decisions} />}

          {activeTab === 'replay' && <QuarterReplayView />}

          {activeTab === 'forge' && <ForgeArchitectureView />}
        </div>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#D4CBB8] bg-[#ECE4D2]/60 mt-auto">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#4B5A6C]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-display font-semibold text-[#0F2438]">
              Decision Drift Detector
            </span>
            <span aria-hidden="true">·</span>
            <span>Structured Decision Ledger for Atlassian Forge &amp; Rovo</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            {navOrder.map((tabId) => (
              <button
                key={tabId}
                type="button"
                onClick={() => handleSelectTab(tabId)}
                className="hover:text-[#0F2438] transition-colors whitespace-nowrap cursor-pointer"
              >
                {TAB_META[tabId].navLabel}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
