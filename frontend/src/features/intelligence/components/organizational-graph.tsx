
"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  Building2,
  CheckCircle2,
  CircleAlert,
  FolderKanban,
  Network,
  RefreshCw,
  UserRound,
  Workflow,
} from "lucide-react";
import { motion } from "motion/react";

import { useIntelligenceGraph } from "../hooks/use-intelligence-graph";
import type {
  IntelligenceGraphNode,
  IntelligenceNodeType,
} from "../types/intelligence-graph";

const NODE_COLORS: Record<IntelligenceNodeType, string> = {
  department: "#a78bfa",
  employee: "#22d3ee",
  project: "#34d399",
  task: "#fbbf24",
};

const NODE_ICONS: Record<IntelligenceNodeType, typeof Network> = {
  department: Building2,
  employee: UserRound,
  project: FolderKanban,
  task: Workflow,
};

const NODE_COLUMNS: IntelligenceNodeType[] = [
  "department",
  "employee",
  "project",
  "task",
];

const WIDTH = 1100;
const HEIGHT = 650;
const COLUMN_X: Record<IntelligenceNodeType, number> = {
  department: 125,
  employee: 410,
  project: 695,
  task: 975,
};

interface PositionedNode {
  node: IntelligenceGraphNode;
  x: number;
  y: number;
}

