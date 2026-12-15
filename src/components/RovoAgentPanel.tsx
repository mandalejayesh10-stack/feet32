import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowUpRight, Bot, GitCommitHorizontal, Send } from 'lucide-react';
import {
  Decision,
  LineageTrace,
  traceDecisionLineage,
} from '../domain/driftEngine';
import {
  MagneticButton,
  ScrambleText,
  SpotlightSurface,
} from './MotionPrimitives';

interface RovoAgentPanelProps {
  decisions: Decision[];
}

interface AgentMessage {
  id: string;
  role: 'user' | 'rovo';
  text: string;
  trace?: LineageTrace;
}

const SUGGESTED_QUESTIONS = [
  'Why do we use pgvector instead of Pinecone?',
  'Why do we use AWS SQS instead of Kafka?',
  'Why do we store auth tokens in httpOnly cookies?',
  'Trace D-14',
];

export const RovoAgentPanel: React.FC<RovoAgentPanelProps> = ({
  decisions,
}) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AgentMessage[]>([
    {
      id: 'init-1',
      role: 'rovo',
      text: 'Hi! I am Decision Historian, your Rovo Agent backed by the trace-decision-lineage Forge skill. Ask me "why do we use X?" to inspect the full decision lineage — original owner, date, challenges, and supersession reasons.',
    },
  ]);

  const threadRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const latestNodes = el.querySelectorAll('[data-msg-latest="true"]');
      if (latestNodes.length > 0) {
        gsap.fromTo(
          latestNodes,
          { y: 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.52,
            stagger: 0.08,
            ease: 'expo.out',
            clearProps: 'transform,opacity',
          }
        );
      }

      const connectors = el.querySelectorAll('[data-lineage-rail="true"]');
      if (connectors.length > 0) {
        gsap.fromTo(
          connectors,
          { scaleY: 0 },
          {
            scaleY: 1,
            duration: 0.65,
            ease: 'expo.out',
            clearProps: 'transform',
          }
        );
      }
    }, el);

    return () => ctx.revert();
  }, [messages.length]);

  const askQuestion = (question: string) => {
    const q = question.trim();
    if (!q) return;

    const trace = traceDecisionLineage(q, decisions);
    const userMsg: AgentMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: q,
    };
    const rovoMsg: AgentMessage = {
      id: `r-${Date.now() + 1}`,
      role: 'rovo',
      text: trace.summary,
      trace,
    };

    setMessages((prev) => [...prev, userMsg, rovoMsg]);
    setInput('');
  };

  return (
    <SpotlightSurface className="bg-[#F7F3E8] border border-[#D4CBB8] rounded-lg overflow-hidden">
      {/* Deep Ink Navy Agent Header */}
      <div className="bg-[#0F2438] text-[#F2ECDD] px-6 py-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-md border border-[#7EB2D8]/35 bg-[#1B354F] flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5 text-[#7EB2D8]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#F2ECDD]">
              Rovo Agent: Decision Historian
            </h2>
            <p className="text-xs text-[#F2ECDD]/75 mt-0.5">
              Forge{' '}
              <code className="font-mono text-[#7EB2D8]">rovo:agent</code> +{' '}
              <code className="font-mono text-[#7EB2D8]">
                trace-decision-lineage
              </code>{' '}
              skill
            </p>
          </div>
        </div>

        <ScrambleText
          text="Trace the Why"
          className="font-mono text-xs text-[#7EB2D8] font-semibold"
        />
      </div>

      <div className="p-6 sm:p-8 space-y-6">
        {/* Suggested Queries */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-[#4B5A6C]">
            Suggested Lineage Queries
          </div>
          <div className="flex flex-wrap gap-2.5">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                data-cursor-label="ASK"
                onClick={() => askQuestion(q)}
                className="text-xs font-semibold px-3.5 py-2 rounded-md border border-[#D4CBB8] bg-[#F2ECDD] hover:border-[#0F2438] hover:bg-[#0F2438] hover:text-[#F2ECDD] text-[#0F2438] transition-all duration-300 expo-transition hover:-translate-y-0.5 cursor-pointer min-h-[38px]"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Message Thread */}
        <div
          ref={threadRef}
          className="space-y-5 max-h-[680px] overflow-y-auto pr-1 pt-5 border-t border-[#D4CBB8]"
        >
          {messages.map((msg, idx) => {
            const isRecent = idx >= messages.length - 2 && messages.length > 1;
            return (
              <div
                key={msg.id}
                data-msg-latest={isRecent ? 'true' : 'false'}
                className={`flex ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-3xl rounded-lg p-5 text-[15px] ${
                    msg.role === 'user'
                      ? 'bg-[#0F2438] text-[#F2ECDD]'
                      : 'bg-[#F2ECDD] border border-[#D4CBB8] text-[#0F2438]'
                  }`}
                >
                  <div
                    className={`text-[11px] font-mono font-semibold mb-1.5 ${
                      msg.role === 'user' ? 'text-[#7EB2D8]' : 'text-[#4B5A6C]'
                    }`}
                  >
                    {msg.role === 'user' ? 'You' : 'Decision Historian'}
                  </div>

                  <p className="leading-relaxed">{msg.text}</p>

                  {msg.trace && msg.trace.chain.length > 0 && (
                    <div className="mt-5 pt-4 border-t border-[#D4CBB8] space-y-4">
                      <div className="font-mono text-xs font-semibold text-[#4B5A6C] tabular-nums">
                        Decision Lineage ({msg.trace.chain.length}{' '}
                        {msg.trace.chain.length === 1 ? 'record' : 'records'})
                      </div>

                      <div className="relative pl-5 space-y-3">
                        {/* Animated Lineage Connector Rail + Continuous Luminous Packet Pulse */}
                        <span
                          aria-hidden="true"
                          data-lineage-rail={isRecent ? 'true' : 'false'}
                          className="absolute left-1.5 top-3 bottom-3 w-[2px] bg-[#0F2438]/25 origin-top overflow-hidden"
                        >
                          <span className="lineage-pulse-packet absolute left-0 right-0 h-8 -mt-4 bg-gradient-to-b from-transparent via-[#7EB2D8] to-transparent" />
                        </span>

                        {msg.trace.chain.map((node, nodeIdx) => (
                          <SpotlightSurface
                            key={node.decision.id}
                            reticle
                            className="relative bg-[#F7F3E8] border border-[#D4CBB8] rounded-md p-4 text-xs space-y-2"
                          >
                            <span
                              aria-hidden="true"
                              className={`absolute -left-[17px] top-5 w-2.5 h-2.5 rounded-full border-2 border-[#F2ECDD] ${
                                node.decision.status === 'active'
                                  ? 'bg-[#14532D]'
                                  : 'bg-[#92400E]'
                              }`}
                            />

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                <GitCommitHorizontal
                                  className="w-4 h-4 text-[#0F2438]"
                                  aria-hidden="true"
                                />
                                <ScrambleText
                                  text={`0${nodeIdx + 1}. ${node.decision.id}`}
                                  triggerKey={`${msg.id}-${node.decision.id}`}
                                  className="font-mono font-semibold text-[#0F2438] tabular-nums"
                                />
                                <span
                                  aria-hidden="true"
                                  className="text-[#4B5A6C]"
                                >
                                  ·
                                </span>
                                <span className="text-[#4B5A6C] font-semibold">
                                  {node.relationship === 'origin'
                                    ? 'Original Decision'
                                    : 'Superseded By'}
                                </span>
                                <span
                                  aria-hidden="true"
                                  className="text-[#4B5A6C]"
                                >
                                  ·
                                </span>
                                <span
                                  className={`font-semibold capitalize ${
                                    node.decision.status === 'active'
                                      ? 'text-[#14532D]'
                                      : 'text-[#92400E]'
                                  }`}
                                >
                                  {node.decision.status}
                                </span>
                              </div>

                              <span className="text-[#4B5A6C]">
                                {node.decision.owner}
                                <span className="mx-1.5" aria-hidden="true">
                                  ·
                                </span>
                                <span className="font-mono tabular-nums">
                                  {node.decision.date}
                                </span>
                              </span>
                            </div>

                            <p className="text-sm text-[#0F2438] leading-relaxed">
                              {node.decision.text}
                            </p>

                            {node.decision.supersessionReason &&
                              node.relationship === 'superseded-by' && (
                                <p className="text-xs text-[#0F2438] bg-[#F4E9D6] border border-[#92400E]/25 rounded px-3 py-2">
                                  <span className="font-semibold text-[#92400E]">
                                    Why it changed:
                                  </span>{' '}
                                  {node.decision.supersessionReason}
                                </p>
                              )}

                            <a
                              href={node.decision.sourceLink}
                              target="_blank"
                              rel="noreferrer"
                              className="kinetic-link inline-flex items-center gap-1 font-semibold text-[#0F2438] underline decoration-[#D4CBB8] underline-offset-4 hover:decoration-[#0F2438] pt-0.5"
                            >
                              {node.decision.sourceLabel}
                              <ArrowUpRight
                                className="kinetic-arrow w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                            </a>
                          </SpotlightSurface>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Query Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(input);
          }}
          className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-[#D4CBB8]"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Ask Decision Historian: "Why do we use pgvector?"'
            className="flex-1 text-sm px-4 py-3 rounded-md border border-[#D4CBB8] bg-[#F2ECDD] text-[#0F2438] placeholder:text-[#4B5A6C]/70 min-h-[46px]"
          />
          <MagneticButton
            type="submit"
            rollLabel="Ask Rovo"
            data-cursor-label="TRACE"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-[#0F2438] hover:bg-[#1B354F] text-[#F2ECDD] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[46px]"
          >
            <Send className="w-4 h-4 text-[#7EB2D8]" aria-hidden="true" />
            <span>Ask Rovo</span>
          </MagneticButton>
        </form>
      </div>
    </SpotlightSurface>
  );
};
