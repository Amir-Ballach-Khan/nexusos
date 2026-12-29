
"use client";

import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  CircleDot,
  Clock3,
  Network,
  Radar,
  ShieldCheck,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { OrganizationalGraph } from "./organizational-graph";
import { IntelligenceEvidencePanel } from "./intelligence-evidence-panel";
import { AIAnalystPanel } from "./ai-analyst-panel";
import { useDashboardAnalyticsContext } from "@/features/dashboard/components/dashboard-analytics-provider";

const navigation = [
  { id: "overview", label: "Overview", icon: Activity },
  { id: "signals", label: "Risk intelligence", icon: Radar },
  { id: "network", label: "Neural network", icon: Network },
  { id: "analyst", label: "AI analyst", icon: BrainCircuit },
];

const orbitNodes = [
  { x: 50, y: 5 },
  { x: 88, y: 27 },
  { x: 88, y: 73 },
  { x: 50, y: 95 },
  { x: 12, y: 73 },
  { x: 12, y: 27 },
];

export function IntelligenceCommandCenter() {
  const { analytics, loading, error, refresh } =
    useDashboardAnalyticsContext();

  const [activeView, setActiveView] = useState("overview");
  const [expandedSignal, setExpandedSignal] = useState<number | null>(0);

  const reduceMotion = useReducedMotion();

  const overdue = analytics?.tasks.overdue ?? 0;
  const pending = analytics?.approvals.pending_reviews ?? 0;
  const completion = analytics?.tasks.completion_rate ?? 0;

  const signals = [
    ...(overdue > 0
      ? [
          {
            title: "Deadline exposure detected",
            description: `${overdue} overdue tasks require operational attention.`,
            severity: "HIGH",
            color: "rose",
            icon: AlertTriangle,
            action: "/tasks",
            evidence: `The analytics service currently reports ${overdue} overdue tasks within your authorized visibility scope.`,
          },
        ]
      : []),
    ...(pending > 0
      ? [
          {
            title: "Review queue requires attention",
            description: `${pending} submissions are awaiting review.`,
            severity: "MEDIUM",
            color: "amber",
            icon: Clock3,
            action: "/approvals",
            evidence: `The analytics service currently reports ${pending} pending task reviews.`,
          },
        ]
      : []),
    ...(analytics && analytics.tasks.total > 0 && completion < 50
      ? [
          {
            title: "Completion rate needs attention",
            description: `Task completion currently stands at ${completion}%.`,
            severity: "MEDIUM",
            color: "amber",
            icon: Target,
            action: "/tasks",
            evidence: `${analytics.tasks.completed} of ${analytics.tasks.total} tasks are completed, using the backend completion-rate definition.`,
          },
        ]
      : []),
  ];

  const metrics = [
    {
      label: "ACTIVE PROJECTS",
      value: analytics?.projects.active,
      icon: Target,
      color: "text-cyan-300",
    },
    {
      label: "OVERDUE TASKS",
      value: analytics?.tasks.overdue,
      icon: AlertTriangle,
      color: "text-rose-300",
    },
    {
      label: "COMPLETION RATE",
      value: analytics?.tasks.completion_rate,
      suffix: "%",
      icon: Activity,
      color: "text-emerald-300",
    },
    {
      label: "PENDING REVIEWS",
      value: analytics?.approvals.pending_reviews,
      icon: Clock3,
      color: "text-amber-300",
    },
  ];

  return (
    <main className="relative min-h-[calc(100vh-100px)] overflow-hidden rounded-[26px] bg-[#080e1b] text-white shadow-[0_25px_90px_rgba(8,14,27,.2)]">
      {/* Ambient environment */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(100,170,255,.15)_1px,transparent_1px),linear-gradient(90deg,rgba(100,170,255,.15)_1px,transparent_1px)] [background-size:44px_44px]" />

        <div className="absolute -left-40 -top-40 size-[500px] rounded-full bg-blue-600/[0.12] blur-[120px]" />

        <div className="absolute -bottom-48 right-0 size-[500px] rounded-full bg-cyan-500/[0.10] blur-[120px]" />

        <div className="absolute left-1/2 top-[30%] size-[300px] -translate-x-1/2 rounded-full bg-violet-600/[0.08] blur-[110px]" />
      </div>

      <div className="relative z-10 p-5 sm:p-7 lg:p-9">
        {/* Top command bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.08] text-cyan-300 shadow-[0_0_30px_rgba(34,211,238,.10)]">
              <BrainCircuit size={23} />
            </div>

            <div>
              <p className="text-[9px] font-bold tracking-[.24em] text-cyan-300">
                NEXUSOS / INTELLIGENCE 2.0
              </p>
              <h1 className="mt-1 text-lg font-semibold tracking-tight">
                Neural Command Center
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-2">
              <span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
              <span className="text-[9px] font-bold tracking-wider text-emerald-300">
                {error ? "CONNECTION ISSUE" : loading && !analytics ? "CONNECTING" : "ANALYTICS ONLINE"}
              </span>
            </div>

            <button
              onClick={refresh}
              disabled={loading}
              className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-[10px] font-semibold text-slate-300 transition hover:border-cyan-300/30 hover:text-cyan-200 disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh data"}
            </button>
          </div>
        </header>

        {/* Navigation */}
        <nav
          aria-label="Intelligence sections"
          className="mt-6 flex flex-wrap gap-2"
        >
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;

            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                aria-pressed={active}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-[10px] font-semibold transition ${
                  active
                    ? "border-cyan-300/30 bg-cyan-300/[0.10] text-cyan-200"
                    : "border-white/[0.07] bg-white/[0.025] text-slate-400 hover:border-white/20 hover:text-white"
                }`}
              >
                <Icon size={14} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Main neural visualization */}
        <AnimatePresence mode="wait">
          <motion.section
            key={activeView}
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="mt-7"
          >
            {activeView === "overview" && (
              <>
                <div className="grid gap-6 xl:grid-cols-[1.15fr_.85fr]">
                  {/* Neural core */}
                  <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0c1627]/80 p-5 sm:p-7">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[9px] font-bold tracking-[.22em] text-cyan-300">
                          CENTRAL INTELLIGENCE ENGINE
                        </p>
                        <h2 className="mt-2 text-lg font-semibold">
                          Organizational neural core
                        </h2>
                      </div>

                      <span className="rounded-full border border-cyan-300/20 px-2.5 py-1 text-[8px] font-bold tracking-wider text-cyan-200">
                        LIVE DATA
                      </span>
                    </div>

                    <div className="relative mx-auto mt-5 flex aspect-square max-h-[390px] items-center justify-center">
                      {/* Orbital rings */}
                      <motion.div
                        animate={reduceMotion ? undefined : { rotate: 360 }}
                        transition={{
                          duration: 48,
                          repeat: Infinity,
                          ease: "linear",
                        }}
                        className="absolute size-[78%] rounded-full border border-cyan-300/[0.13]"
                      >
                        <div className="absolute left-1/2 top-0 size-2 -translate-x-1/2 rounded-full bg-cyan-300 shadow-[0_0_14px_#22d3ee]" />
                      </motion.div>

                      <motion.div
                        animate={reduceMotion ? undefined : { rotate: -360 }}
                        transition={{
                          duration: 35,
                          repeat: Infinity,
                          ease: "linear",
                        }}
                        className="absolute size-[60%] rounded-full border border-dashed border-violet-300/20"
                      >
                        <div className="absolute bottom-[8%] right-[8%] size-2 rounded-full bg-violet-300 shadow-[0_0_14px_#a78bfa]" />
                      </motion.div>

                      <div className="absolute size-[43%] rounded-full border border-blue-300/20 bg-blue-500/[0.05] shadow-[0_0_60px_rgba(59,130,246,.12)]" />

                      {/* Connections */}
                      <svg
                        viewBox="0 0 100 100"
                        className="absolute size-[88%] overflow-visible"
                        aria-hidden="true"
                      >
                        {orbitNodes.map((node, index) => (
                          <line
                            key={index}
                            x1="50"
                            y1="50"
                            x2={node.x}
                            y2={node.y}
                            stroke="rgba(103,232,249,.25)"
                            strokeWidth=".35"
                            strokeDasharray="1.5 2"
                          />
                        ))}
                      </svg>

                      {/* Animated core */}
                      <motion.div
                        animate={
                          reduceMotion
                            ? undefined
                            : {
                                scale: [1, 1.055, 1],
                                boxShadow: [
                                  "0 0 35px rgba(34,211,238,.18)",
                                  "0 0 75px rgba(34,211,238,.32)",
                                  "0 0 35px rgba(34,211,238,.18)",
                                ],
                              }
                        }
                        transition={{
                          duration: 4,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }}
                        className="relative z-10 flex size-[112px] flex-col items-center justify-center rounded-full border border-cyan-200/30 bg-[radial-gradient(circle_at_35%_25%,#245477,#10253c_60%,#0b1729)] sm:size-[135px]"
                      >
                        <BrainCircuit size={32} className="text-cyan-200" />
                        <span className="mt-2 text-[8px] font-bold tracking-[.2em] text-cyan-100">
                          NEXUS CORE
                        </span>
                        <span className="mt-1 text-[7px] text-cyan-300/60">
                          ANALYTICS ENGINE
                        </span>
                      </motion.div>

                      {/* Orbit nodes */}
                      {orbitNodes.map((node, index) => (
                        <motion.div
                          key={index}
                          animate={
                            reduceMotion
                              ? undefined
                              : {
                                  scale: [1, 1.35, 1],
                                  opacity: [0.65, 1, 0.65],
                                }
                          }
                          transition={{
                            duration: 2.5 + index * 0.35,
                            repeat: Infinity,
                            ease: "easeInOut",
                            delay: index * 0.2,
                          }}
                          className="absolute size-3 rounded-full border border-cyan-200/50 bg-cyan-300 shadow-[0_0_16px_rgba(34,211,238,.7)]"
                          style={{
                            left: `${node.x}%`,
                            top: `${node.y}%`,
                            transform: "translate(-50%,-50%)",
                          }}
                        />
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-5 border-t border-white/[0.07] pt-4">
                      <span className="flex items-center gap-2 text-[9px] text-slate-400">
                        <span className="size-1.5 rounded-full bg-cyan-300" />
                        Analytics node
                      </span>
                      <span className="flex items-center gap-2 text-[9px] text-slate-400">
                        <span className="size-1.5 rounded-full bg-violet-300" />
                        Intelligence layer
                      </span>
                      <span className="flex items-center gap-2 text-[9px] text-slate-400">
                        <span className="size-1.5 rounded-full bg-emerald-300" />
                        Verified data
                      </span>
                    </div>
                  </section>

                  {/* System intelligence */}
                  <section className="space-y-4">
                    <div className="rounded-2xl border border-white/[0.08] bg-[#0c1627]/80 p-5">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[9px] font-bold tracking-[.2em] text-slate-500">
                            SYSTEM INTELLIGENCE
                          </p>
                          <h2 className="mt-2 text-sm font-semibold">
                            Operational snapshot
                          </h2>
                        </div>
                        <Zap size={19} className="text-cyan-300" />
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-3">
                        {metrics.map((metric, index) => {
                          const Icon = metric.icon;

                          return (
                            <motion.div
                              key={metric.label}
                              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.08 }}
                              className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3"
                            >
                              <Icon size={15} className={metric.color} />
                              <p className="mt-3 text-xl font-semibold tabular-nums">
                                {loading && !analytics
                                  ? "—"
                                  : `${metric.value ?? 0}${metric.suffix ?? ""}`}
                              </p>
                              <p className="mt-1 text-[8px] font-bold tracking-wider text-slate-500">
                                {metric.label}
                              </p>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-white/[0.08] bg-[#0c1627]/80 p-5">
                      <div className="flex items-center gap-2">
                        <ShieldCheck size={17} className="text-emerald-300" />
                        <p className="text-[9px] font-bold tracking-[.18em] text-slate-400">
                          DATA INTEGRITY
                        </p>
                      </div>

                      <h3 className="mt-3 text-sm font-semibold">
                        {error
                          ? "Analytics connection requires attention"
                          : analytics
                            ? "Operational data connected"
                            : "Establishing analytics connection"}
                      </h3>

                      <p className="mt-2 text-[10px] leading-5 text-slate-400">
                        {error
                          ? error
                          : "Signals are derived from authorized NexusOS analytics. This visualization does not represent an independent AI prediction."}
                      </p>
                    </div>
                  </section>
                </div>

                {/* Risk signal stream */}
                <section className="mt-6 rounded-2xl border border-white/[0.08] bg-[#0c1627]/80 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[9px] font-bold tracking-[.2em] text-cyan-300">
                        INTELLIGENCE SIGNAL STREAM
                      </p>
                      <h2 className="mt-2 text-base font-semibold">
                        Operational signals
                      </h2>
                    </div>

                    <button
                      onClick={() => setActiveView("signals")}
                      className="flex items-center gap-2 text-[10px] font-semibold text-cyan-300 hover:text-white"
                    >
                      Explore signals <ArrowRight size={13} />
                    </button>
                  </div>

                  {loading && !analytics ? (
                    <p className="mt-5 text-xs text-slate-400">
                      Scanning authorized operational data...
                    </p>
                  ) : signals.length === 0 ? (
                    <div className="mt-5 flex items-center gap-3 rounded-xl border border-emerald-300/10 bg-emerald-300/[0.04] p-4">
                      <CheckCircle2 size={19} className="text-emerald-300" />
                      <p className="text-[10px] text-slate-300">
                        No immediate risks detected by the currently configured rules.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                      {signals.map((signal, index) => {
                        const Icon = signal.icon;

                        return (
                          <motion.button
                            key={signal.title}
                            whileHover={reduceMotion ? undefined : { y: -3 }}
                            onClick={() => setExpandedSignal(index)}
                            className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4 text-left transition hover:border-cyan-300/25"
                          >
                            <div className="flex items-center justify-between">
                              <Icon
                                size={18}
                                className={
                                  signal.color === "rose"
                                    ? "text-rose-300"
                                    : "text-amber-300"
                                }
                              />
                              <span className="text-[8px] font-bold tracking-wider text-slate-500">
                                {signal.severity}
                              </span>
                            </div>

                            <h3 className="mt-4 text-xs font-semibold">
                              {signal.title}
                            </h3>

                            <p className="mt-2 text-[10px] leading-5 text-slate-400">
                              {signal.description}
                            </p>

                            <span className="mt-4 inline-flex items-center gap-1 text-[9px] font-semibold text-cyan-300">
                              Inspect signal <ArrowRight size={11} />
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  )}
                </section>
              </>
            )}

            {activeView === "signals" && (
              <section className="rounded-2xl border border-white/[0.08] bg-[#0c1627]/80 p-6">
                <div className="flex items-center gap-3">
                  <Radar size={22} className="text-cyan-300" />
                  <div>
                    <p className="text-[9px] font-bold tracking-[.2em] text-cyan-300">
                      RISK INTELLIGENCE
                    </p>
                    <h2 className="mt-1 text-lg font-semibold">
                      Operational signal investigation
                    </h2>
                  </div>
                </div>

                {signals.length === 0 ? (
                  <p className="mt-8 text-sm text-slate-400">
                    No operational risks currently match the configured detection rules.
                  </p>
                ) : (
                  <div className="mt-7 space-y-3">
                    {signals.map((signal, index) => (
                      <div
                        key={signal.title}
                        className="rounded-xl border border-white/[0.08] p-4"
                      >
                        <button
                          onClick={() =>
                            setExpandedSignal(
                              expandedSignal === index ? null : index
                            )
                          }
                          className="flex w-full items-center justify-between gap-4 text-left"
                        >
                          <span className="text-xs font-semibold">
                            {signal.title}
                          </span>
                          <span className="text-[9px] text-cyan-300">
                            {expandedSignal === index ? "CLOSE" : "INSPECT"}
                          </span>
                        </button>

                        <AnimatePresence>
                          {expandedSignal === index && (
                            <motion.div
                              initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden"
                            >
                              <p className="mt-4 text-[11px] leading-6 text-slate-400">
                                {signal.evidence}
                              </p>
                              <a
                                href={signal.action}
                                className="mt-4 inline-flex items-center gap-2 text-[10px] font-semibold text-cyan-300"
                              >
                                Open relevant workspace <ArrowRight size={12} />
                              </a>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ))}
                  </div>
                )}
                <IntelligenceEvidencePanel />
              </section>
            )}

            {activeView === "network" && (
  <section className="rounded-2xl border border-white/[0.08] bg-[#0c1627]/80 p-5 sm:p-7">
    <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Network size={22} className="text-cyan-300" />

        <div>
          <p className="text-[9px] font-bold tracking-[.2em] text-cyan-300">
            ORGANIZATIONAL NETWORK
          </p>

          <h2 className="mt-1 text-lg font-semibold">
            Neural relationship explorer
          </h2>
        </div>
      </div>

      <span className="rounded-full border border-emerald-300/20 bg-emerald-300/[0.05] px-3 py-1.5 text-[8px] font-bold tracking-wider text-emerald-300">
        LIVE GRAPH
      </span>
    </div>

    <OrganizationalGraph />
  </section>
)}

            {activeView === "analyst" && <AIAnalystPanel />}
          </motion.section>
        </AnimatePresence>

        {/* Footer */}
        <footer className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-5">
          <div className="flex items-center gap-2 text-[9px] text-slate-500">
            <CircleDot size={12} className="text-cyan-400" />
            NEXUSOS INTELLIGENCE SYSTEM
          </div>

          <p className="text-[9px] text-slate-500">
            Evidence-based analytics · Role-aware data access
          </p>
        </footer>
      </div>
    </main>
  );
}
