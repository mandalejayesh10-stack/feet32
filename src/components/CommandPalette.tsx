import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ArrowUpRight,
  BookOpen,
  Compass,
  FileWarning,
  Search,
  X,
} from 'lucide-react';
import { Decision, JiraIssue } from '../domain/driftEngine';

type TabId = 'jira' | 'ledger' | 'rovo' | 'replay' | 'forge';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  decisions: Decision[];
  issues: JiraIssue[];
  onSelectTab: (tab: TabId) => void;
  onSelectIssue: (issueKey: string) => void;
}

interface PaletteItem {
  id: string;
  group: 'Views' | 'Jira Tickets' | 'Decisions';
  label: string;
  meta: string;
  action: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  decisions,
  issues,
  onSelectTab,
  onSelectIssue,
}) => {
  const [query, setQuery] = useState('');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const raf = requestAnimationFrame(() => inputRef.current?.focus());

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    if (
      dialogRef.current &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      gsap.fromTo(
        dialogRef.current,
        { y: -16, scale: 0.96, opacity: 0 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.36,
          ease: 'expo.out',
          clearProps: 'transform,opacity',
        }
      );
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const items = useMemo<PaletteItem[]>(() => {
    const viewItems: PaletteItem[] = [
      {
        id: 'v-jira',
        group: 'Views',
        label: '01. Issue Panel & Live Drift Radar',
        meta: 'Workspace',
        action: () => onSelectTab('jira'),
      },
      {
        id: 'v-ledger',
        group: 'Views',
        label: '02. Decision Ledger',
        meta: `${decisions.length} records`,
        action: () => onSelectTab('ledger'),
      },
      {
        id: 'v-rovo',
        group: 'Views',
        label: '03. Rovo Decision Historian',
        meta: 'Lineage Agent',
        action: () => onSelectTab('rovo'),
      },
      {
        id: 'v-replay',
        group: 'Views',
        label: '04. Q3 Rework Replay',
        meta: '14 days prevented',
        action: () => onSelectTab('replay'),
      },
      {
        id: 'v-forge',
        group: 'Views',
        label: '05. Forge Architecture Spec',
        meta: 'forge/manifest.yml',
        action: () => onSelectTab('forge'),
      },
    ];

    const issueItems: PaletteItem[] = issues.map((issue) => ({
      id: `i-${issue.key}`,
      group: 'Jira Tickets',
      label: `${issue.key} — ${issue.summary}`,
      meta: issue.status,
      action: () => {
        onSelectIssue(issue.key);
        onSelectTab('jira');
      },
    }));

    const decisionItems: PaletteItem[] = decisions.map((d) => ({
      id: `d-${d.id}`,
      group: 'Decisions',
      label: `${d.id} — ${d.title}`,
      meta: d.status,
      action: () => onSelectTab('ledger'),
    }));

    const all = [...viewItems, ...issueItems, ...decisionItems];
    if (!query.trim()) return all;
    const q = query.toLowerCase();
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [decisions, issues, query, onSelectIssue, onSelectTab]);

  if (!open) return null;

  return (
    <div
      data-command-palette="true"
      onClick={onClose}
      className="fixed inset-0 z-[80] bg-[#0F2438]/65 backdrop-blur-sm flex items-start justify-center px-4 pt-20 sm:pt-28"
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-[#F7F3E8] border border-[#0F2438] rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#D4CBB8] bg-[#F2ECDD]">
          <Search
            className="w-4 h-4 text-[#4B5A6C] shrink-0"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a decision (D-14), Jira ticket (ENG-429), or view..."
            className="flex-1 bg-transparent text-sm text-[#0F2438] placeholder:text-[#4B5A6C]/75 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="w-7 h-7 rounded hover:bg-[#ECE4D2] flex items-center justify-center text-[#4B5A6C] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-[#D4CBB8]/60">
          {items.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#4B5A6C]">
              No matching views, tickets, or decisions.
            </div>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.action();
                  onClose();
                }}
                className="kinetic-link w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#0F2438] hover:text-[#F2ECDD] text-[#0F2438] transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.group === 'Views' ? (
                    <Compass
                      className="w-4 h-4 text-[#4B5A6C] group-hover:text-[#7EB2D8] shrink-0"
                      aria-hidden="true"
                    />
                  ) : item.group === 'Jira Tickets' ? (
                    <FileWarning
                      className="w-4 h-4 text-[#4B5A6C] group-hover:text-[#7EB2D8] shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <BookOpen
                      className="w-4 h-4 text-[#4B5A6C] group-hover:text-[#7EB2D8] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span className="text-xs sm:text-sm font-semibold truncate">
                    {item.label}
                  </span>
                </div>

                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#4B5A6C] group-hover:text-[#7EB2D8] shrink-0">
                  {item.meta}
                  <ArrowUpRight
                    className="kinetic-arrow w-3.5 h-3.5"
                    aria-hidden="true"
                  />
                </span>
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2.5 bg-[#ECE4D2]/75 border-t border-[#D4CBB8] flex items-center justify-between text-[11px] font-mono text-[#4B5A6C]">
          <span>Quick Jump · Decision Drift Studio</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
};
