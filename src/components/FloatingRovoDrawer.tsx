import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowUpRight, Bot, Send, X } from 'lucide-react';
import {
  Decision,
  LineageTrace,
  traceDecisionLineage,
} from '../domain/driftEngine';
import { MagneticButton, ScrambleText } from './MotionPrimitives';

interface FloatingRovoDrawerProps {
  decisions: Decision[];
  onOpenFullRovo: () => void;
}

const QUICK_PROMPTS = [
  'Why pgvector instead of Pinecone?',
  'Why AWS SQS instead of Kafka?',
  'Trace D-14',
];

export const FloatingRovoDrawer: React.FC<FloatingRovoDrawerProps> = ({
  decisions,
  onOpenFullRovo,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [trace, setTrace] = useState<LineageTrace | null>(() =>
    traceDecisionLineage('Why pgvector instead of Pinecone?', decisions)
  );
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open || !panelRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const tween = gsap.fromTo(
      panelRef.current,
      { y: 24, opacity: 0, scale: 0.96 },
      {
        y: 0,
        opacity: 1,
        scale: 1,
        duration: 0.44,
        ease: 'expo.out',
        clearProps: 'transform,opacity',
      }
    );
    return () => {
      tween.kill();
    };
  }, [open]);

  const runTrace = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setTrace(traceDecisionLineage(trimmed, decisions));
    setQuery('');
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {open && (
        <div
          ref={panelRef}
          data-floating-rovo-drawer="true"
          className="w-[min(92vw,390px)] bg-[#F7F3E8] border border-[#0F2438] rounded-xl shadow-2xl overflow-hidden"
        >
          <div className="bg-[#0F2438] text-[#F2ECDD] px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-md bg-[#1B354F] border border-[#7EB2D8]/40 flex items-center justify-center">
                <Bot className="w-4 h-4 text-[#7EB2D8]" aria-hidden="true" />
              </div>
              <div>
                <div className="font-display text-sm font-bold leading-tight">
                  Rovo Historian Quick-Trace
                </div>
                <div className="font-mono text-[10px] text-[#7EB2D8]">
                  Live lineage from any view
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Rovo Quick-Trace"
              className="w-8 h-8 rounded-md hover:bg-[#1B354F] flex items-center justify-center text-[#F2ECDD]/80 hover:text-[#F2ECDD] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-3.5">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => runTrace(p)}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded border border-[#D4CBB8] bg-[#F2ECDD] hover:bg-[#0F2438] hover:text-[#F2ECDD] text-[#0F2438] transition-colors cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>

            {trace && (
              <div className="bg-[#F2ECDD] border border-[#D4CBB8] rounded-lg p-3.5 space-y-2.5 max-h-56 overflow-y-auto">
                <div className="font-mono text-[10px] font-semibold text-[#4B5A6C] flex items-center justify-between">
                  <ScrambleText
                    text={`TRACE RESULT (${trace.chain.length} ${
                      trace.chain.length === 1 ? 'RECORD' : 'RECORDS'
                    })`}
                    triggerKey={trace.summary}
                  />
                </div>
                <p className="text-xs text-[#0F2438] leading-relaxed">
                  {trace.summary}
                </p>
                {trace.chain.map((node) => (
                  <div
                    key={node.decision.id}
                    className="bg-[#F7F3E8] border border-[#D4CBB8] rounded px-3 py-2 text-[11px] space-y-1"
                  >
                    <div className="flex items-center justify-between font-mono font-semibold text-[#0F2438]">
                      <span>{node.decision.id}</span>
                      <span
                        className={
                          node.decision.status === 'active'
                            ? 'text-[#14532D]'
                            : 'text-[#92400E]'
                        }
                      >
                        {node.decision.status}
                      </span>
                    </div>
                    <div className="text-[#4B5A6C]">
                      {node.decision.owner} · {node.decision.date}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runTrace(query);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask why a decision exists..."
                className="flex-1 text-xs px-3 py-2 rounded-md border border-[#D4CBB8] bg-[#F2ECDD] text-[#0F2438]"
              />
              <button
                type="submit"
                aria-label="Send quick trace query"
                className="px-3 py-2 rounded-md bg-[#0F2438] hover:bg-[#1B354F] text-[#F2ECDD] cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-[#7EB2D8]" />
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenFullRovo();
              }}
              className="kinetic-link w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#0F2438] hover:underline underline-offset-4 pt-1 cursor-pointer"
            >
              <span>Open Full Rovo Historian Workspace</span>
              <ArrowUpRight
                className="kinetic-arrow w-3.5 h-3.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      )}

      {/* Floating Magnetic Launcher Pill */}
      <MagneticButton
        type="button"
        rollLabel="Ask Rovo"
        data-cursor-label="ROVO"
        data-rovo-launcher="true"
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#0F2438] hover:bg-[#1B354F] text-[#F2ECDD] border border-[#7EB2D8]/50 shadow-xl text-xs font-bold cursor-pointer min-h-[46px]"
      >
        <Bot className="w-4 h-4 text-[#7EB2D8]" aria-hidden="true" />
        <span>{open ? 'Close Historian' : 'Ask Historian'}</span>
      </MagneticButton>
    </div>
  );
};
