import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Boxes,
  Check,
  Copy,
  Cpu,
  Database,
  GitMerge,
  Terminal,
} from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const DEPLOY_COMMANDS = `npm run build
cd forge && npm install && npm run build
forge register && forge deploy && forge install`;

export const ForgeArchitectureView: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const gridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !gridRef.current) return;

    const ctx = gsap.context(() => {
      const blocks = gsap.utils.toArray<HTMLElement>('[data-spec-block]');
      gsap.fromTo(
        blocks,
        { y: 16, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.45,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );

      blocks.forEach((block) => {
        gsap.fromTo(
          block,
          { y: 12 },
          {
            y: 0,
            duration: 0.45,
            ease: 'power2.out',
            immediateRender: false,
            clearProps: 'transform',
            scrollTrigger: {
              trigger: block,
              start: 'top 95%',
              once: true,
            },
          }
        );
      });
    }, gridRef);

    return () => ctx.revert();
  }, []);

  const handleCopyCommands = async () => {
    try {
      await navigator.clipboard.writeText(DEPLOY_COMMANDS);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div ref={gridRef} className="space-y-8">
      {/* Architecture Overview Header */}
      <section
        data-spec-block
        className="bg-[#F7F3E8] border border-[#D4CBB8] rounded-lg p-6 sm:p-8 space-y-3"
      >
        <div className="font-mono text-xs text-[#4B5A6C]">
          forge/manifest.yml · Custom UI + Forge Runtime
        </div>
        <h2 className="editorial-headline text-2xl font-semibold text-[#0F2438]">
          Atlassian Forge App Architecture
        </h2>
        <p className="text-[15px] text-[#0F2438]/85 leading-relaxed max-w-[75ch]">
          This repository includes both the complete Atlassian Forge app in{' '}
          <code className="font-mono text-xs bg-[#ECE4D2] px-1.5 py-0.5 rounded text-[#0F2438]">
            forge/
          </code>{' '}
          and this interactive Decision Drift Studio (which also compiles to{' '}
          <code className="font-mono text-xs bg-[#ECE4D2] px-1.5 py-0.5 rounded text-[#0F2438]">
            dist/
          </code>{' '}
          as the Forge Custom UI resource).
        </p>
      </section>

      {/* 2x2 Architectural Spec Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article
          data-spec-block
          className="bg-[#F7F3E8] border border-[#D4CBB8] rounded-lg p-6 sm:p-7 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#D4CBB8]">
            <h3 className="font-display text-lg font-semibold text-[#0F2438]">
              01. Event Triggers (Capture &amp; Detect)
            </h3>
            <Cpu className="w-4 h-4 text-[#4B5A6C] shrink-0" aria-hidden="true" />
          </div>
          <ul className="space-y-2.5 text-sm text-[#0F2438]/90 leading-relaxed">
            <li>
              <code className="font-mono text-xs text-[#0F2438] font-bold">
                avi:jira:created:issue
              </code>{' '}
              &amp;{' '}
              <code className="font-mono text-xs text-[#0F2438] font-bold">
                avi:jira:updated:issue
              </code>{' '}
              →{' '}
              <code className="font-mono text-xs text-[#4B5A6C]">
                issueDriftTriggerFunc
              </code>
            </li>
            <li>
              <code className="font-mono text-xs text-[#0F2438] font-bold">
                avi:jira:commented:issue
              </code>{' '}
              → parses{' '}
              <code className="font-mono text-xs text-[#4B5A6C]">Decision:</code>{' '}
              blocks
            </li>
            <li>
              <code className="font-mono text-xs text-[#0F2438] font-bold">
                avi:confluence:created:page
              </code>{' '}
              &amp;{' '}
              <code className="font-mono text-xs text-[#0F2438] font-bold">
                updated:page
              </code>{' '}
              → parses Confluence decision pages
            </li>
          </ul>
        </article>

        <article
          data-spec-block
          className="bg-[#F7F3E8] border border-[#D4CBB8] rounded-lg p-6 sm:p-7 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#D4CBB8]">
            <h3 className="font-display text-lg font-semibold text-[#0F2438]">
              02. Jira UI &amp; Rovo Agent Modules
            </h3>
            <Boxes className="w-4 h-4 text-[#4B5A6C] shrink-0" aria-hidden="true" />
          </div>
          <ul className="space-y-2.5 text-sm text-[#0F2438]/90 leading-relaxed">
            <li>
              <code className="font-mono text-xs text-[#0F2438] font-bold">
                jira:issuePanel
              </code>{' '}
              (<code className="font-mono text-xs text-[#4B5A6C]">decision-drift-panel</code>)
            </li>
            <li>
              <code className="font-mono text-xs text-[#0F2438] font-bold">
                jira:issueAction
              </code>{' '}
              (<code className="font-mono text-xs text-[#4B5A6C]">mark-issue-as-decision</code>)
            </li>
            <li>
              <code className="font-mono text-xs text-[#0F2438] font-bold">
                jira:projectPage
              </code>{' '}
              (<code className="font-mono text-xs text-[#4B5A6C]">decision-ledger-page</code>)
            </li>
            <li>
              <code className="font-mono text-xs text-[#0F2438] font-bold">
                rovo:agent
              </code>{' '}
              (<code className="font-mono text-xs text-[#4B5A6C]">decision-historian-agent</code>)
              +{' '}
              <code className="font-mono text-xs text-[#4B5A6C]">
                trace-decision-lineage
              </code>{' '}
              &amp;{' '}
              <code className="font-mono text-xs text-[#4B5A6C]">
                search-decisions
              </code>
            </li>
          </ul>
        </article>

        <article
          data-spec-block
          className="bg-[#F7F3E8] border border-[#D4CBB8] rounded-lg p-6 sm:p-7 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#D4CBB8]">
            <h3 className="font-display text-lg font-semibold text-[#0F2438]">
              03. Forge Storage Decision Ledger
            </h3>
            <Database
              className="w-4 h-4 text-[#4B5A6C] shrink-0"
              aria-hidden="true"
            />
          </div>
          <p className="text-sm text-[#0F2438]/90 leading-relaxed">
            Stores structured Decision objects, immutable supersession links (
            <code className="font-mono text-xs font-bold text-[#0F2438]">
              supersedes
            </code>{' '}
            /{' '}
            <code className="font-mono text-xs font-bold text-[#0F2438]">
              supersededBy
            </code>
            ), and per-issue conflict flags via{' '}
            <code className="font-mono text-xs text-[#4B5A6C]">@forge/api</code>{' '}
            <code className="font-mono text-xs text-[#4B5A6C]">storage</code>.
          </p>
        </article>

        <article
          data-spec-block
          className="bg-[#F7F3E8] border border-[#D4CBB8] rounded-lg p-6 sm:p-7 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#D4CBB8]">
            <h3 className="font-display text-lg font-semibold text-[#0F2438]">
              04. Teamwork Graph (Stretch Hook)
            </h3>
            <GitMerge
              className="w-4 h-4 text-[#4B5A6C] shrink-0"
              aria-hidden="true"
            />
          </div>
          <p className="text-sm text-[#0F2438]/90 leading-relaxed">
            <code className="font-mono text-xs text-[#0F2438] font-bold">
              forge/src/services/teamworkGraph.ts
            </code>{' '}
            models{' '}
            <code className="font-mono text-xs text-[#4B5A6C]">DECIDES_FOR</code>,{' '}
            <code className="font-mono text-xs text-[#4B5A6C]">SUPERSEDES</code>,
            and{' '}
            <code className="font-mono text-xs text-[#4B5A6C]">FLAGGED_ON</code>{' '}
            edges behind{' '}
            <code className="font-mono text-xs text-[#0F2438]">
              ENABLE_TEAMWORK_GRAPH=true
            </code>{' '}
            so it degrades gracefully on standard tenants.
          </p>
        </article>
      </div>

      {/* Deep Ink Navy Deployment CLI Strip */}
      <section
        data-spec-block
        className="bg-[#0F2438] text-[#F2ECDD] rounded-lg p-6 sm:p-7 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F2ECDD]/15">
          <div className="flex items-center gap-2.5 text-xs font-mono text-[#7EB2D8]">
            <Terminal className="w-4 h-4" aria-hidden="true" />
            <span>Deploy to Atlassian Cloud</span>
          </div>
          <button
            type="button"
            onClick={handleCopyCommands}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-md border border-[#F2ECDD]/25 hover:bg-[#1B354F] text-[#F2ECDD] transition-colors cursor-pointer min-h-[36px]"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#7EB2D8]" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                Copy Commands
              </>
            )}
          </button>
        </div>

        <pre className="font-mono text-xs sm:text-sm text-[#F2ECDD]/90 leading-7 overflow-x-auto">
          <code>{DEPLOY_COMMANDS}</code>
        </pre>
      </section>
    </div>
  );
};
