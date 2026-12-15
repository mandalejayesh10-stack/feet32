import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  AlertTriangle,
  ArrowUpRight,
  GitBranch,
  Radar,
  ShieldCheck,
} from 'lucide-react';
import { ConflictFlag, Decision, JiraIssue } from '../domain/driftEngine';
import { MagneticButton, ScrambleText } from './MotionPrimitives';

interface DecisionGraphVisualizerProps {
  decisions: Decision[];
  issues: JiraIssue[];
  flagsByIssue: Record<string, ConflictFlag[]>;
  selectedIssueKey: string;
  onInspectIssue: (issueKey: string) => void;
  onOpenLedger: () => void;
}

interface GraphNode {
  id: string;
  kind: 'decision' | 'issue';
  label: string;
  subtitle: string;
  owner: string;
  status: string;
  x: number;
  y: number;
  hasConflict: boolean;
  isSuperseded: boolean;
}

interface GraphEdge {
  id: string;
  from: GraphNode;
  to: GraphNode;
  kind: 'conflict' | 'supersedes' | 'aligned';
  label?: string;
}

export const DecisionGraphVisualizer: React.FC<
  DecisionGraphVisualizerProps
> = ({
  decisions,
  issues,
  flagsByIssue,
  selectedIssueKey,
  onInspectIssue,
  onOpenLedger,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [sweepCount, setSweepCount] = useState<number>(1);
  const sweepRef = useRef<SVGGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Build deterministic spatial layout from REAL live decisions & issues
  const { nodes, edges, openFlagCount } = useMemo(() => {
    const decisionNodes: GraphNode[] = decisions.slice(0, 6).map((d, idx) => {
      const total = Math.min(decisions.length, 6);
      const yStep = total > 1 ? 260 / (total - 1) : 0;
      const y = total === 1 ? 185 : 55 + idx * yStep;
      const x = d.status === 'superseded' ? 245 : 170 + (idx % 2) * 52;
      const isConflicted = Object.values(flagsByIssue)
        .flat()
        .some((f) => f.status === 'open' && f.decisionId === d.id);
      return {
        id: d.id,
        kind: 'decision',
        label: d.id,
        subtitle: d.title,
        owner: d.owner,
        status: d.status,
        x,
        y,
        hasConflict: isConflicted,
        isSuperseded: d.status === 'superseded',
      };
    });

    const issueNodes: GraphNode[] = issues.slice(0, 5).map((issue, idx) => {
      const total = Math.min(issues.length, 5);
      const yStep = total > 1 ? 240 / (total - 1) : 0;
      const y = total === 1 ? 185 : 65 + idx * yStep;
      const x = 675 - (idx % 2) * 55;
      const openFlags = (flagsByIssue[issue.key] ?? []).filter(
        (f) => f.status === 'open'
      );
      return {
        id: issue.key,
        kind: 'issue',
        label: issue.key,
        subtitle: issue.summary,
        owner: issue.reporter,
        status: openFlags.length > 0 ? 'Drift Flagged' : issue.status,
        x,
        y,
        hasConflict: openFlags.length > 0,
        isSuperseded: false,
      };
    });

    const allNodes = [...decisionNodes, ...issueNodes];
    const nodeById = new Map(allNodes.map((n) => [n.id, n]));
    const builtEdges: GraphEdge[] = [];

    // Supersession chains (D-15 -> D-14)
    for (const d of decisions) {
      if (d.supersedes) {
        const from = nodeById.get(d.id);
        const to = nodeById.get(d.supersedes);
        if (from && to) {
          builtEdges.push({
            id: `sup-${d.id}-${d.supersedes}`,
            from,
            to,
            kind: 'supersedes',
            label: 'SUPERSEDES',
          });
        }
      }
    }

    // Issue <-> Decision edges (Conflicts + Shared Component Alignments)
    let openFlagsTotal = 0;
    for (const issue of issues.slice(0, 5)) {
      const issueNode = nodeById.get(issue.key);
      if (!issueNode) continue;
      const flags = flagsByIssue[issue.key] ?? [];
      const open = flags.filter((f) => f.status === 'open');
      openFlagsTotal += open.length;

      for (const flag of open) {
        const decNode = nodeById.get(flag.decisionId);
        if (decNode) {
          builtEdges.push({
            id: `conflict-${issue.key}-${flag.decisionId}`,
            from: issueNode,
            to: decNode,
            kind: 'conflict',
            label: 'DRIFT CONFLICT',
          });
        }
      }

      // Link aligned tickets to decisions sharing a component
      for (const d of decisions.slice(0, 6)) {
        if (d.status !== 'active') continue;
        const alreadyConflict = open.some((f) => f.decisionId === d.id);
        if (alreadyConflict) continue;
        const sharesComponent = d.components.some((c) =>
          issue.components.includes(c)
        );
        if (sharesComponent) {
          const decNode = nodeById.get(d.id);
          if (decNode) {
            builtEdges.push({
              id: `align-${issue.key}-${d.id}`,
              from: issueNode,
              to: decNode,
              kind: 'aligned',
            });
          }
        }
      }
    }

    return {
      nodes: allNodes,
      edges: builtEdges,
      openFlagCount: openFlagsTotal,
    };
  }, [decisions, issues, flagsByIssue]);

  // Animated 360-degree Radar Sweep inside the topology canvas
  useEffect(() => {
    if (!sweepRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const tween = gsap.fromTo(
      sweepRef.current,
      { rotation: 0, transformOrigin: '430px 185px' },
      {
        rotation: 360,
        duration: 4.8,
        ease: 'none',
        repeat: -1,
      }
    );
    return () => {
      tween.kill();
    };
  }, []);

  // Burst pulse when user clicks "Run Topology Sweep"
  const triggerManualSweep = () => {
    setSweepCount((c) => c + 1);
    if (!containerRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(
      containerRef.current.querySelectorAll('[data-graph-node]'),
      { scale: 1 },
      {
        scale: 1.18,
        duration: 0.24,
        stagger: 0.045,
        yoyo: true,
        repeat: 1,
        ease: 'expo.out',
        transformOrigin: 'center center',
      }
    );
  };

  const activeNode =
    nodes.find((n) => n.id === hoveredId) ??
    nodes.find((n) => n.id === selectedIssueKey) ??
    nodes[0];

  const isEdgeHighlighted = (edge: GraphEdge) => {
    if (!hoveredId) return true;
    return edge.from.id === hoveredId || edge.to.id === hoveredId;
  };

  const makeCurvePath = (from: GraphNode, to: GraphNode) => {
    const midX = (from.x + to.x) / 2;
    const midY = (from.y + to.y) / 2 - (from.x === to.x ? 0 : 22);
    return `M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`;
  };

  return (
    <section
      ref={containerRef}
      data-topology-visualizer="true"
      className="relative bg-[#0F2438] text-[#F2ECDD] border border-[#1B354F] rounded-xl overflow-hidden shadow-xl"
    >
      {/* Top Bar */}
      <div className="px-6 py-4 border-b border-[#F2ECDD]/12 flex flex-wrap items-center justify-between gap-4 bg-[#0B1C2C]/80">
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-8 h-8 rounded-md bg-[#1B354F] border border-[#7EB2D8]/35 flex items-center justify-center">
            <Radar className="w-4 h-4 text-[#7EB2D8]" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-[#7EB2D8]">
              <ScrambleText
                text="LIVE TOPOLOGY · DECISION-TO-TICKET GRAPH"
                triggerKey={sweepCount}
                className="font-semibold"
              />
            </div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#F2ECDD]">
              Real-Time Contradiction &amp; Supersession Radar
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <MagneticButton
            type="button"
            rollLabel="Run Sweep"
            data-cursor-label="SWEEP"
            onClick={triggerManualSweep}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-[#7EB2D8]/45 bg-[#1B354F]/70 hover:bg-[#7EB2D8] text-[#F2ECDD] hover:text-[#0F2438] text-xs font-semibold transition-colors cursor-pointer min-h-[38px]"
          >
            <Radar className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Run Sweep</span>
          </MagneticButton>
        </div>
      </div>

      {/* Main Split Stage: Interactive SVG Graph + Floating Node Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-8 relative p-4 sm:p-6 bg-[radial-gradient(circle_at_50%_50%,rgba(126,178,216,0.12),transparent_68%)]">
          {/* Subtle Coordinate Grid Overlay */}
          <svg
            viewBox="0 0 860 370"
            className="w-full h-auto block select-none"
            role="img"
            aria-label="Interactive Decision Lineage and Ticket Drift Topology Graph"
          >
            <defs>
              <radialGradient id="radarCone" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#7EB2D8" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#7EB2D8" stopOpacity="0" />
              </radialGradient>
              <filter id="glowNode">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Concentric Radar Rings */}
            <circle
              cx="430"
              cy="185"
              r="72"
              fill="none"
              stroke="#7EB2D8"
              strokeOpacity="0.14"
              strokeDasharray="4 6"
            />
            <circle
              cx="430"
              cy="185"
              r="142"
              fill="none"
              stroke="#7EB2D8"
              strokeOpacity="0.12"
              strokeDasharray="4 8"
            />
            <circle
              cx="430"
              cy="185"
              r="212"
              fill="none"
              stroke="#7EB2D8"
              strokeOpacity="0.09"
            />

            {/* Column Axis Labels */}
            <text
              x="170"
              y="26"
              textAnchor="middle"
              fill="#7EB2D8"
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
              letterSpacing="1.2"
            >
              DECISION LEDGER
            </text>
            <text
              x="670"
              y="26"
              textAnchor="middle"
              fill="#F2ECDD"
              fillOpacity="0.7"
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
              letterSpacing="1.2"
            >
              LIVE JIRA TICKETS
            </text>

            {/* Continuous 360° Rotating Radar Sweep Sector */}
            <g ref={sweepRef} style={{ pointerEvents: 'none' }}>
              <path
                d="M 430 185 L 430 10 A 175 175 0 0 1 562 72 Z"
                fill="url(#radarCone)"
              />
              <line
                x1="430"
                y1="185"
                x2="430"
                y2="10"
                stroke="#7EB2D8"
                strokeOpacity="0.45"
                strokeWidth="1.25"
              />
            </g>

            {/* Edges + Animated Data Packets */}
            {edges.map((edge, idx) => {
              const pathD = makeCurvePath(edge.from, edge.to);
              const highlighted = isEdgeHighlighted(edge);
              const stroke =
                edge.kind === 'conflict'
                  ? '#F06B6B'
                  : edge.kind === 'supersedes'
                    ? '#E8B86D'
                    : '#7EB2D8';

              return (
                <g
                  key={edge.id}
                  style={{
                    opacity: highlighted ? 1 : 0.16,
                    transition: 'opacity 260ms ease',
                  }}
                >
                  <path
                    id={`edge-path-${idx}`}
                    d={pathD}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={edge.kind === 'conflict' ? 2.4 : 1.5}
                    strokeOpacity={edge.kind === 'conflict' ? 0.92 : 0.45}
                    strokeDasharray={
                      edge.kind === 'conflict'
                        ? '6 5'
                        : edge.kind === 'supersedes'
                          ? '3 3'
                          : undefined
                    }
                  >
                    {edge.kind === 'conflict' && (
                      <animate
                        attributeName="stroke-dashoffset"
                        from="22"
                        to="0"
                        dur="1.1s"
                        repeatCount="indefinite"
                      />
                    )}
                  </path>

                  {/* Continuous Animated Signal Packet Traveling Along Edge */}
                  <circle
                    r={edge.kind === 'conflict' ? 4.2 : 3}
                    fill={edge.kind === 'conflict' ? '#FF9494' : '#F2ECDD'}
                    filter="url(#glowNode)"
                  >
                    <animateMotion
                      dur={edge.kind === 'conflict' ? '1.8s' : `${2.6 + (idx % 3) * 0.6}s`}
                      repeatCount="indefinite"
                      path={pathD}
                    />
                  </circle>
                </g>
              );
            })}

            {/* Interactive Nodes */}
            {nodes.map((node) => {
              const isSelected = node.id === activeNode?.id;
              const isDimmed =
                hoveredId !== null &&
                hoveredId !== node.id &&
                !edges.some(
                  (e) =>
                    (e.from.id === hoveredId && e.to.id === node.id) ||
                    (e.to.id === hoveredId && e.from.id === node.id)
                );

              const fill = node.hasConflict
                ? '#B62020'
                : node.isSuperseded
                  ? '#92400E'
                  : node.kind === 'decision'
                    ? '#1B354F'
                    : '#214566';

              const stroke = node.hasConflict
                ? '#FF9494'
                : node.isSuperseded
                  ? '#E8B86D'
                  : '#7EB2D8';

              return (
                <g
                  key={node.id}
                  data-graph-node={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => {
                    if (node.kind === 'issue') {
                      onInspectIssue(node.id);
                    } else {
                      onOpenLedger();
                    }
                  }}
                  style={{
                    cursor: 'pointer',
                    opacity: isDimmed ? 0.28 : 1,
                    transition: 'opacity 260ms ease',
                  }}
                >
                  {/* Expanding Shockwave Halo for Active Conflict Nodes */}
                  {node.hasConflict && (
                    <circle
                      r="18"
                      fill="none"
                      stroke="#FF9494"
                      strokeWidth="1.5"
                    >
                      <animate
                        attributeName="r"
                        from="16"
                        to="36"
                        dur="1.8s"
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="stroke-opacity"
                        from="0.85"
                        to="0"
                        dur="1.8s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  )}

                  {/* Active Selection Ring */}
                  {isSelected && (
                    <circle
                      r="25"
                      fill="none"
                      stroke="#F2ECDD"
                      strokeOpacity="0.65"
                      strokeWidth="1.25"
                      strokeDasharray="3 4"
                    />
                  )}

                  {/* Node Core */}
                  <circle
                    r="18"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isSelected ? 2.5 : 1.75}
                    filter={node.hasConflict ? 'url(#glowNode)' : undefined}
                  />

                  <text
                    y="4"
                    textAnchor="middle"
                    fill="#F2ECDD"
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight="600"
                  >
                    {node.label}
                  </text>

                  {/* Compact Node Caption */}
                  <text
                    y="33"
                    textAnchor="middle"
                    fill="#F2ECDD"
                    fillOpacity="0.78"
                    fontSize="9.5"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                    fontWeight="600"
                  >
                    {node.subtitle.length > 26
                      ? `${node.subtitle.slice(0, 26)}…`
                      : node.subtitle}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right Column: Live Node Inspection HUD */}
        <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#F2ECDD]/12 p-6 flex flex-col justify-between gap-6 bg-[#0B1C2C]/55">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[#7EB2D8] font-semibold uppercase">
                {activeNode?.kind === 'decision'
                  ? 'Ledger Decision Node'
                  : 'Jira Ticket Node'}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  activeNode?.hasConflict
                    ? 'text-[#FF9494]'
                    : activeNode?.isSuperseded
                      ? 'text-[#E8B86D]'
                      : 'text-[#7EB2D8]'
                }`}
              >
                {activeNode?.hasConflict ? (
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                ) : activeNode?.isSuperseded ? (
                  <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {activeNode?.status}
              </span>
            </div>

            {activeNode && (
              <div className="space-y-2.5">
                <div className="font-mono text-xl font-bold text-[#F2ECDD]">
                  <ScrambleText
                    text={activeNode.label}
                    triggerKey={activeNode.id}
                  />
                </div>
                <p className="font-display text-base font-bold text-[#F2ECDD] leading-snug">
                  {activeNode.subtitle}
                </p>
                <p className="text-xs text-[#F2ECDD]/70">
                  Owner / Reporter:{' '}
                  <span className="text-[#F2ECDD] font-semibold">
                    {activeNode.owner}
                  </span>
                </p>
              </div>
            )}

            <div className="pt-4 border-t border-[#F2ECDD]/12 grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#0F2438] border border-[#F2ECDD]/10 rounded-md p-3">
                <div className="text-[#F2ECDD]/60">Mapped Edges</div>
                <div className="font-display text-xl font-bold text-[#7EB2D8] tabular-nums mt-0.5">
                  {edges.length}
                </div>
              </div>
              <div className="bg-[#0F2438] border border-[#F2ECDD]/10 rounded-md p-3">
                <div className="text-[#F2ECDD]/60">Active Conflicts</div>
                <div
                  className={`font-display text-xl font-bold tabular-nums mt-0.5 ${
                    openFlagCount > 0 ? 'text-[#FF9494]' : 'text-[#7EB2D8]'
                  }`}
                >
                  {openFlagCount}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-[11px] font-mono text-[#F2ECDD]/60 leading-relaxed">
              Hover any node to isolate its lineage edges. Click a ticket node
              to jump straight into its Forge Issue Panel, or click a decision
              node to open the ledger.
            </p>
            {activeNode && (
              <MagneticButton
                type="button"
                rollLabel="Inspect Node"
                data-cursor-label="OPEN"
                onClick={() => {
                  if (activeNode.kind === 'issue') {
                    onInspectIssue(activeNode.id);
                  } else {
                    onOpenLedger();
                  }
                }}
                className="kinetic-link w-full flex items-center justify-between gap-2 px-4 py-2.5 rounded-md bg-[#7EB2D8] hover:bg-[#95C5E6] text-[#0F2438] text-xs font-bold transition-colors cursor-pointer min-h-[42px]"
              >
                <span>
                  {activeNode.kind === 'issue'
                    ? `Inspect ${activeNode.label} in Panel`
                    : `Inspect ${activeNode.label} in Ledger`}
                </span>
                <ArrowUpRight
                  className="kinetic-arrow w-4 h-4 shrink-0"
                  aria-hidden="true"
                />
              </MagneticButton>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
