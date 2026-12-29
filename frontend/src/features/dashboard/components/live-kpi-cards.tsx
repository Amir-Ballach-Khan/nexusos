
"use client";

import {
  Target,
  Users,
  Check,
  Clock3,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import { useDashboardAnalyticsContext } from "./dashboard-analytics-provider";

export function LiveKpiCards() {
  const { analytics, loading, error, refresh } =
    useDashboardAnalyticsContext();

  const metrics = [
    {
      label: "Active projects",
      value: analytics?.projects.active,
      note: `${analytics?.projects.total ?? 0} total projects`,
      icon: Target,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "People connected",
      value: analytics?.workforce.active_people,
      note: "Active people in your visible workload",
      icon: Users,
      color: "bg-violet-50 text-violet-600",
    },
    {
      label: "Tasks completed",
      value: analytics?.tasks.completed,
      note: `${analytics?.tasks.completion_rate ?? 0}% completion rate`,
      icon: Check,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Pending decisions",
      value: analytics?.approvals.pending_reviews,
      note: "Awaiting task review",
      icon: Clock3,
      color: "bg-amber-50 text-amber-600",
    },
  ];

  if (error && !analytics) {
    return (
      <section className="panel flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-3">
          <AlertCircle className="text-rose-500" size={20} />
          <div>
            <p className="text-sm font-semibold text-slate-800">
              Dashboard metrics unavailable
            </p>
            <p className="mt-1 text-xs text-slate-500">{error}</p>
          </div>
        </div>

        <button
          onClick={refresh}
          className="rounded-lg bg-[#526dff] px-4 py-2 text-xs font-semibold text-white"
        >
          Retry
        </button>
      </section>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((metric, index) => {
        const Icon = metric.icon;

        return (
          <article
            key={metric.label}
            className="panel panel-hover relative overflow-hidden p-5 animate-rise"
            style={{ animationDelay: `${index * 70}ms` }}
          >
            <div className="flex items-start justify-between">
              <span className="eyebrow">{metric.label}</span>

              <span
                className={`flex size-9 items-center justify-center rounded-xl ${metric.color}`}
              >
                <Icon size={17} />
              </span>
            </div>

            <div className="mt-4">
              <p className="number text-[34px] font-semibold leading-none">
                {loading && !analytics ? (
                  <LoaderCircle
                    className="animate-spin text-slate-300"
                    size={26}
                  />
                ) : (
                  (metric.value ?? 0).toLocaleString()
                )}
              </p>

              <p className="mt-2 text-[10px] text-slate-400">
                {metric.note}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
