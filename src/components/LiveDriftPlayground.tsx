import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { Decision, detectDriftForIssue } from '../domain/driftEngine';
import {
  MagneticButton,
  ScrambleText,
  SpotlightSurface,
} from './MotionPrimitives';

interface LiveDriftPlaygroundProps {
  decisions: Decision[];
  onPushToQueue: (input: {
    summary: string;
    description: string;
    components: string[];
    reporter: string;
  }) => void;
}

const PRESET_PROPOSALS = [
  {
    label: 'Introduce Pinecone vector DB',
    summary: 'Add Pinecone vector index for support knowledge base',
    description:
      'Stand up a managed Pinecone index to accelerate semantic retrieval across 10M articles.',
    components: ['ai-search', 'rag'],
  },
  {
    label: 'Self-host Apache Kafka',
    summary: 'Deploy Kafka brokers for billing event streaming',
    description:
      'Replace async queues with a self-hosted Apache Kafka cluster for invoice telemetry.',
    components: ['messaging', 'billing'],
  },
  {
    label: 'Store JWT in localStorage',
    summary: 'Persist auth JWT tokens in localStorage for fast boot',
    description:
      'Cache access and refresh JWTs in browser localStorage to avoid initial session fetches.',
    components: ['auth', 'web-app'],
  },
  {
    label: 'Aligned pgvector optimization',
    summary: 'Add HNSW index tuning to PostgreSQL pgvector embeddings',
    description:
      'Tune ef_construction on our existing PostgreSQL + pgvector table to cut P95 latency.',
    components: ['ai-search', 'platform-db'],
  },
];

