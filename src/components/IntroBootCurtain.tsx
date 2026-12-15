import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

interface IntroBootCurtainProps {
  decisionCount: number;
  replayKey: number;
  onComplete?: () => void;
}

export const IntroBootCurtain: React.FC<IntroBootCurtainProps> = ({
  decisionCount,
  replayKey,
  onComplete,
}) => {
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const rootRef = useRef<HTMLDivElement | null>(null);
  const topShutterRef = useRef<HTMLDivElement | null>(null);
  const bottomShutterRef = useRef<HTMLDivElement | null>(null);
  const centerStageRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const counterRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (replayKey > 0) {
      setVisible(true);
    }
  }, [replayKey]);

  useEffect(() => {
    if (!visible) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setVisible(false);
      onComplete?.();
      return;
    }

    const ctx = gsap.context(() => {
      const obj = { pct: 0 };
      const tl = gsap.timeline({
        onComplete: () => {
          setVisible(false);
          onComplete?.();
        },
      });

      tl.fromTo(
        centerStageRef.current,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.3, ease: 'expo.out' }
      )
        .to(
          obj,
          {
            pct: 100,
            duration: 0.72,
            ease: 'power3.inOut',
            onUpdate: () => {
              if (counterRef.current) {
                counterRef.current.textContent = `${String(
                  Math.round(obj.pct)
                ).padStart(3, '0')}%`;
              }
            },
          },
          '-=0.1'
        )
        .fromTo(
          progressBarRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.72, ease: 'power3.inOut' },
          '<'
        )
        .to(centerStageRef.current, {
          opacity: 0,
          scale: 0.96,
          duration: 0.22,
          ease: 'power2.in',
        })
        .to(
          topShutterRef.current,
          {
            yPercent: -105,
            duration: 0.62,
            ease: 'expo.inOut',
          },
          '-=0.05'
        )
        .to(
          bottomShutterRef.current,
          {
            yPercent: 105,
            duration: 0.62,
            ease: 'expo.inOut',
          },
          '<'
        );
    }, rootRef);

    return () => ctx.revert();
  }, [visible, replayKey, onComplete]);

  if (!visible) return null;

  return (
    <div
      ref={rootRef}
      data-intro-curtain="true"
      onClick={() => {
        setVisible(false);
        onComplete?.();
      }}
      className="fixed inset-0 z-[100] pointer-events-auto select-none cursor-pointer"
      aria-hidden="true"
    >
      {/* Top Architectural Shutter */}
      <div
        ref={topShutterRef}
        className="absolute inset-x-0 top-0 h-1/2 bg-[#0B1C2C] border-b border-[#7EB2D8]/25 will-change-transform"
      />

      {/* Bottom Architectural Shutter */}
      <div
        ref={bottomShutterRef}
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[#0F2438] border-t border-[#7EB2D8]/25 will-change-transform"
      />

      {/* Centered Kinetic Boot Readout */}
      <div
        ref={centerStageRef}
        className="absolute inset-0 flex flex-col items-center justify-center px-6 text-[#F2ECDD]"
      >
        <div className="w-full max-w-md space-y-4">
          <div className="flex items-center justify-between font-mono text-[11px] tracking-wider uppercase text-[#7EB2D8]">
            <span>Decision Drift Detector</span>
            <span ref={counterRef} className="tabular-nums font-semibold">
              000%
            </span>
          </div>

          <div className="h-[2px] w-full bg-[#F2ECDD]/15 overflow-hidden rounded-full">
            <div
              ref={progressBarRef}
              className="h-full bg-[#7EB2D8] origin-left will-change-transform"
            />
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[#F2ECDD]/65">
            <span>
              Indexing {decisionCount} Ledger Decisions · Forge + Rovo Armed
            </span>
            <span className="text-[#7EB2D8]/80">Click to skip</span>
          </div>
        </div>
      </div>
    </div>
  );
};
