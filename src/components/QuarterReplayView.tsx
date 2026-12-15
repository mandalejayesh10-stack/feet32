import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AlertTriangle, ArrowUpRight, Clock, History } from 'lucide-react';
import {
  SEEDED_DECISIONS,
  SEEDED_Q3_REPLAY_TICKETS,
} from '../data/seededDataset';
import { detectDriftForIssue } from '../domain/driftEngine';
import {
  ScrambleText,
  ScrollRule,
  SpotlightSurface,
} from './MotionPrimitives';

gsap.registerPlugin(ScrollTrigger);

export const QuarterReplayView: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const counterRef = useRef<HTMLSpanElement | null>(null);

  // Replay against the seeded active decisions as they stood in Q3
  const replayResults = SEEDED_Q3_REPLAY_TICKETS.map((ticket) => {
    const flags = detectDriftForIssue(
      {
        key: ticket.key,
        summary: ticket.summary,
        description: ticket.description,
        components: ticket.components,
      },
      SEEDED_DECISIONS
    );
    return { ticket, flags };
  });

  const totalDaysSaved = replayResults.reduce(
    (sum, item) =>
      sum + (item.flags.length > 0 ? item.ticket.reworkDaysLost : 0),
    0
  );

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !containerRef.current) return;

    const ctx = gsap.context(() => {
      if (counterRef.current) {
        const obj = { val: 0 };
        gsap.to(obj, {
          val: totalDaysSaved,
          duration: 0.95,
          ease: 'expo.out',
          onUpdate: () => {
            if (counterRef.current) {
              counterRef.current.textContent = String(Math.round(obj.val));
            }
          },
        });
      }

      const cards = gsap.utils.toArray<HTMLElement>('[data-replay-card]');
      gsap.fromTo(
        cards,
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.56,
          stagger: 0.08,
          ease: 'expo.out',
          clearProps: 'transform,opacity',
        }
      );

      const bars = gsap.utils.toArray<HTMLElement>('[data-impact-bar]');
      gsap.fromTo(
        bars,
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 0.85,
          stagger: 0.1,
          delay: 0.16,
          ease: 'expo.out',
          clearProps: 'transform',
        }
      );

      cards.forEach((card) => {
        gsap.fromTo(
          card,
          { y: 12 },
          {
            y: 0,
            duration: 0.45,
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
    }, containerRef);

    return () => ctx.revert();
  }, [totalDaysSaved]);

  return (
    <div ref={containerRef} className="space-y-8">
      {/* Editorial Replay Summary Banner */}
      <SpotlightSurface
        as="section"
        reticle
        className="bg-[#F4E9D6] border border-[#92400E]/30 rounded-lg p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
      >
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-[#92400E]">
            <History className="w-4 h-4" aria-hidden="true" />
            <ScrambleText
              text="Seeded Q3 Rework Replay"
              className="font-semibold"
            />
            <span aria-hidden="true">·</span>
            <span>Labelled Seeded Dataset</span>
          </div>
          <h2 className="editorial-headline text-2xl font-bold text-[#0F2438]">
            Three Q3 rework tickets evaluated live against active decisions.
          </h2>
          <p className="text-sm text-[#0F2438]/85 leading-relaxed">
            Each ticket below was replayed through the Decision Drift Detector at
            creation time, surfacing the exact contradicting decision quote
            before implementation started.
          </p>
        </div>

        <div className="bg-[#0F2438] text-[#F2ECDD] rounded-md px-6 py-5 shrink-0 flex items-center gap-4">
          <Clock
            className="w-6 h-6 text-[#7EB2D8] shrink-0"
            aria-hidden="true"
          />
          <div>
            <div className="font-display text-3xl sm:text-4xl font-bold tabular-nums leading-none">
              <span ref={counterRef}>{totalDaysSaved}</span>{' '}
              <span className="text-base font-medium text-[#F2ECDD]/80">
                days
              </span>
            </div>
            <div className="text-xs text-[#7EB2D8] mt-1 font-medium">
              Engineering rework prevented
            </div>
          </div>
        </div>
      </SpotlightSurface>

      <ScrollRule />

      {/* Case-Study Cards with Synchronized Impact Progress Rails, 3D Tilt & Reticles */}
      <div className="space-y-6">
        {replayResults.map(({ ticket, flags }, idx) => {
          const sharePct =
            totalDaysSaved > 0
              ? Math.round((ticket.reworkDaysLost / totalDaysSaved) * 100)
              : 0;

          return (
            <SpotlightSurface
              key={ticket.key}
              as="article"
              tilt
              reticle
              data-replay-card
              className="bg-[#F7F3E8] border border-[#D4CBB8] hover:border-[#0F2438]/45 rounded-lg p-6 sm:p-8 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs pb-4 border-b border-[#D4CBB8]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <ScrambleText
                    text={`0${idx + 1}. ${ticket.key}`}
                    className="font-mono font-semibold text-[#0F2438] tabular-nums"
                  />
                  <span aria-hidden="true" className="text-[#4B5A6C]">
                    ·
                  </span>
                  <span className="font-mono text-[#4B5A6C]">
                    {ticket.quarter}
                  </span>
                  {flags.length > 0 && (
                    <>
                      <span aria-hidden="true" className="text-[#4B5A6C]">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#B62020]">
                        <AlertTriangle
                          className="w-3.5 h-3.5"
                          aria-hidden="true"
                        />
                        Would have been caught ({flags[0].decisionId})
                      </span>
                    </>
                  )}
                </div>

                <span className="font-mono font-semibold text-[#B62020] tabular-nums">
                  Actual rework lost: {ticket.reworkDaysLost} days ({sharePct}%)
                </span>
              </div>

              {/* Animated Share-of-Rework Proportion Rail */}
              <div className="w-full h-1.5 bg-[#ECE4D2] rounded-full overflow-hidden">
                <div
                  data-impact-bar
                  className="h-full bg-[#B62020] origin-left will-change-transform rounded-full"
                  style={{ width: `${sharePct}%` }}
                />
              </div>

              <div className="space-y-2">
                <h3 className="editorial-headline text-xl font-bold text-[#0F2438]">
                  {ticket.summary}
                </h3>
                <p className="text-sm text-[#4B5A6C] leading-relaxed max-w-[75ch]">
                  {ticket.description}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                <div className="bg-[#ECE4D2]/75 border border-[#D4CBB8] rounded-md p-5 space-y-1.5">
                  <div className="font-mono text-xs font-semibold text-[#4B5A6C]">
                    What Actually Happened
                  </div>
                  <p className="text-sm text-[#0F2438] leading-relaxed">
                    {ticket.actualOutcome}
                  </p>
                </div>

                {flags.map((flag) => (
                  <div
                    key={flag.id}
                    className="bg-[#F8E8E6] border border-[#B62020]/30 rounded-md p-5 space-y-2"
                  >
                    <div className="font-mono text-xs font-semibold text-[#B62020]">
                      Detector Flag at Creation · Conflicts with{' '}
                      {flag.decisionId} ({flag.author}, {flag.date})
                    </div>
                    <blockquote className="text-sm text-[#0F2438] leading-relaxed">
                      &ldquo;{flag.sourceQuote}&rdquo;
                    </blockquote>
                    <a
                      href={flag.sourceLink}
                      target="_blank"
                      rel="noreferrer"
                      className="kinetic-link inline-flex items-center gap-1 text-xs font-semibold text-[#0F2438] underline decoration-[#D4CBB8] underline-offset-4 hover:decoration-[#0F2438]"
                    >
                      Source thread
                      <ArrowUpRight
                        className="kinetic-arrow w-3.5 h-3.5"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                ))}
              </div>
            </SpotlightSurface>
          );
        })}
      </div>
    </div>
  );
};
