import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  GitBranch,
  MessageSquarePlus,
  Plus,
  ShieldAlert,
  UserCheck,
  X,
} from 'lucide-react';
import { ConflictFlag, Decision, JiraIssue } from '../domain/driftEngine';
import { DEMO_CONFLICT_PRESET } from '../data/seededDataset';
import {
  MagneticButton,
  ScrambleText,
  SpotlightSurface,
} from './MotionPrimitives';

interface JiraIssueSimulatorProps {
  issues: JiraIssue[];
  decisions: Decision[];
  flagsByIssue: Record<string, ConflictFlag[]>;
  selectedIssueKey: string;
  onSelectIssue: (key: string) => void;
  onCreateIssue: (issue: {
    key?: string;
    summary: string;
    description: string;
    components: string[];
    reporter: string;
  }) => void;
  onAddComment: (issueKey: string, author: string, body: string) => void;
  onMarkIssueAsDecision: (issue: JiraIssue) => void;
  onAmendTicket: (issueKey: string, flagId: string, note: string) => void;
  onSupersedeDecision: (
    issueKey: string,
    flagId: string,
    decisionId: string,
    input: {
      reason: string;
      newTitle: string;
      chosenApproach: string;
      author: string;
    }
  ) => void;
  onDismissFlag: (issueKey: string, flagId: string) => void;
}