export const LiveDriftPlayground: React.FC<LiveDriftPlaygroundProps> = ({
  decisions,
  onPushToQueue,
}) => {
  const [proposalText, setProposalText] = useState<string>(
    PRESET_PROPOSALS[0].description
  );
  const [proposalTitle, setProposalTitle] = useState<string>(
    PRESET_PROPOSALS[0].summary
  );
  const [proposalComponents, setProposalComponents] = useState<string[]>(
    PRESET_PROPOSALS[0].components
  );
  const [scanTick, setScanTick] = useState<number>(0);

  // Run the REAL domain drift engine live on every keystroke
  const liveFlags = useMemo(() => {
    return detectDriftForIssue(
      {
        key: 'LIVE-SIM',
        summary: proposalTitle,
        description: proposalText,
        components: proposalComponents,
      },
      decisions
    );
  }, [proposalTitle, proposalText, proposalComponents, decisions]);

  const hasConflict = liveFlags.length > 0;

  const applyPreset = (preset: (typeof PRESET_PROPOSALS)[number]) => {
    setProposalTitle(preset.summary);
    setProposalText(preset.description);
    setProposalComponents(preset.components);
    setScanTick((t) => t + 1);
  };

  return (
    <SpotlightSurface
      as="section"
      reticle
      data-live-playground="true"
      className="bg-[#F7F3E8] border border-[#0F2438]/30 rounded-xl overflow-hidden"
    >
      {/* Top Interactive Bar */}
      <div className="bg-[#0F2438] text-[#F2ECDD] px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Terminal className="w-4 h-4 text-[#7EB2D8]" aria-hidden="true" />
          <span className="font-display text-sm sm:text-base font-bold">
            Live Contradiction Sandbox
          </span>
          <span className="font-mono text-[11px] text-[#7EB2D8] hidden sm:inline">
            · Instant Keystroke Drift Evaluation
          </span>
        </div>

        <ScrambleText
          text={hasConflict ? 'VERDICT: DRIFT DETECTED' : 'VERDICT: ALIGNED'}
          triggerKey={`${hasConflict}-${scanTick}`}
          className={`font-mono text-xs font-bold ${
            hasConflict ? 'text-[#FF9494]' : 'text-[#8CE3A9]'
          }`}
        />
      </div>

      <div className="p-6 sm:p-7 space-y-5">
        {/* Preset Trigger Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono text-[#4B5A6C] mr-1">
            Test a proposal:
          </span>
          {PRESET_PROPOSALS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              data-cursor-label="TEST"
              onClick={() => applyPreset(preset)}
              className="text-xs font-semibold px-3 py-1.5 rounded-md border border-[#D4CBB8] bg-[#F2ECDD] hover:bg-[#0F2438] hover:text-[#F2ECDD] hover:border-[#0F2438] text-[#0F2438] transition-all duration-200 expo-transition hover:-translate-y-0.5 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Split Live Input & Live Animated Verdict */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-6 space-y-3">
            <input
              type="text"
              value={proposalTitle}
              onChange={(e) => {
                setProposalTitle(e.target.value);
                setScanTick((t) => t + 1);
              }}
              placeholder="Proposed Jira ticket summary..."
              className="w-full text-sm font-semibold px-4 py-2.5 rounded-md border border-[#D4CBB8] bg-[#F2ECDD] text-[#0F2438]"
            />
            <textarea
              rows={3}
              value={proposalText}
              onChange={(e) => {
                setProposalText(e.target.value);
                setScanTick((t) => t + 1);
              }}
              placeholder="Type any technical proposal (e.g. 'Use Pinecone', 'Deploy Kafka', 'Store JWT in localStorage')..."
              className="w-full text-sm px-4 py-2.5 rounded-md border border-[#D4CBB8] bg-[#F2ECDD] text-[#0F2438] leading-relaxed"
            />
          </div>

          {/* Live Animated Verdict Box */}
          <div
            className={`lg:col-span-6 relative rounded-lg border p-5 flex flex-col justify-between gap-4 overflow-hidden transition-colors duration-300 ${
              hasConflict
                ? 'bg-[#F8E8E6] border-[#B62020]/40'
                : 'bg-[#E5EFE8] border-[#14532D]/30'
            }`}
          >
            {/* Burst Scan Sweep on Every Proposal Change */}
            <div
              key={`sandbox-scan-${scanTick}`}
              aria-hidden="true"
              className={`drift-scan-beam pointer-events-none absolute inset-x-0 top-0 h-14 ${
                hasConflict
                  ? 'bg-gradient-to-b from-transparent via-[#B62020]/25 to-transparent border-b border-[#B62020]/55'
                  : 'bg-gradient-to-b from-transparent via-[#14532D]/20 to-transparent border-b border-[#14532D]/45'
              }`}
            />

            {hasConflict ? (
              <div className="relative z-10 space-y-2">
                <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#B62020]">
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  <span>
                    Blocked by {liveFlags[0].decisionId} ({liveFlags[0].author})
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#0F2438] leading-snug">
                  {liveFlags[0].rationale}
                </p>
                <p className="text-xs text-[#0F2438]/80 italic leading-relaxed">
                  &ldquo;{liveFlags[0].sourceQuote}&rdquo;
                </p>
              </div>
            ) : (
              <div className="relative z-10 space-y-2">
                <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#14532D]">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>No Active Ledger Contradictions</span>
                </div>
                <p className="text-sm text-[#14532D]/90 leading-relaxed">
                  This proposal passes all active architectural decisions in the
                  ledger. Try typing &ldquo;Pinecone&rdquo;, &ldquo;Kafka&rdquo;,
                  or &ldquo;localStorage&rdquo; to trigger instant detection.
                </p>
              </div>
            )}

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#0F2438]/12">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#4B5A6C]">
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Live `detectDriftForIssue()` output
              </span>
              <MagneticButton
                type="button"
                rollLabel="Create Ticket"
                data-cursor-label="PUSH"
                onClick={() => {
                  if (!proposalTitle.trim()) return;
                  onPushToQueue({
                    summary: proposalTitle.trim(),
                    description: proposalText.trim(),
                    components: proposalComponents,
                    reporter: 'Alex Rivera',
                  });
                }}
                className="kinetic-link inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0F2438] hover:bg-[#1B354F] text-[#F2ECDD] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
              >
                <span>Create in Queue</span>
                <ArrowUpRight
                  className="kinetic-arrow w-3.5 h-3.5 text-[#7EB2D8] shrink-0"
                  aria-hidden="true"
                />
              </MagneticButton>
            </div>
          </div>
        </div>
      </div>
    </SpotlightSurface>
  );
};