export function OrganizationalGraph() {
  const { graph, loading, error, refresh } = useIntelligenceGraph();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const positionedNodes = useMemo<PositionedNode[]>(() => {
    if (!graph) return [];

    const result: PositionedNode[] = [];

    for (const type of NODE_COLUMNS) {
      const group = graph.nodes.filter((node) => node.type === type);

      group.forEach((node, index) => {
        const spacing = Math.min(112, 540 / Math.max(group.length, 1));
        const totalHeight = spacing * (group.length - 1);

        result.push({
          node,
          x: COLUMN_X[type],
          y: HEIGHT / 2 - totalHeight / 2 + index * spacing,
        });
      });
    }

    return result;
  }, [graph]);

  const positionMap = useMemo(
    () =>
      new Map(
        positionedNodes.map((item) => [
          item.node.id,
          { x: item.x, y: item.y },
        ])
      ),
    [positionedNodes]
  );

  const selectedNode = graph?.nodes.find(
    (node) => node.id === selectedId
  );

  const connectedEdges =
    graph?.edges.filter(
      (edge) =>
        edge.source === selectedId || edge.target === selectedId
    ) ?? [];

  const connectedIds = new Set(
    connectedEdges.flatMap((edge) => [edge.source, edge.target])
  );

  const formatType = (type: string) =>
    type.replaceAll("_", " ").replace(/\b\w/g, (char) =>
      char.toUpperCase()
    );

  const getNodeDetails = (node: IntelligenceGraphNode) => {
    const details: [string, string][] = [];

    for (const [key, value] of Object.entries(node.data)) {
      if (value !== null && value !== undefined) {
        details.push([
          formatType(key),
          String(value),
        ]);
      }
    }

    return details;
  };

  if (loading && !graph) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#0c1627]/80">
        <RefreshCw
          size={28}
          className="animate-spin text-cyan-300"
        />
        <p className="mt-5 text-sm font-semibold">
          Synchronizing organizational graph
        </p>
        <p className="mt-2 text-[10px] text-slate-400">
          Loading authorized departments, people and relationships...
        </p>
      </div>
    );
  }

  if (error && !graph) {
    return (
      <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl border border-rose-300/10 bg-rose-300/[0.03] p-6 text-center">
        <CircleAlert size={30} className="text-rose-300" />
        <h3 className="mt-4 text-sm font-semibold">
          Organizational graph unavailable
        </h3>
        <p className="mt-2 max-w-md text-xs leading-6 text-slate-400">
          {error}
        </p>
        <button
          onClick={refresh}
          className="mt-5 flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-xs text-cyan-200 hover:bg-white/5"
        >
          <RefreshCw size={13} />
          Retry connection
        </button>
      </div>
    );
  }

  if (!graph || graph.nodes.length === 0) {
    return (
      <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 text-center">
        <Network size={34} className="text-cyan-300/60" />
        <h3 className="mt-4 text-sm font-semibold">
          No organizational relationships available
        </h3>
        <p className="mt-2 max-w-sm text-[10px] leading-5 text-slate-400">
          There are currently no graph records within your authorized
          visibility scope.
        </p>
        <button
          onClick={refresh}
          className="mt-5 text-xs text-cyan-300 hover:text-white"
        >
          Refresh graph
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[9px] font-bold tracking-[.2em] text-cyan-300">
            LIVE ORGANIZATIONAL TOPOLOGY
          </p>
          <h3 className="mt-1 text-sm font-semibold">
            Relationship intelligence map
          </h3>
          <p className="mt-1 text-[10px] text-slate-400">
            Select a node to inspect its authorized relationships.
          </p>
        </div>

        <button
          onClick={refresh}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[10px] text-slate-300 transition hover:border-cyan-300/30 hover:text-cyan-200 disabled:opacity-50"
        >
          <RefreshCw
            size={12}
            className={loading ? "animate-spin" : ""}
          />
          {loading ? "Refreshing" : "Refresh graph"}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {NODE_COLUMNS.map((type) => {
          const Icon = NODE_ICONS[type];
          const count = graph.nodes.filter(
            (node) => node.type === type
          ).length;

          return (
            <div
              key={type}
              className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"
            >
              <Icon
                size={15}
                style={{ color: NODE_COLORS[type] }}
              />
              <p className="mt-2 text-lg font-semibold tabular-nums">
                {count}
              </p>
              <p className="text-[8px] font-bold tracking-wider text-slate-500">
                {formatType(type)}
              </p>
            </div>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#080f1d]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
          <div className="flex items-center gap-2">
            <Activity size={14} className="text-cyan-300" />
            <span className="text-[9px] font-bold tracking-wider text-slate-400">
              GRAPH VISUALIZATION
            </span>
          </div>

          <span className="text-[9px] text-slate-500">
            {graph.metadata.node_count} nodes · {graph.metadata.edge_count} edges
          </span>
        </div>

        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            role="img"
            aria-label="Interactive organizational relationship graph"
            className="block min-w-[760px] w-full"
          >
            <defs>
              <pattern
                id="graph-grid"
                width="32"
                height="32"
                patternUnits="userSpaceOnUse"
              >
                <circle
                  cx="1"
                  cy="1"
                  r="1"
                  fill="#64748b"
                  opacity=".18"
                />
              </pattern>
            </defs>

            <rect
              width={WIDTH}
              height={HEIGHT}
              fill="url(#graph-grid)"
            />

            {NODE_COLUMNS.map((type) => (
              <text
                key={type}
                x={COLUMN_X[type]}
                y="35"
                textAnchor="middle"
                fill={NODE_COLORS[type]}
                fontSize="12"
                fontWeight="700"
                letterSpacing="2"
              >
                {type.toUpperCase()}
              </text>
            ))}

            {graph.edges.map((edge) => {
              const source = positionMap.get(edge.source);
              const target = positionMap.get(edge.target);

              if (!source || !target) return null;

              const highlighted =
                selectedId !== null &&
                (edge.source === selectedId ||
                  edge.target === selectedId);

              const dimmed =
                selectedId !== null && !highlighted;

              return (
                <motion.line
                  key={edge.id}
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  initial={{ opacity: 0 }}
                  animate={{
                    opacity: dimmed ? 0.06 : highlighted ? 0.95 : 0.32,
                    strokeWidth: highlighted ? 2 : 1,
                  }}
                  stroke={
                    highlighted ? "#67e8f9" : "#64748b"
                  }
                  strokeDasharray={
                    edge.type === "task_dependency" ? "5 5" : undefined
                  }
                />
              );
            })}

            {positionedNodes.map(({ node, x, y }) => {
              const active = selectedId === node.id;
              const connected = connectedIds.has(node.id);
              const dimmed =
                selectedId !== null && !active && !connected;

              const color = NODE_COLORS[node.type];
              const Icon = NODE_ICONS[node.type];

              return (
                <g
                  key={node.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${node.type}: ${node.label}`}
                  aria-pressed={active}
                  onClick={() =>
                    setSelectedId(active ? null : node.id)
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedId(active ? null : node.id);
                    }
                  }}
                  className="cursor-pointer outline-none"
                  opacity={dimmed ? 0.2 : 1}
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={active ? 28 : 23}
                    fill={color}
                    fillOpacity={active ? 0.2 : 0.08}
                    stroke={color}
                    strokeWidth={active ? 2 : 1}
                  />

                  <circle
                    cx={x}
                    cy={y}
                    r="16"
                    fill="#0c1929"
                    stroke={color}
                    strokeOpacity=".55"
                  />

                  <foreignObject
                    x={x - 9}
                    y={y - 9}
                    width="18"
                    height="18"
                  >
                    <div className="flex h-full w-full items-center justify-center">
                      <Icon size={16} color={color} />
                    </div>
                  </foreignObject>

                  <text
                    x={x}
                    y={y + 43}
                    textAnchor="middle"
                    fill={active ? "#ffffff" : "#cbd5e1"}
                    fontSize="11"
                    fontWeight={active ? "700" : "500"}
                  >
                    {node.label.length > 22
                      ? `${node.label.slice(0, 20)}…`
                      : node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="flex flex-wrap gap-4 border-t border-white/[0.07] px-4 py-3">
          {NODE_COLUMNS.map((type) => (
            <span
              key={type}
              className="flex items-center gap-2 text-[9px] text-slate-400"
            >
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: NODE_COLORS[type] }}
              />
              {formatType(type)}
            </span>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <section className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-4">
          <p className="text-[9px] font-bold tracking-wider text-slate-500">
            SELECTED ENTITY
          </p>

          {selectedNode ? (
            <>
              <h3 className="mt-3 break-words text-sm font-semibold">
                {selectedNode.label}
              </h3>

              <span
                className="mt-2 inline-block rounded-full border px-2 py-1 text-[8px] font-bold"
                style={{
                  color: NODE_COLORS[selectedNode.type],
                  borderColor: `${NODE_COLORS[selectedNode.type]}55`,
                }}
              >
                {formatType(selectedNode.type)}
              </span>

              <div className="mt-4 space-y-2">
                {getNodeDetails(selectedNode).map(([key, value]) => (
                  <div
                    key={key}
                    className="flex justify-between gap-4 border-b border-white/[0.05] pb-2 text-[10px]"
                  >
                    <span className="text-slate-500">{key}</span>
                    <span className="break-all text-right text-slate-300">
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="mt-4 text-[10px] leading-5 text-slate-400">
              Select any department, employee, project or task node
              to inspect its details.
            </p>
          )}
        </section>

        <section className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-4">
          <p className="text-[9px] font-bold tracking-wider text-slate-500">
            RELATIONSHIP INSPECTOR
          </p>

          {selectedNode ? (
            connectedEdges.length > 0 ? (
              <div className="mt-3 space-y-2">
                {connectedEdges.map((edge) => {
                  const otherId =
                    edge.source === selectedNode.id
                      ? edge.target
                      : edge.source;

                  const otherNode = graph.nodes.find(
                    (node) => node.id === otherId
                  );

                  if (!otherNode) return null;

                  return (
                    <button
                      key={edge.id}
                      onClick={() => setSelectedId(otherNode.id)}
                      className="flex w-full items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 text-left transition hover:border-cyan-300/20"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[10px] font-semibold">
                          {otherNode.label}
                        </p>
                        <p className="mt-1 text-[8px] text-slate-500">
                          {formatType(edge.type)}
                        </p>
                      </div>
                      <span className="shrink-0 text-cyan-300">
                        →
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 text-[10px] text-slate-400">
                No visible relationships for this entity.
              </p>
            )
          ) : (
            <p className="mt-4 text-[10px] leading-5 text-slate-400">
              Relationship details will appear here when you select
              a graph node.
            </p>
          )}
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
        <div className="flex items-center gap-2 text-[9px] text-emerald-300">
          <CheckCircle2 size={13} />
          Role-scoped backend graph
        </div>

        <p className="text-[9px] text-slate-500">
          Scope: {graph.scope.toUpperCase()} · Live database relationships
        </p>
      </div>
    </div>
  );
}
