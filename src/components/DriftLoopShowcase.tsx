import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Bot,
  GitBranch,
  ShieldCheck,
} from 'lucide-react';
import { MagneticButton, ScrambleText, ScrollRule } from './MotionPrimitives';

type TargetTab = 'jira' | 'ledger' | 'rovo' | 'replay' | 'forge';

interface DriftLoopShowcaseProps {
  onNavigateTab: (tab: TargetTab) => void;
}

interface LoopStep {
  num: string;
  title: string;
  tag: string;
  summary: string;
  detail: string;
  ctaLabel: string;
  targetTab: TargetTab;
}

const LOOP_STEPS: LoopStep[] = [
  {
    num: '[ 01 ]',
    title: 'Capture Explicit Decisions',
    tag: 'Confluence + Jira Parser',
    summary:
      'Extract explicit architectural choices from Confluence pages, Jira comments, and issue actions—zero noisy auto-summarization.',
    detail:
      'Any line beginning with "Decision:" is parsed into a structured immutable record storing owner, date, components, chosen approach, and ruled-out alternatives.',
    ctaLabel: 'Open Decision Ledger',
    targetTab: 'ledger',
  },
  {
    num: '[ 02 ]',
    title: 'Detect Contradiction Drift',
    tag: 'Precision-First Engine',
    summary:
      'Evaluate every new or edited Jira ticket against active ledger rules before sprint engineering begins.',
    detail:
      'Stays completely silent on aligned work. Surfaces high-confidence flags only when a ticket explicitly proposes a ruled-out approach, quoting the exact source sentence.',
    ctaLabel: 'Inspect Issue Panel',
    targetTab: 'jira',
  },
  {
    num: '[ 03 ]',
    title: 'Resolve Without Erasing History',
    tag: 'Immutable Supersession',
    summary:
      'Amend the ticket to align, dismiss with one click, or formally supersede the prior decision with a written rationale.',
    detail:
      'Superseding D-14 creates D-15 while permanently preserving D-14 in the ledger with bidirectional supersedes / supersededBy links.',
    ctaLabel: 'Replay Q3 Rework',
    targetTab: 'replay',
  },
  {
    num: '[ 04 ]',
    title: 'Trace Full Decision Lineage',
    tag: 'Rovo Decision Historian',
    summary:
      'Ask the Rovo agent why your stack looks the way it does and walk the complete chain of owners, dates, and change reasons.',
    detail:
      'Eliminates tribal knowledge loss when staff engineers depart by turning scattered threads into a queryable, auditable chain of custody.',
    ctaLabel: 'Ask Rovo Historian',
    targetTab: 'rovo',
  },
];