export const JiraIssueSimulator: React.FC<JiraIssueSimulatorProps> = ({
  issues,
  flagsByIssue,
  selectedIssueKey,
  onSelectIssue,
  onCreateIssue,
  onAddComment,
  onMarkIssueAsDecision,
  onAmendTicket,
  onSupersedeDecision,
  onDismissFlag,
}) => {
  const [showNewForm, setShowNewForm] = useState(false);
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [componentsText, setComponentsText] = useState('ai-search, rag');

  const [commentBody, setCommentBody] = useState('');
  const [supersedeFlagId, setSupersedeFlagId] = useState<string | null>(null);
  const [supersedeReason, setSupersedeReason] = useState(
    'Exceeds 10M vector scale target; latency SLA requires dedicated managed vector index with SOC2 BAA.'
  );
  const [supersedeApproach, setSupersedeApproach] =
    useState('Pinecone Dedicated');
  const [scanRunId, setScanRunId] = useState(0);

  const detailRef = useRef<HTMLDivElement | null>(null);
  const newFormRef = useRef<HTMLFormElement | null>(null);
  const supersedeFormRef = useRef<HTMLDivElement | null>(null);

  const selectedIssue =
    issues.find((i) => i.key === selectedIssueKey) ?? issues[0];
  const flags = selectedIssue ? flagsByIssue[selectedIssue.key] ?? [] : [];
  const openFlags = flags.filter((f) => f.status === 'open');
  const resolvedFlags = flags.filter((f) => f.status !== 'open');

  // Animate issue blocks and run scan sweep when selection or flag state changes
  useEffect(() => {
    setScanRunId((n) => n + 1);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !detailRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        detailRef.current!.querySelectorAll('[data-issue-block]'),
        { y: 16, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.56,
          stagger: 0.06,
          ease: 'expo.out',
          clearProps: 'transform,opacity',
        }
      );

      const evidenceItems = detailRef.current!.querySelectorAll(
        '[data-evidence-reveal]'
      );
      if (evidenceItems.length > 0) {
        gsap.fromTo(
          evidenceItems,
          { y: 12, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.52,
            stagger: 0.08,
            delay: 0.14,
            ease: 'expo.out',
            clearProps: 'transform,opacity',
          }
        );
      }
    }, detailRef);

    return () => ctx.revert();
  }, [selectedIssue?.key, openFlags.length]);

  useEffect(() => {
    if (!showNewForm || !newFormRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tween = gsap.fromTo(
      newFormRef.current,
      { y: -8, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.36, ease: 'expo.out', clearProps: 'transform,opacity' }
    );
    return () => {
      tween.kill();
    };
  }, [showNewForm]);

  useEffect(() => {
    if (!supersedeFlagId || !supersedeFormRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tween = gsap.fromTo(
      supersedeFormRef.current,
      { y: 10, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.38, ease: 'expo.out', clearProps: 'transform,opacity' }
    );
    return () => {
      tween.kill();
    };
  }, [supersedeFlagId]);

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;
    onCreateIssue({
      summary: summary.trim(),
      description: description.trim(),
      components: componentsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      reporter: 'Alex Rivera',
    });
    setSummary('');
    setDescription('');
    setShowNewForm(false);
  };

  const handleCreateDemoConflict = () => {
    const exists = issues.some((i) => i.key === DEMO_CONFLICT_PRESET.key);
    if (exists) {
      onSelectIssue(DEMO_CONFLICT_PRESET.key);
      setScanRunId((n) => n + 1);
      return;
    }
    onCreateIssue(DEMO_CONFLICT_PRESET);
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIssue || !commentBody.trim()) return;
    onAddComment(selectedIssue.key, 'Alex Rivera', commentBody.trim());
    setCommentBody('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Column: Jira Issue Queue */}
      <aside className="lg:col-span-4 bg-[#F7F3E8] border border-[#D4CBB8] rounded-lg overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[#D4CBB8] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F2438]">
                Jira Issue Queue
              </h2>
              <p className="text-xs text-[#4B5A6C] mt-0.5 tabular-nums">
                {issues.length} tracked {issues.length === 1 ? 'ticket' : 'tickets'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewForm((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-md border border-[#D4CBB8] bg-[#F2ECDD] hover:border-[#0F2438] hover:bg-[#ECE4D2] text-[#0F2438] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              New Ticket
            </button>
          </div>

          <MagneticButton
            type="button"
            rollLabel="Demo Step 2"
            data-cursor-label="SCAN"
            onClick={handleCreateDemoConflict}
            className="kinetic-link w-full flex items-center justify-between gap-3 px-4 py-3 rounded-md bg-[#0F2438] hover:bg-[#1B354F] text-[#F2ECDD] text-xs font-semibold transition-colors cursor-pointer min-h-[44px] text-left"
          >
            <span className="leading-snug">
              Demo Step 2: Create Conflicting Ticket (ENG-429)
            </span>
            <ArrowUpRight
              className="kinetic-arrow w-4 h-4 text-[#7EB2D8] shrink-0"
              aria-hidden="true"
            />
          </MagneticButton>

          {showNewForm && (
            <form
              ref={newFormRef}
              onSubmit={handleCreateCustom}
              className="pt-4 border-t border-[#D4CBB8] space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-[#4B5A6C] mb-1">
                  Ticket Summary
                </label>
                <input
                  type="text"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="e.g. Store JWT in localStorage"
                  className="w-full text-sm px-3.5 py-2.5 rounded-md border border-[#D4CBB8] bg-[#F2ECDD] text-[#0F2438] placeholder:text-[#4B5A6C]/70"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4B5A6C] mb-1">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the proposed technical approach..."
                  rows={3}
                  className="w-full text-sm px-3.5 py-2.5 rounded-md border border-[#D4CBB8] bg-[#F2ECDD] text-[#0F2438] placeholder:text-[#4B5A6C]/70"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4B5A6C] mb-1">
                  Components
                </label>
                <input
                  type="text"
                  value={componentsText}
                  onChange={(e) => setComponentsText(e.target.value)}
                  placeholder="ai-search, rag"
                  className="w-full text-sm font-mono px-3.5 py-2.5 rounded-md border border-[#D4CBB8] bg-[#F2ECDD] text-[#0F2438] placeholder:text-[#4B5A6C]/70"
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowNewForm(false)}
                  className="text-xs font-semibold px-3 py-2 text-[#4B5A6C] hover:text-[#0F2438] cursor-pointer min-h-[40px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="text-xs font-semibold px-4 py-2 rounded-md bg-[#0F2438] hover:bg-[#1B354F] text-[#F2ECDD] transition-colors cursor-pointer min-h-[40px]"
                >
                  Create &amp; Scan
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Queue Rows */}
        <div className="divide-y divide-[#D4CBB8]">
          {issues.map((issue) => {
            const issueOpenFlags = (flagsByIssue[issue.key] ?? []).filter(
              (f) => f.status === 'open'
            );
            const isSelected = issue.key === selectedIssue?.key;
            return (
              <button
                key={issue.key}
                type="button"
                data-cursor-label="VIEW"
                onClick={() => onSelectIssue(issue.key)}
                className={`w-full text-left px-5 sm:px-6 py-4 transition-all duration-300 expo-transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#0F2438] text-[#F2ECDD]'
                    : 'bg-[#F7F3E8] hover:bg-[#ECE4D2] hover:pl-7 text-[#0F2438]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      isSelected ? 'text-[#7EB2D8]' : 'text-[#0F2438]'
                    }`}
                  >
                    {issue.key}
                  </span>
                  {issueOpenFlags.length > 0 ? (
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold ${
                        isSelected ? 'text-[#F09A9A]' : 'text-[#B62020]'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      Drift Flag
                    </span>
                  ) : (
                    <span
                      className={`text-xs ${
                        isSelected ? 'text-[#F2ECDD]/70' : 'text-[#4B5A6C]'
                      }`}
                    >
                      {issue.status}
                    </span>
                  )}
                </div>
                <p
                  className={`text-sm font-semibold mt-1.5 leading-snug line-clamp-2 ${
                    isSelected ? 'text-[#F2ECDD]' : 'text-[#0F2438]'
                  }`}
                >
                  {issue.summary}
                </p>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Column: Selected Issue Sheet + Forge Issue Panel + Comments */}
      <div ref={detailRef} className="lg:col-span-8 space-y-6">
        {selectedIssue ? (
          <>
            {/* Selected Jira Ticket Reading Sheet with Cursor Spotlight, 3D Tilt & Reticles */}
            <SpotlightSurface
              as="article"
              tilt
              reticle
              data-issue-block
              className="bg-[#F7F3E8] border border-[#D4CBB8] hover:border-[#0F2438]/45 rounded-lg p-6 sm:p-8 space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#4B5A6C]">
                    <ScrambleText
                      text={selectedIssue.key}
                      triggerKey={selectedIssue.key}
                      className="font-mono font-semibold text-[#0F2438] tabular-nums"
                    />
                    <span aria-hidden="true">·</span>
                    <span>Reported by {selectedIssue.reporter}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {selectedIssue.createdAt}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedIssue.status}</span>
                    {selectedIssue.isSeeded && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Seeded Ticket</span>
                      </>
                    )}
                  </div>

                  <h3 className="editorial-headline text-2xl sm:text-[1.75rem] font-bold text-[#0F2438] leading-tight">
                    {selectedIssue.summary}
                  </h3>
                </div>

                <MagneticButton
                  type="button"
                  rollLabel="Mark as Decision"
                  data-cursor-label="LOCK"
                  onClick={() => onMarkIssueAsDecision(selectedIssue)}
                  className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-md border border-[#0F2438] bg-transparent hover:bg-[#0F2438] text-[#0F2438] hover:text-[#F2ECDD] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                  title="Forge jira:issueAction — Record this ticket as an explicit Decision"
                >
                  <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mark as Decision</span>
                </MagneticButton>
              </div>

              <div className="pt-5 border-t border-[#D4CBB8]">
                <p className="text-[15px] text-[#0F2438]/90 leading-relaxed max-w-[70ch]">
                  {selectedIssue.description || 'No description provided.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4B5A6C] pt-2">
                <span className="font-semibold text-[#0F2438]">Components:</span>
                <span className="font-mono text-[#4B5A6C]">
                  {selectedIssue.components.length > 0
                    ? selectedIssue.components.join(' / ')
                    : 'Unassigned'}
                </span>
              </div>
            </SpotlightSurface>

            {/* Forge Issue Panel: Decision Drift Detector with Live Scan Burst + Continuous Ambient Radar */}
            <section
              data-issue-block
              className="relative bg-[#F7F3E8] border border-[#0F2438] rounded-lg overflow-hidden"
            >
              {/* High-Intensity Scan Burst on Ticket Selection */}
              <div
                key={`scan-${selectedIssue.key}-${scanRunId}`}
                aria-hidden="true"
                className={`drift-scan-beam pointer-events-none absolute inset-x-0 top-12 h-20 z-20 ${
                  openFlags.length > 0
                    ? 'bg-gradient-to-b from-transparent via-[#B62020]/32 to-transparent border-b-2 border-[#B62020]/70'
                    : 'bg-gradient-to-b from-transparent via-[#7EB2D8]/35 to-transparent border-b-2 border-[#7EB2D8]/80'
                }`}
              />

              {/* Continuous Ambient Drift Radar Sweep */}
              <div
                aria-hidden="true"
                data-ambient-radar="true"
                className={`drift-radar-ambient pointer-events-none absolute inset-x-0 top-12 h-16 z-20 ${
                  openFlags.length > 0
                    ? 'bg-gradient-to-b from-transparent via-[#B62020]/16 to-transparent border-b border-[#B62020]/45'
                    : 'bg-gradient-to-b from-transparent via-[#7EB2D8]/18 to-transparent border-b border-[#7EB2D8]/50'
                }`}
              />

              <div className="bg-[#0F2438] text-[#F2ECDD] px-6 py-4 flex flex-wrap items-center justify-between gap-3 relative z-10">
                <div className="flex items-center gap-2.5">
                  <ShieldAlert
                    className="w-4 h-4 text-[#7EB2D8]"
                    aria-hidden="true"
                  />
                  <span className="font-display text-sm font-bold tracking-normal">
                    Forge Issue Panel · Decision Drift Detector
                  </span>
                </div>
                <span className="font-mono text-xs text-[#F2ECDD]/75">
                  Precision-first · Evidence-backed
                </span>
              </div>

              <div className="p-6 sm:p-7 space-y-5 relative z-10">
                {openFlags.length === 0 && resolvedFlags.length === 0 && (
                  <div
                    data-evidence-reveal
                    className="flex items-start gap-4 bg-[#E5EFE8] border border-[#14532D]/20 rounded-md p-5"
                  >
                    <CheckCircle2
                      className="w-5 h-5 text-[#14532D] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-[#14532D]">
                        No high-confidence decision conflicts detected
                      </p>
                      <p className="text-xs sm:text-sm text-[#14532D]/85 leading-relaxed">
                        This ticket aligns with all active decisions in the
                        Decision Ledger. The detector stays silent unless it has
                        explicit contradiction evidence.
                      </p>
                    </div>
                  </div>
                )}

                {openFlags.map((flag) => (
                  <div
                    key={flag.id}
                    data-evidence-reveal
                    className="border border-[#B62020]/30 bg-[#F8E8E6] rounded-md p-5 sm:p-6 space-y-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#B62020]/20">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#B62020]">
                          <AlertTriangle
                            className="w-4 h-4"
                            aria-hidden="true"
                          />
                          <ScrambleText
                            text={`Conflicts with ${flag.decisionId}`}
                            triggerKey={`${flag.id}-${scanRunId}`}
                          />
                        </span>
                        <span aria-hidden="true" className="text-[#4B5A6C]">
                          ·
                        </span>
                        <span className="text-[#0F2438] font-semibold">
                          {flag.author}
                        </span>
                        <span aria-hidden="true" className="text-[#4B5A6C]">
                          ·
                        </span>
                        <span className="font-mono text-[#4B5A6C] tabular-nums">
                          {flag.date}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onDismissFlag(selectedIssue.key, flag.id)
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4B5A6C] hover:text-[#0F2438] px-2.5 py-1.5 rounded-md hover:bg-[#0F2438]/5 transition-colors cursor-pointer min-h-[36px]"
                        title="One-click dismiss"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        Dismiss
                      </button>
                    </div>

                    <p className="text-[15px] font-semibold text-[#0F2438] leading-relaxed">
                      {flag.rationale}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
                      <div className="space-y-2 pr-0 md:pr-4 md:border-r border-[#B62020]/20">
                        <div className="font-mono text-xs font-semibold text-[#4B5A6C]">
                          Original Decision ({flag.decisionId})
                        </div>
                        <blockquote className="text-sm text-[#0F2438] leading-relaxed">
                          &ldquo;{flag.sourceQuote}&rdquo;
                        </blockquote>
                        <a
                          href={flag.sourceLink}
                          target="_blank"
                          rel="noreferrer"
                          className="kinetic-link inline-flex items-center gap-1 text-xs font-semibold text-[#0F2438] underline decoration-[#D4CBB8] underline-offset-4 hover:decoration-[#0F2438] pt-1"
                        >
                          View original thread
                          <ArrowUpRight
                            className="kinetic-arrow w-3.5 h-3.5"
                            aria-hidden="true"
                          />
                        </a>
                      </div>

                      <div className="space-y-2">
                        <div className="font-mono text-xs font-semibold text-[#B62020]">
                          Conflicting Ticket Evidence ({selectedIssue.key})
                        </div>
                        <blockquote className="text-sm text-[#0F2438] leading-relaxed">
                          &ldquo;{flag.ticketEvidence}&rdquo;
                        </blockquote>
                      </div>
                    </div>

                    {/* Resolution Actions */}
                    <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#B62020]/20">
                      <button
                        type="button"
                        onClick={() =>
                          onAmendTicket(
                            selectedIssue.key,
                            flag.id,
                            `Aligned ${selectedIssue.key} with ${flag.decisionId}.`
                          )
                        }
                        className="px-4 py-2.5 rounded-md bg-[#F7F3E8] border border-[#0F2438] hover:bg-[#ECE4D2] text-xs font-semibold text-[#0F2438] transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
                      >
                        Amend Ticket to Match {flag.decisionId}
                      </button>
                      <MagneticButton
                        type="button"
                        rollLabel={`Supersede ${flag.decisionId}`}
                        data-cursor-label="RESOLVE"
                        onClick={() => setSupersedeFlagId(flag.id)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#0F2438] hover:bg-[#1B354F] text-xs font-semibold text-[#F2ECDD] transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
                      >
                        <GitBranch
                          className="w-3.5 h-3.5 text-[#7EB2D8]"
                          aria-hidden="true"
                        />
                        <span>Supersede {flag.decisionId} with Reason</span>
                      </MagneticButton>
                    </div>

                    {supersedeFlagId === flag.id && (
                      <div
                        ref={supersedeFormRef}
                        className="bg-[#F7F3E8] border border-[#D4CBB8] rounded-md p-5 space-y-4 mt-2"
                      >
                        <div className="space-y-0.5">
                          <h4 className="font-display text-sm font-bold text-[#0F2438]">
                            Supersede {flag.decisionId}
                          </h4>
                          <p className="text-xs text-[#4B5A6C]">
                            The previous decision remains permanently in immutable
                            history.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-[#4B5A6C] mb-1">
                              New Chosen Approach
                            </label>
                            <input
                              type="text"
                              value={supersedeApproach}
                              onChange={(e) =>
                                setSupersedeApproach(e.target.value)
                              }
                              className="w-full text-sm px-3.5 py-2 rounded-md border border-[#D4CBB8] bg-[#F2ECDD] text-[#0F2438]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#4B5A6C] mb-1">
                              Author
                            </label>
                            <input
                              type="text"
                              value="Jordan Kim (Staff Eng)"
                              readOnly
                              className="w-full text-sm px-3.5 py-2 rounded-md border border-[#D4CBB8] bg-[#ECE4D2] text-[#4B5A6C]"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#4B5A6C] mb-1">
                            Written Reason (required)
                          </label>
                          <textarea
                            rows={2}
                            value={supersedeReason}
                            onChange={(e) => setSupersedeReason(e.target.value)}
                            className="w-full text-sm px-3.5 py-2 rounded-md border border-[#D4CBB8] bg-[#F2ECDD] text-[#0F2438]"
                          />
                        </div>

                        <div className="flex items-center justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => setSupersedeFlagId(null)}
                            className="text-xs font-semibold px-3 py-2 text-[#4B5A6C] hover:text-[#0F2438] cursor-pointer min-h-[40px]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!supersedeReason.trim()) return;
                              onSupersedeDecision(
                                selectedIssue.key,
                                flag.id,
                                flag.decisionId,
                                {
                                  reason: supersedeReason.trim(),
                                  newTitle: `Adopt ${supersedeApproach} (supersedes ${flag.decisionId})`,
                                  chosenApproach: supersedeApproach.trim(),
                                  author: 'Jordan Kim',
                                }
                              );
                              setSupersedeFlagId(null);
                            }}
                            className="text-xs font-semibold px-4 py-2 rounded-md bg-[#0F2438] hover:bg-[#1B354F] text-[#F2ECDD] transition-colors cursor-pointer min-h-[40px]"
                          >
                            Confirm Supersession
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                {resolvedFlags.map((flag) => (
                  <div
                    key={flag.id}
                    className="border border-[#D4CBB8] bg-[#ECE4D2]/70 rounded-md px-4 py-3.5 flex flex-wrap items-center gap-2 text-xs"
                  >
                    <CheckCircle2
                      className="w-4 h-4 text-[#14532D] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="font-mono font-semibold text-[#0F2438]">
                      {flag.decisionId}
                    </span>
                    <span className="text-[#4B5A6C] capitalize">
                      ({flag.status.replace('resolved-', '')})
                    </span>
                    {flag.resolutionNote && (
                      <span className="text-[#0F2438]">
                        — {flag.resolutionNote}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Comments & Explicit Decision Capture */}
            <SpotlightSurface
              as="section"
              data-issue-block
              className="bg-[#F7F3E8] border border-[#D4CBB8] rounded-lg p-6 sm:p-8 space-y-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#D4CBB8]">
                <h4 className="font-display text-base font-bold text-[#0F2438]">
                  Ticket Discussion
                </h4>
                <span className="text-xs text-[#4B5A6C]">
                  Start a line with{' '}
                  <code className="font-mono text-[#0F2438] font-semibold">
                    Decision:
                  </code>{' '}
                  to record directly into the ledger
                </span>
              </div>

              {selectedIssue.comments.length > 0 ? (
                <div className="divide-y divide-[#D4CBB8]">
                  {selectedIssue.comments.map((c) => (
                    <div
                      key={c.id}
                      className="py-4 first:pt-1 last:pb-1 space-y-1.5"
                    >
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-[#0F2438]">
                          {c.author}
                        </span>
                        <span aria-hidden="true" className="text-[#4B5A6C]">
                          ·
                        </span>
                        <span className="font-mono text-[#4B5A6C] tabular-nums">
                          {c.createdAt}
                        </span>
                      </div>
                      <p className="text-sm text-[#0F2438]/90 leading-relaxed whitespace-pre-wrap">
                        {c.body}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#4B5A6C]">
                  No comments yet on {selectedIssue.key}. Add a note or prefix a
                  line with <code className="font-mono">Decision:</code> to
                  capture an explicit architectural decision.
                </p>
              )}

              <form
                onSubmit={handleAddComment}
                className="flex flex-col sm:flex-row gap-3 pt-2"
              >
                <input
                  type="text"
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder='e.g. "Decision: Use Redis only for ephemeral rate-limiting; never as primary store."'
                  className="flex-1 text-sm px-4 py-2.5 rounded-md border border-[#D4CBB8] bg-[#F2ECDD] text-[#0F2438] placeholder:text-[#4B5A6C]/70 min-h-[44px]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 text-xs font-semibold px-5 py-2.5 rounded-md bg-[#0F2438] hover:bg-[#1B354F] text-[#F2ECDD] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
                >
                  <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
                  Post Comment
                </button>
              </form>
            </SpotlightSurface>
          </>
        ) : null}
      </div>
    </div>
  );
};
