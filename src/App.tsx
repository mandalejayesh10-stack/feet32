import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Menu, RotateCcw, Search, Sparkles, X } from 'lucide-react';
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
import { IntroBootCurtain } from './components/IntroBootCurtain';
import { DecisionGraphVisualizer } from './components/DecisionGraphVisualizer';
import { DriftLoopShowcase } from './components/DriftLoopShowcase';
import { LiveDriftPlayground } from './components/LiveDriftPlayground';
import { FloatingRovoDrawer } from './components/FloatingRovoDrawer';
import { CommandPalette } from './components/CommandPalette';
import {
  KineticMarquee,
  MagneticButton,
  MaskedHeadline,
  OdometerNumber,
  PrecisionCursor,
  ScrambleText,
} from './components/MotionPrimitives';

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
  const [scanPulseKey, setScanPulseKey] = useState<number>(0);
  const [introReplayKey, setIntroReplayKey] = useState<number>(0);
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false);
  const [flagsByIssue, setFlagsByIssue] = useState<
    Record<string, ConflictFlag[]>
  >(() => buildInitialFlags(SEEDED_ISSUES, SEEDED_DECISIONS));

  const mastheadRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef<HTMLDivElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const navIndicatorRef = useRef<HTMLSpanElement | null>(null);
  const navButtonRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
    jira: null,
    ledger: null,
    rovo: null,
    replay: null,
    forge: null,
  });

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

  // Sync active tab underline indicator position
  const syncNavIndicator = useCallback(
    (tab: TabId, immediate = false) => {
      const navEl = navRef.current;
      const indicator = navIndicatorRef.current;
      const btn = navButtonRefs.current[tab];
      if (!navEl || !indicator || !btn) return;

      const navRect = navEl.getBoundingClientRect();
      const btnRect = btn.getBoundingClientRect();
      if (navRect.width === 0 || btnRect.width === 0) return;

      const x = btnRect.left - navRect.left;
      const scaleX = btnRect.width / 100;
      const prefersReduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      if (immediate || prefersReduced) {
        gsap.set(indicator, { x, scaleX, opacity: 1 });
      } else {
        gsap.to(indicator, {
          x,
          scaleX,
          opacity: 1,
          duration: 0.52,
          ease: 'expo.out',
          overwrite: 'auto',
        });
      }
    },
    []
  );

  useEffect(() => {
    syncNavIndicator(activeTab, false);
    const onResize = () => syncNavIndicator(activeTab, true);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [activeTab, decisions.length, openFlagCount, syncNavIndicator]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => syncNavIndicator(activeTab, true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // Global Cmd/Ctrl+K Command Palette shortcut + Scroll-Linked Reading Progress Bar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };

    const updateProgress = () => {
      const bar = scrollProgressRef.current;
      if (!bar) return;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio =
        docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      bar.style.transform = `scaleX(${ratio})`;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    updateProgress();

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [activeTab, decisions.length, issues.length]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      document.documentElement.scrollTop = 0;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      ScrollTrigger.refresh();
      return;
    }

    const ctx = gsap.context(() => {
      if (mastheadRef.current) {
        gsap.fromTo(
          mastheadRef.current.querySelectorAll('[data-masthead-reveal]'),
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.06,
            ease: 'expo.out',
            clearProps: 'transform,opacity',
          }
        );
      }

      if (stageRef.current) {
        gsap.fromTo(
          stageRef.current,
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.56,
            ease: 'expo.out',
            clearProps: 'transform,opacity',
          }
        );
      }
    });

    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [activeTab]);

  const handleSelectTab = (tab: TabId) => {
    if (typeof window !== 'undefined' && window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      document.documentElement.scrollTop = 0;
    }
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setScanPulseKey((k) => k + 1);
  };

  const handleResetDemo = () => {
    setDecisions(SEEDED_DECISIONS);
    setIssues(SEEDED_ISSUES);
    setSelectedIssueKey(SEEDED_ISSUES[0].key);
    setDecisionCounter(15);
    setIssueCounter(430);
    setFlagsByIssue(buildInitialFlags(SEEDED_ISSUES, SEEDED_DECISIONS));
    setScanPulseKey((k) => k + 1);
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
    setScanPulseKey((k) => k + 1);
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
      setScanPulseKey((k) => k + 1);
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
    setScanPulseKey((k) => k + 1);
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
    setScanPulseKey((k) => k + 1);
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
    setScanPulseKey((k) => k + 1);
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
    setScanPulseKey((k) => k + 1);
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
      setScanPulseKey((k) => k + 1);
    }
  };

  const currentMeta = TAB_META[activeTab];
  const navOrder: TabId[] = ['jira', 'ledger', 'rovo', 'replay', 'forge'];

  const marqueeItems = useMemo(
    () => [
      `${activeDecisionCount} ACTIVE DECISIONS IN LEDGER`,
      `${decisions.length} IMMUTABLE LINEAGE RECORDS`,
      openFlagCount > 0
        ? `${openFlagCount} CONTRADICTION DRIFT ${openFlagCount === 1 ? 'FLAG' : 'FLAGS'} DETECTED`
        : 'ZERO OPEN DRIFT CONFLICTS',
      'CAPTURE → DETECT → RESOLVE → TRACE',
      'ATLASSIAN FORGE + ROVO HISTORIAN',
      'PRECISION-FIRST CONTRADICTION ENGINE',
    ],
    [activeDecisionCount, decisions.length, openFlagCount]
  );

  return (
    <div className="min-h-screen bg-[#F2ECDD] text-[#0F2438] flex flex-col overflow-x-clip">
      {/* Initial split-shutter boot transition */}
      <IntroBootCurtain
        decisionCount={decisions.length}
        replayKey={introReplayKey}
      />

      {/* Top reading progress rail */}
      <div
        ref={scrollProgressRef}
        data-scroll-progress="true"
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2.5px] bg-[#7EB2D8] origin-left z-50 pointer-events-none will-change-transform"
        style={{ transform: 'scaleX(0)' }}
      />

      {/* Pointer reticle overlay */}
      <PrecisionCursor />

      {/* Keyboard-First Quick-Jump Command Palette (Cmd/Ctrl+K) */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        decisions={decisions}
        issues={issues}
        onSelectTab={handleSelectTab}
        onSelectIssue={setSelectedIssueKey}
      />

      {/* Three-Zone Editorial Top Bar with GSAP Gliding Active Indicator */}
      <header className="sticky top-0 z-30 bg-[#F2ECDD]/95 backdrop-blur-sm border-b border-[#D4CBB8]">
        {/* Kinetic View-Switch Shutter Sweep */}
        <div
          key={`shutter-${activeTab}-${scanPulseKey}`}
          aria-hidden="true"
          className="view-shutter-bar absolute bottom-0 inset-x-0 h-[2px] bg-[#7EB2D8] pointer-events-none z-40"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3 sm:gap-6 lg:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleSelectTab('jira')}
            data-cursor-label="HOME"
            className="font-display text-[15px] sm:text-xl font-bold tracking-tight text-[#0F2438] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
          >
            Decision Drift Detector
          </button>

          {/* Zone 2: Clean Single-Line Editorial Navigation Links + Dual-Layer Roll + Gliding Indicator */}
          <nav
            ref={navRef}
            aria-label="Primary Views"
            className="hidden lg:flex items-center gap-7 relative py-1"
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
                  ref={(el) => {
                    navButtonRefs.current[tabId] = el;
                  }}
                  type="button"
                  onClick={() => handleSelectTab(tabId)}
                  aria-current={isActive ? 'page' : undefined}
                  data-cursor-label={meta.index}
                  className={`kinetic-roll-trigger py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer ${
                    isActive
                      ? 'text-[#0F2438]'
                      : 'text-[#4B5A6C] hover:text-[#0F2438]'
                  }`}
                >
                  <span className="kinetic-roll-clip">
                    <span className="kinetic-roll-primary">
                      {meta.navLabel}
                      {inlineCount !== undefined && (
                        <span
                          className={`ml-1.5 font-mono text-xs tabular-nums ${
                            tabId === 'jira' && openFlagCount > 0
                              ? 'text-[#B62020] font-semibold'
                              : 'text-[#4B5A6C]'
                          }`}
                        >
                          ({inlineCount})
                        </span>
                      )}
                    </span>
                    <span
                      className="kinetic-roll-clone text-[#0F2438]"
                      aria-hidden="true"
                    >
                      {meta.navLabel}
                      {inlineCount !== undefined && (
                        <span
                          className={`ml-1.5 font-mono text-xs tabular-nums ${
                            tabId === 'jira' && openFlagCount > 0
                              ? 'text-[#B62020] font-semibold'
                              : 'text-[#0F2438]'
                          }`}
                        >
                          ({inlineCount})
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
            <span
              ref={navIndicatorRef}
              aria-hidden="true"
              className="absolute bottom-0 left-0 h-[2.5px] w-[100px] bg-[#0F2438] origin-left pointer-events-none opacity-0 will-change-transform"
            />
          </nav>

          {/* Zone 3: Quick Jump + Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              data-cursor-label="JUMP"
              onClick={() => setPaletteOpen(true)}
              className="hidden md:inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md border border-[#D4CBB8] bg-[#F7F3E8] hover:border-[#0F2438] text-[#4B5A6C] hover:text-[#0F2438] transition-colors cursor-pointer min-h-[40px]"
              title="Quick Jump Command Palette (Cmd/Ctrl + K)"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Jump</span>
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#ECE4D2] text-[#0F2438]">
                ⌘K
              </kbd>
            </button>

            <MagneticButton
              type="button"
              rollLabel="Reset Demo"
              data-cursor-label="RESET"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs font-semibold tracking-wide bg-[#0F2438] text-[#F2ECDD] hover:bg-[#1B354F] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Demo</span>
            </MagneticButton>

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
                    className={`flex items-center justify-between py-3 text-left text-sm font-semibold min-h-[44px] cursor-pointer ${
                      isActive ? 'text-[#0F2438]' : 'text-[#4B5A6C]'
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
                            ? 'text-[#B62020] font-semibold'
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

      {/* Deep Ink Navy Editorial Masthead with High-Visibility Mouse-Warping GLSL Shader + 3D Lineage Field */}
      <section className="relative overflow-hidden bg-[#0F2438] text-[#F2ECDD] border-b border-[#1B354F]">
        <LineageConstellationCanvas
          decisionCount={decisions.length}
          openFlagCount={openFlagCount}
          scanPulseKey={scanPulseKey}
        />

        {/* Focused Left Contrast Scrim so Mid-to-Right WebGL Field Shines Vividly */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0F2438]/90 via-[#0F2438]/48 to-transparent pointer-events-none"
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
              <ScrambleText
                text={`${currentMeta.index}. ${currentMeta.navLabel}`}
                triggerKey={activeTab}
                className="tabular-nums font-semibold cursor-default"
              />
              <span aria-hidden="true" className="text-[#F2ECDD]/35">
                /
              </span>
              <span className="text-[#F2ECDD]/85">Atlassian Forge + Rovo</span>
              <span aria-hidden="true" className="text-[#F2ECDD]/35">
                /
              </span>
              <span className="text-[#F2ECDD]/85">Seeded Dataset Active</span>
            </div>

            <MaskedHeadline
              text={currentMeta.headline}
              triggerKey={activeTab}
              as="h1"
              className="editorial-headline text-3xl sm:text-4xl lg:text-[2.95rem] font-bold leading-[1.08] text-[#F2ECDD]"
            />

            <p
              data-masthead-reveal
              className="text-sm sm:text-base text-[#F2ECDD]/88 leading-relaxed max-w-2xl"
            >
              {currentMeta.subtitle}
            </p>
          </div>

          {/* Real Live Ledger Metrics Strip with Animated Odometer Roll-Up */}
          <div
            data-masthead-reveal
            className="mt-8 pt-6 border-t border-[#F2ECDD]/20 grid grid-cols-2 sm:grid-cols-4 gap-6"
          >
            <div>
              <div className="text-xs text-[#F2ECDD]/70">Active Decisions</div>
              <div className="mt-1 font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#F2ECDD]">
                <OdometerNumber
                  value={activeDecisionCount}
                  triggerKey={activeTab}
                />
              </div>
            </div>
            <div>
              <div className="text-xs text-[#F2ECDD]/70">Ledger Records</div>
              <div className="mt-1 font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#F2ECDD]">
                <OdometerNumber
                  value={decisions.length}
                  triggerKey={activeTab}
                />
              </div>
            </div>
            <div>
              <div className="text-xs text-[#F2ECDD]/70">Open Drift Flags</div>
              <div
                className={`mt-1 font-display text-2xl sm:text-3xl font-bold tabular-nums transition-colors duration-300 ${
                  openFlagCount > 0 ? 'text-[#F09A9A]' : 'text-[#7EB2D8]'
                }`}
              >
                <OdometerNumber value={openFlagCount} triggerKey={activeTab} />
              </div>
            </div>
            <div>
              <div className="text-xs text-[#F2ECDD]/70">Core Loop</div>
              <div className="mt-2 font-mono text-xs text-[#7EB2D8] font-semibold">
                <ScrambleText
                  text="Capture → Detect → Resolve → Trace"
                  triggerKey={activeTab}
                  durationMs={820}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live ticker strip */}
      <KineticMarquee items={marqueeItems} />

      {/* Main Workspace Stage */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        <div ref={stageRef}>
          {activeTab === 'jira' && (
            <div className="space-y-12">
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

              {/* Live decision-to-ticket topology graph */}
              <DecisionGraphVisualizer
                decisions={decisions}
                issues={issues}
                flagsByIssue={flagsByIssue}
                selectedIssueKey={selectedIssueKey}
                onInspectIssue={(key) => {
                  setSelectedIssueKey(key);
                  window.scrollTo({ top: 320, behavior: 'smooth' });
                }}
                onOpenLedger={() => handleSelectTab('ledger')}
              />

              {/* Keystroke-reactive contradiction sandbox */}
              <LiveDriftPlayground
                decisions={decisions}
                onPushToQueue={(input) => {
                  handleCreateIssue(input);
                  window.scrollTo({ top: 320, behavior: 'smooth' });
                }}
              />

              {/* Four-stage workflow breakdown */}
              <DriftLoopShowcase onNavigateTab={handleSelectTab} />
            </div>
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

      {/* Floating Rovo quick-trace widget */}
      <FloatingRovoDrawer
        decisions={decisions}
        onOpenFullRovo={() => handleSelectTab('rovo')}
      />

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#D4CBB8] bg-[#ECE4D2]/60 mt-auto">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#4B5A6C]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-display font-bold text-[#0F2438]">
              Decision Drift Detector
            </span>
            <span aria-hidden="true">·</span>
            <span>Structured Decision Ledger · Atlassian Forge &amp; Rovo</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setIntroReplayKey((k) => k + 1)}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#0F2438] hover:underline underline-offset-4 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              Replay Intro
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            {navOrder.map((tabId) => (
              <button
                key={tabId}
                type="button"
                onClick={() => handleSelectTab(tabId)}
                className="font-medium hover:text-[#0F2438] transition-colors whitespace-nowrap cursor-pointer"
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
