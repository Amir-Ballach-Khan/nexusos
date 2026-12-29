
"use client";

import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  BrainCircuit,
  FolderKanban,
  ListChecks,
  Users,
} from "lucide-react";

import { LiveKpiCards } from "./live-kpi-cards";

const workspaceLinks = [
  {
    title: "Project portfolio",
    description: "Review projects, ownership and delivery progress.",
    href: "/projects",
    icon: FolderKanban,
    iconStyle: "bg-blue-50 text-blue-600",
  },
  {
    title: "Task management",
    description: "Manage assignments, deadlines and overdue work.",
    href: "/tasks",
    icon: ListChecks,
    iconStyle: "bg-violet-50 text-violet-600",
  },
  {
    title: "Organization",
    description: "Explore people, departments and team structure.",
    href: "/organization",
    icon: Users,
    iconStyle: "bg-emerald-50 text-emerald-600",
  },
  {
    title: "Organizational intelligence",
    description: "Explore operational insights and performance analysis.",
    href: "/intelligence",
    icon: BrainCircuit,
    iconStyle: "bg-amber-50 text-amber-600",
  },
];

export function CommandCenter() {
  return (
    <div className="space-y-6">
      {/* Live KPI metrics */}
      <LiveKpiCards />

      {/* Executive overview */}
      <section className="panel overflow-hidden p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">EXECUTIVE OVERVIEW</p>
            <h2 className="mt-1 text-[17px] font-semibold tracking-tight">
              Organizational command center
            </h2>
            <p className="mt-1 text-[11px] text-slate-400">
              Live operational metrics from your NexusOS workspace.
            </p>
          </div>

          <span className="flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[10px] font-semibold text-emerald-700">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Analytics connected
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-[#526dff]" />
              <span className="text-[11px] font-semibold text-slate-700">
                Operational performance
              </span>
            </div>
            <p className="mt-3 text-[11px] leading-6 text-slate-500">
              Your dashboard is connected to the analytics API. Performance
              trends will be displayed when historical reporting data becomes
              available.
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2">
              <BrainCircuit size={16} className="text-violet-600" />
              <span className="text-[11px] font-semibold text-slate-700">
                Organizational intelligence
              </span>
            </div>
            <p className="mt-3 text-[11px] leading-6 text-slate-500">
              Evidence-based recommendations will be introduced using actual
              project, task, deadline and workforce information.
            </p>
          </div>
        </div>
      </section>

      {/* Workspace navigation */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="eyebrow">WORKSPACE</p>
            <h2 className="mt-1 text-[16px] font-semibold">
              Navigate your organization
            </h2>
          </div>

          <span className="text-[10px] text-slate-400">
            NexusOS modules
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {workspaceLinks.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.title}
                href={item.href}
                className="panel panel-hover group p-5 transition-all duration-200"
              >
                <div className="flex items-start justify-between">
                  <span
                    className={`flex size-10 items-center justify-center rounded-xl ${item.iconStyle}`}
                  >
                    <Icon size={18} />
                  </span>

                  <ArrowUpRight
                    size={16}
                    className="text-slate-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#526dff]"
                  />
                </div>

                <h3 className="mt-5 text-[12px] font-semibold text-slate-800">
                  {item.title}
                </h3>

                <p className="mt-2 text-[10px] leading-5 text-slate-500">
                  {item.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Activity module */}
      <section className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Activity size={18} />
          </span>

          <div>
            <h3 className="text-[12px] font-semibold text-slate-800">
              Organizational activity
            </h3>
            <p className="mt-1 text-[10px] text-slate-400">
              Review recorded workspace activity and changes.
            </p>
          </div>
        </div>

        <Link
          href="/activity"
          className="inline-flex items-center gap-2 text-[10px] font-semibold text-[#526dff] transition hover:gap-3"
        >
          View activity log
          <ArrowUpRight size={14} />
        </Link>
      </section>
    </div>
  );
}
