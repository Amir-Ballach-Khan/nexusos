
"use client";

import { CalendarDays, ChevronDown, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { useDashboardAnalyticsContext } from "./dashboard-analytics-provider";

export function DashboardHeader() {
  const { analytics, loading, error } = useDashboardAnalyticsContext();

  const currentDate = new Date();

  const monthLabel = currentDate.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });

  const metrics = [
    {
      label: "ACTIVE PROJECTS",
      value: analytics?.projects.active,
      detail: "Currently active",
    },
    {
      label: "TASKS COMPLETED",
      value: analytics?.tasks.completed,
      detail: "Completed tasks",
    },
    {
      label: "OVERDUE TASKS",
      value: analytics?.tasks.overdue,
      detail: "Require attention",
    },
    {
      label: "DECISIONS WAITING",
      value: analytics?.approvals.pending_reviews,
      detail: "Awaiting review",
    },
  ];

  const statusLabel = error
    ? "ANALYTICS UNAVAILABLE"
    : loading && !analytics
      ? "LOADING ANALYTICS"
      : "LIVE ANALYTICS";

  return (
    <section className="relative mb-7 overflow-hidden rounded-[24px] bg-[#101827] px-6 py-7 text-white shadow-[0_24px_70px_rgba(16,24,39,.18)] sm:px-8 sm:py-8">
      <div className="orb orb-a -right-10 -top-28" />
      <div className="orb orb-b right-[28%] top-20" />

      <div className="relative z-10 flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-lg bg-white/10 text-[#9eafff]">
              <Sparkles size={13} />
            </span>

            <span className="eyebrow !text-[#91a2c2]">
              ORGANIZATIONAL PULSE ·{" "}
              {currentDate.toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "2-digit",
              }).toUpperCase()}
            </span>

            <span className="ml-1 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2 py-0.5 text-[9px] font-semibold text-emerald-300">
              {statusLabel}
            </span>
          </div>

          <h1 className="text-[clamp(28px,4vw,42px)] font-semibold leading-[1.08] tracking-[-.055em]">
            Clarity across
            <br className="hidden sm:block" />{" "}
            <span className="gradient-text">
              every moving part.
            </span>
          </h1>

          <p className="mt-4 max-w-lg text-[12px] leading-6 text-slate-400">
            Your organization at a glance. Monitor delivery,
            identify overdue work and turn operational signals
            into meaningful decisions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() =>
              toast("Current reporting period", {
                description: `Showing available analytics for ${monthLabel}.`,
              })
            }
            className="flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[.06] px-3 text-[11px] text-slate-300 transition hover:bg-white/10"
          >
            <CalendarDays size={14} />
            {monthLabel}
            <ChevronDown size={13} />
          </button>

          <button
            onClick={() =>
              toast("Create project", {
                description:
                  "Project creation will connect to your workspace API.",
              })
            }
            className="flex h-10 items-center gap-2 rounded-xl bg-[#657cff] px-4 text-[11px] font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:-translate-y-0.5 hover:bg-[#7890ff]"
          >
            <Plus size={14} />
            New project
          </button>
        </div>
      </div>

      <div className="relative z-10 mt-8 grid grid-cols-2 gap-4 border-t border-white/10 pt-5 sm:grid-cols-4">
        {metrics.map((metric, index) => (
          <div
            key={metric.label}
            className="border-l border-white/10 pl-4 first:border-0 first:pl-0"
          >
            <p className="eyebrow !text-slate-500">
              {metric.label}
            </p>

            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <span className="number text-xl font-semibold text-white sm:text-2xl">
                {loading && !analytics
                  ? "—"
                  : (metric.value ?? 0).toLocaleString()}
              </span>

              <span
                className={`text-[9px] font-semibold ${
                  index === 2
                    ? "text-amber-300"
                    : "text-emerald-300"
                }`}
              >
                {metric.detail}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
