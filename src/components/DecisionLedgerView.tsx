import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Archive,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  GitBranch,
  Plus,
  Search,
} from 'lucide-react';
import { Decision } from '../domain/driftEngine';
import {
  MagneticButton,
  ScrambleText,
  ScrollRule,
  SpotlightSurface,
} from './MotionPrimitives';

gsap.registerPlugin(ScrollTrigger);

interface DecisionLedgerViewProps {
  decisions: Decision[];
  onCaptureDecisionBlock: (input: {
    rawText: string;
    sourceType: 'confluence-page' | 'jira-comment';
    sourceLabel: string;
    owner: string;
    components: string[];
  }) => void;
}

export const DecisionLedgerView: React.FC<DecisionLedgerViewProps> = ({
  decisions,
  onCaptureDecisionBlock,
}) => {
  const [filterStatus, setFilterStatus] = useState<
    'all' | 'active' | 'superseded'
  >('all');
  const [search, setSearch] = useState('');
  const [showCapture, setShowCapture] = useState(false);
  const [rawBlock, setRawBlock] = useState(
    'Decision: Use Terraform Cloud for all production AWS changes; do not apply manual console edits.'
  );
  const [owner, setOwner] = useState('Samira Chen');
  const [componentsText, setComponentsText] = useState('infra, aws');

  const listRef = useRef<HTMLDivElement | null>(null);
  const captureFormRef = useRef<HTMLFormElement | null>(null);

  const filtered = decisions.filter((d) => {
    if (filterStatus !== 'all' && d.status !== filterStatus) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        d.id.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.text.toLowerCase().includes(q) ||
        d.owner.toLowerCase().includes(q) ||
        d.components.some((c) => c.toLowerCase().includes(q))
      );
    }
    return true;
  });

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !listRef.current) return;

    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>('[data-ledger-card]');
      gsap.fromTo(
        cards,
        { y: 16, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.54,
          stagger: 0.06,
          ease: 'expo.out',
          clearProps: 'transform,opacity',
        }
      );

      cards.forEach((card) => {
        gsap.fromTo(
          card,
          { y: 12 },
          {
            y: 0,
            duration: 0.5,
            ease: 'expo.out',
            immediateRender: false,
            clearProps: 'transform',
            scrollTrigger: {
              trigger: card,
              start: 'top 95%',
              once: true,
            },
          }
        );
      });
    }, listRef);

    return () => ctx.revert();
  }, [filtered.length, filterStatus]);

  useEffect(() => {
    if (!showCapture || !captureFormRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tween = gsap.fromTo(
      captureFormRef.current,
      { y: -10, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.42,
        ease: 'expo.out',
        clearProps: 'transform,opacity',
      }
    );
    return () => {
      tween.kill();
    };
  }, [showCapture]);

  const handleCapture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawBlock.trim()) return;
    onCaptureDecisionBlock({
      rawText: rawBlock.trim(),
      sourceType: 'confluence-page',
      sourceLabel: 'Confluence: Captured Decision Template',
      owner: owner.trim() || 'Workspace Member',
      components: componentsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
    });
    setShowCapture(false);
  };

  return (
    <div className="space-y-8">
      {/* Control Toolbar */}
      <div className="bg-[#F7F3E8] border border-[#D4CBB8] rounded-lg p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-[#4B5A6C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by ID, keyword, owner, or component..."
              className="w-full text-sm pl-10 pr-4 py-2.5 rounded-md border border-[#D4CBB8] bg-[#F2ECDD] text-[#0F2438] placeholder:text-[#4B5A6C]/70 min-h-[42px]"
            />
          </div>

          {/* Functional Segmented Filter Controls */}
          <div
            role="group"
            aria-label="Filter by decision status"
            className="inline-flex items-center p-1 bg-[#ECE4D2] border border-[#D4CBB8] rounded-md self-start"
          >
            {(['all', 'active', 'superseded'] as const).map((status) => {
              const active = filterStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setFilterStatus(status)}
                  className={`px-3.5 py-1.5 text-xs font-semibold capitalize rounded transition-colors duration-200 expo-transition whitespace-nowrap cursor-pointer min-h-[34px] ${
                    active
                      ? 'bg-[#0F2438] text-[#F2ECDD]'
                      : 'text-[#4B5A6C] hover:text-[#0F2438]'
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>
        </div>

        <MagneticButton
          type="button"
          rollLabel="Capture Block"
          data-cursor-label="CAPTURE"
          onClick={() => setShowCapture((v) => !v)}
          className="inline-flex items-center justify-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-md bg-[#0F2438] hover:bg-[#1B354F] text-[#F2ECDD] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[42px]"
        >
          <Plus className="w-4 h-4 text-[#7EB2D8]" aria-hidden="true" />
          <span>Capture Confluence Decision Block</span>
        </MagneticButton>
      </div>

      <ScrollRule />

      {/* Explicit Decision Capture Drawer */}
      {showCapture && (
        <form
          ref={captureFormRef}
          onSubmit={handleCapture}
          className="bg-[#F7F3E8] border border-[#0F2438] rounded-lg p-6 sm:p-7 space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#D4CBB8]">
            <BookOpen className="w-4 h-4 text-[#0F2438]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#0F2438]">
              Explicit Decision Capture (Confluence / Jira &ldquo;Decision:&rdquo;
              Parser)
            </h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4B5A6C] mb-1.5">
              Decision Block Text
            </label>
            <textarea
              rows={3}
              value={rawBlock}
              onChange={(e) => setRawBlock(e.target.value)}
              className="w-full text-sm px-4 py-3 rounded-md border border-[#D4CBB8] bg-[#F2ECDD] font-mono text-[#0F2438]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#4B5A6C] mb-1.5">
                Decision Owner
              </label>
              <input
                type="text"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                placeholder="Decision Owner"
                className="w-full text-sm px-3.5 py-2.5 rounded-md border border-[#D4CBB8] bg-[#F2ECDD] text-[#0F2438]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4B5A6C] mb-1.5">
                Components (comma-separated)
              </label>
              <input
                type="text"
                value={componentsText}
                onChange={(e) => setComponentsText(e.target.value)}
                placeholder="infra, aws"
                className="w-full text-sm font-mono px-3.5 py-2.5 rounded-md border border-[#D4CBB8] bg-[#F2ECDD] text-[#0F2438]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowCapture(false)}
              className="text-xs font-semibold px-3.5 py-2 text-[#4B5A6C] hover:text-[#0F2438] cursor-pointer min-h-[40px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="text-xs font-semibold px-5 py-2 rounded-md bg-[#0F2438] hover:bg-[#1B354F] text-[#F2ECDD] transition-colors cursor-pointer min-h-[40px]"
            >
              Parse &amp; Record Decision
            </button>
          </div>
        </form>
      )}

      {/* Immutable Ledger Entries with Cursor Spotlight */}
      <div ref={listRef} className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-[#F7F3E8] border border-[#D4CBB8] rounded-lg p-10 text-center space-y-3">
            <p className="font-display text-lg font-bold text-[#0F2438]">
              No decisions match your current filter.
            </p>
            <p className="text-sm text-[#4B5A6C]">
              Try adjusting your search query or switching the status filter to
              inspect all ledger entries.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFilterStatus('all');
              }}
              className="mt-2 inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-md bg-[#0F2438] text-[#F2ECDD] hover:bg-[#1B354F] cursor-pointer min-h-[40px]"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          filtered.map((d) => (
            <SpotlightSurface
              key={d.id}
              as="article"
              tilt
              reticle
              data-ledger-card
              className={`border rounded-lg p-6 sm:p-7 space-y-4 ${
                d.status === 'superseded'
                  ? 'bg-[#F4E9D6]/65 border-[#92400E]/30 hover:border-[#92400E]/55'
                  : 'bg-[#F7F3E8] border-[#D4CBB8] hover:border-[#0F2438]/45'
              }`}
            >
              {/* Clean Unboxed Metadata Header */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <ScrambleText
                    text={d.id}
                    triggerKey={`${d.id}-${filterStatus}`}
                    className="font-mono font-semibold text-[#0F2438] text-sm tabular-nums"
                  />
                  <span aria-hidden="true" className="text-[#4B5A6C]">
                    ·
                  </span>
                  {d.status === 'active' ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#14532D]">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#92400E]">
                      <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                      Superseded by {d.supersededBy}
                    </span>
                  )}

                  {d.supersedes && (
                    <>
                      <span aria-hidden="true" className="text-[#4B5A6C]">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[#0F2438]">
                        <GitBranch
                          className="w-3.5 h-3.5 text-[#4B5A6C]"
                          aria-hidden="true"
                        />
                        Supersedes {d.supersedes}
                      </span>
                    </>
                  )}

                  {d.isSeeded && (
                    <>
                      <span aria-hidden="true" className="text-[#4B5A6C]">
                        ·
                      </span>
                      <span className="text-[#4B5A6C]">Seeded Dataset</span>
                    </>
                  )}
                </div>

                <div className="text-[#4B5A6C]">
                  <span className="text-[#0F2438] font-semibold">
                    {d.owner}
                  </span>
                  {d.ownerRole ? <span> ({d.ownerRole})</span> : null}
                  <span className="mx-2" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono tabular-nums">{d.date}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="editorial-headline text-xl font-bold text-[#0F2438] leading-snug">
                  {d.title}
                </h3>
                <p className="text-[15px] text-[#0F2438]/85 leading-relaxed max-w-[75ch]">
                  {d.text}
                </p>
              </div>

              {d.supersessionReason && (
                <div className="bg-[#F4E9D6] border border-[#92400E]/25 rounded-md px-4 py-3 text-xs sm:text-sm text-[#0F2438]">
                  <span className="font-semibold text-[#92400E]">
                    Supersession Reason:
                  </span>{' '}
                  {d.supersessionReason}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#D4CBB8] text-xs">
                <div className="font-mono text-[#4B5A6C]">
                  {d.components.length > 0
                    ? d.components.join(' / ')
                    : 'general'}
                </div>

                <a
                  href={d.sourceLink}
                  target="_blank"
                  rel="noreferrer"
                  className="kinetic-link inline-flex items-center gap-1 font-semibold text-[#0F2438] underline decoration-[#D4CBB8] underline-offset-4 hover:decoration-[#0F2438]"
                >
                  {d.sourceLabel}
                  <ArrowUpRight
                    className="kinetic-arrow w-3.5 h-3.5"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </SpotlightSurface>
          ))
        )}
      </div>
    </div>
  );
};