export const DriftLoopShowcase: React.FC<DriftLoopShowcaseProps> = ({
  onNavigateTab,
}) => {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const stageVisualRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  // Auto-advance cycle with smooth GSAP progress fill (pauses cleanly on hover)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || isPaused) return;

    const bar = progressBarRef.current;
    let tween: gsap.core.Tween | null = null;

    if (bar) {
      tween = gsap.fromTo(
        bar,
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 5.5,
          ease: 'none',
          onComplete: () => {
            setActiveIndex((prev) => (prev + 1) % LOOP_STEPS.length);
          },
        }
      );
    }

    return () => {
      tween?.kill();
    };
  }, [activeIndex, isPaused]);

  // Animate visual stage transitions with Expo-Out choreography
  useEffect(() => {
    const el = stageVisualRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el.querySelectorAll('[data-stage-item]'),
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.56,
          stagger: 0.07,
          ease: 'expo.out',
          clearProps: 'transform,opacity',
        }
      );
    }, el);

    return () => ctx.revert();
  }, [activeIndex]);

  const current = LOOP_STEPS[activeIndex];

  return (
    <section
      data-workflow-showcase="true"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="space-y-8 pt-6"
    >
      <ScrollRule />

      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="font-mono text-xs font-semibold text-[#4B5A6C] tracking-wide uppercase">
            <ScrambleText
              text="HOW THE CORE LOOP OPERATES"
              triggerKey={activeIndex}
            />
          </div>
          <h2 className="editorial-headline text-2xl sm:text-3xl font-bold text-[#0F2438]">
            Four deterministic stages from written decision to zero silent
            rework.
          </h2>
        </div>
        <div className="font-mono text-xs text-[#4B5A6C]">
          Interactive Breakdown · Click or hover any stage
        </div>
      </div>

      {/* Split Architectural Grid: Left Numbered Accordion + Right Live Animated Visual Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: [ 01 ] to [ 04 ] Interactive Accordion Rows */}
        <div className="lg:col-span-6 divide-y divide-[#D4CBB8] border-y border-[#D4CBB8]">
          {LOOP_STEPS.map((step, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={step.num}
                type="button"
                data-cursor-label={step.num.replace(/[^0-9]/g, '')}
                onClick={() => setActiveIndex(idx)}
                onMouseEnter={() => setActiveIndex(idx)}
                className={`relative w-full text-left py-5 px-4 sm:px-5 transition-colors duration-300 expo-transition cursor-pointer overflow-hidden ${
                  isActive
                    ? 'bg-[#F7F3E8]'
                    : 'bg-transparent hover:bg-[#ECE4D2]/60'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <span
                      className={`font-mono text-xs sm:text-sm font-semibold tabular-nums whitespace-nowrap shrink-0 pt-0.5 transition-colors ${
                        isActive ? 'text-[#0F2438]' : 'text-[#4B5A6C]'
                      }`}
                    >
                      {step.num}
                    </span>
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg sm:text-xl font-bold text-[#0F2438]">
                        {step.title}
                      </h3>
                      <p className="text-sm text-[#4B5A6C] leading-relaxed">
                        {step.summary}
                      </p>

                      {isActive && (
                        <p className="text-xs sm:text-sm text-[#0F2438]/85 leading-relaxed pt-2 border-t border-[#D4CBB8]/70 mt-3">
                          {step.detail}
                        </p>
                      )}
                    </div>
                  </div>

                  <span
                    className={`font-mono text-[11px] font-semibold shrink-0 hidden sm:inline-block ${
                      isActive ? 'text-[#0F2438]' : 'text-[#4B5A6C]/75'
                    }`}
                  >
                    {step.tag}
                  </span>
                </div>

                {/* Animated Active Step Progress Bar */}
                {isActive && (
                  <div className="absolute bottom-0 inset-x-0 h-[2.5px] bg-[#D4CBB8]/50 overflow-hidden">
                    <div
                      ref={progressBarRef}
                      className="h-full bg-[#0F2438] origin-left will-change-transform"
                    />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Right: Deep Ink Navy Interactive Animated Visual Stage */}
        <div className="lg:col-span-6 bg-[#0F2438] text-[#F2ECDD] border border-[#1B354F] rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6 relative overflow-hidden shadow-xl">
          {/* Subtle Ambient Horizontal Scan Beam */}
          <div
            aria-hidden="true"
            className="drift-radar-ambient pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-[#7EB2D8]/16 to-transparent border-b border-[#7EB2D8]/40"
          />

          <div ref={stageVisualRef} className="relative z-10 space-y-6">
            <div
              data-stage-item
              className="flex items-center justify-between text-xs font-mono border-b border-[#F2ECDD]/15 pb-3"
            >
              <span className="text-[#7EB2D8] font-semibold">
                STAGE {current.num} · {current.tag.toUpperCase()}
              </span>
              <span className="text-[#F2ECDD]/60">
                {isPaused ? 'PAUSED ON INSPECT' : 'AUTO-CYCLE ACTIVE'}
              </span>
            </div>

            {/* Stage-Specific Live Animated Micro-Diagram */}
            {activeIndex === 0 && (
              <div className="space-y-4">
                <div
                  data-stage-item
                  className="bg-[#0B1C2C] border border-[#7EB2D8]/25 rounded-lg p-4 font-mono text-xs space-y-2"
                >
                  <div className="flex items-center gap-2 text-[#7EB2D8]">
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Confluence: ADR-014 Vector Storage Architecture</span>
                  </div>
                  <p className="text-[#F2ECDD]/90 leading-relaxed">
                    <span className="text-[#7EB2D8] font-semibold">
                      Decision:
                    </span>{' '}
                    Standardize all semantic embeddings on{' '}
                    <span className="bg-[#14532D]/60 text-[#B8F2C8] px-1.5 py-0.5 rounded">
                      PostgreSQL + pgvector
                    </span>
                    . Do not introduce{' '}
                    <span className="bg-[#B62020]/50 text-[#FFB4B4] px-1.5 py-0.5 rounded">
                      Pinecone, Qdrant, Weaviate
                    </span>
                    .
                  </p>
                </div>
                <div
                  data-stage-item
                  className="grid grid-cols-2 gap-3 text-xs font-mono"
                >
                  <div className="bg-[#1B354F]/60 border border-[#7EB2D8]/20 rounded-md p-3">
                    <div className="text-[#F2ECDD]/60 text-[10px]">
                      RECORD ID
                    </div>
                    <div className="text-[#7EB2D8] font-bold mt-1">
                      D-14 · IMMUTABLE
                    </div>
                  </div>
                  <div className="bg-[#1B354F]/60 border border-[#7EB2D8]/20 rounded-md p-3">
                    <div className="text-[#F2ECDD]/60 text-[10px]">
                      COMPONENTS INDEXED
                    </div>
                    <div className="text-[#F2ECDD] font-bold mt-1">
                      ai-search / rag
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeIndex === 1 && (
              <div className="space-y-4">
                <div
                  data-stage-item
                  className="bg-[#3D1418]/75 border border-[#FF9494]/40 rounded-lg p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between font-mono text-xs text-[#FF9494] font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <AlertTriangle
                        className="w-3.5 h-3.5"
                        aria-hidden="true"
                      />
                      CONTRADICTION MATCH · D-14
                    </span>
                    <span>HIGH CONFIDENCE</span>
                  </div>
                  <p className="text-sm text-[#F2ECDD] leading-relaxed">
                    Ticket <span className="font-mono font-bold">ENG-429</span>{' '}
                    proposes{' '}
                    <span className="font-mono bg-[#B62020] px-1.5 py-0.5 rounded text-xs">
                      Pinecone
                    </span>
                    , explicitly forbidden by Maya Lin on 2026-08-12.
                  </p>
                </div>
                <div
                  data-stage-item
                  className="bg-[#0B1C2C] border border-[#7EB2D8]/25 rounded-lg p-4 flex items-center justify-between text-xs font-mono"
                >
                  <span className="inline-flex items-center gap-2 text-[#B8F2C8]">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    ENG-412 (pgvector)
                  </span>
                  <span className="text-[#7EB2D8]">SILENT · ALIGNED</span>
                </div>
              </div>
            )}

            {activeIndex === 2 && (
              <div className="space-y-3 font-mono text-xs">
                <div
                  data-stage-item
                  className="bg-[#3A2812]/70 border border-[#E8B86D]/35 rounded-lg p-4 flex items-center justify-between"
                >
                  <div>
                    <div className="text-[#E8B86D] font-bold">
                      D-14 · SUPERSEDED (PRESERVED)
                    </div>
                    <div className="text-[#F2ECDD]/80 mt-1">
                      PostgreSQL + pgvector · Maya Lin (2026-08-12)
                    </div>
                  </div>
                </div>
                <div
                  data-stage-item
                  className="flex items-center gap-2 pl-5 text-[#7EB2D8]"
                >
                  <GitBranch className="w-4 h-4" aria-hidden="true" />
                  <span>supersedes / supersededBy link written to Forge Storage</span>
                </div>
                <div
                  data-stage-item
                  className="bg-[#123322]/80 border border-[#8CE3A9]/35 rounded-lg p-4"
                >
                  <div className="text-[#B8F2C8] font-bold">
                    D-15 · ACTIVE WITH RATIONALE
                  </div>
                  <div className="text-[#F2ECDD]/90 mt-1">
                    Adopt Pinecone Dedicated · Exceeds 10M vector scale SLA
                  </div>
                </div>
              </div>
            )}

            {activeIndex === 3 && (
              <div className="space-y-3">
                <div
                  data-stage-item
                  className="bg-[#1B354F] border border-[#7EB2D8]/30 rounded-lg p-3.5 text-xs font-mono text-[#F2ECDD]"
                >
                  <span className="text-[#7EB2D8]">QUERY →</span> &ldquo;Why do
                  we use pgvector instead of Pinecone?&rdquo;
                </div>
                <div
                  data-stage-item
                  className="bg-[#0B1C2C] border border-[#7EB2D8]/25 rounded-lg p-4 space-y-2 text-xs"
                >
                  <div className="flex items-center gap-2 font-mono text-[#7EB2D8] font-semibold">
                    <Bot className="w-4 h-4" aria-hidden="true" />
                    <span>Rovo Agent · trace-decision-lineage</span>
                  </div>
                  <p className="text-[#F2ECDD]/90 leading-relaxed">
                    Returns the complete chronological lineage: original author
                    (Maya Lin), ADR-014 quote, SOC2 data-residency constraint,
                    and any subsequent supersession records.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="relative z-10 pt-4 border-t border-[#F2ECDD]/15 flex items-center justify-between gap-4">
            <span className="font-mono text-[11px] text-[#F2ECDD]/65">
              Zero silent overwrites · 100% deterministic
            </span>
            <MagneticButton
              type="button"
              rollLabel={current.ctaLabel}
              data-cursor-label="GO"
              onClick={() => onNavigateTab(current.targetTab)}
              className="kinetic-link inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#7EB2D8] hover:bg-[#95C5E6] text-[#0F2438] text-xs font-bold transition-colors cursor-pointer shrink-0 min-h-[40px]"
            >
              <span>{current.ctaLabel}</span>
              <ArrowUpRight
                className="kinetic-arrow w-4 h-4"
                aria-hidden="true"
              />
            </MagneticButton>
          </div>
        </div>
      </div>
    </section>
  );
};
