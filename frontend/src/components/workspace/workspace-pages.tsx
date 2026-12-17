
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";

import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Clock3,
  Download,
  Filter,
  GitBranch,
  Layers3,
  Plus,
  Search,
  Sparkles,
  Target,
  Users,
  X,
} from "lucide-react";

// =====================================================
// Types
// =====================================================

type Item = {
  id: string;
  name: string;
  meta: string;
  status: string;
  progress?: number;
  owner?: string;
  due?: string;
  priority?: string;
};

// =====================================================
// Demo Data
// =====================================================

const projects: Item[] = [
  {
    id: "PRJ-001",
    name: "Enterprise Resource Planning",
    meta: "IT & Engineering · Platform modernization",
    status: "In progress",
    progress: 78,
    owner: "Ahmed Khan",
    due: "Dec 18, 2026",
    priority: "High",
  },
  {
    id: "PRJ-002",
    name: "Employee Management System",
    meta: "People & Culture · Workforce automation",
    status: "On track",
    progress: 92,
    owner: "Sara Ahmed",
    due: "Dec 12, 2026",
    priority: "Medium",
  },
  {
    id: "PRJ-003",
    name: "Financial Reporting Portal",
    meta: "Finance · Reporting & analytics",
    status: "In progress",
    progress: 45,
    owner: "Usman Ali",
    due: "Dec 22, 2026",
    priority: "Medium",
  },
  {
    id: "PRJ-004",
    name: "Digital Transformation",
    meta: "Operations · Cross-functional workflows",
    status: "At risk",
    progress: 28,
    owner: "Fatima Noor",
    due: "Dec 10, 2026",
    priority: "Critical",
  },
  {
    id: "PRJ-005",
    name: "Customer Experience Hub",
    meta: "Product · Service experience",
    status: "Planning",
    progress: 12,
    owner: "Mariam Shah",
    due: "Jan 16, 2027",
    priority: "Low",
  },
  {
    id: "PRJ-006",
    name: "Data Governance Initiative",
    meta: "IT & Engineering · Data foundations",
    status: "On track",
    progress: 64,
    owner: "Bilal Ahmed",
    due: "Jan 08, 2027",
    priority: "High",
  },
];

const tasks: Item[] = [
  {
    id: "TSK-084",
    name: "Finalize ERP database schema",
    meta: "Enterprise Resource Planning · Engineering",
    status: "In progress",
    owner: "Ahmed Khan",
    due: "Dec 08, 2026",
    priority: "Critical",
  },
  {
    id: "TSK-083",
    name: "Review onboarding workflow",
    meta: "Employee Management System · People & Culture",
    status: "Review",
    owner: "Sara Ahmed",
    due: "Dec 10, 2026",
    priority: "High",
  },
  {
    id: "TSK-082",
    name: "Approve support allocation",
    meta: "Digital Transformation · Operations",
    status: "Waiting",
    owner: "Fatima Noor",
    due: "Dec 11, 2026",
    priority: "High",
  },
  {
    id: "TSK-081",
    name: "Prototype finance dashboard",
    meta: "Financial Reporting Portal · Finance",
    status: "In progress",
    owner: "Usman Ali",
    due: "Dec 12, 2026",
    priority: "Medium",
  },
  {
    id: "TSK-080",
    name: "Document API standards",
    meta: "Data Governance Initiative · Engineering",
    status: "Completed",
    owner: "Bilal Ahmed",
    due: "Dec 04, 2026",
    priority: "Low",
  },
  {
    id: "TSK-079",
    name: "Map customer journey",
    meta: "Customer Experience Hub · Product",
    status: "Not started",
    owner: "Mariam Shah",
    due: "Dec 16, 2026",
    priority: "Medium",
  },
];

const requests: Item[] = [
  {
    id: "SUP-028",
    name: "Data engineering support",
    meta: "Finance → IT & Engineering · Financial Reporting Portal",
    status: "Awaiting response",
    owner: "Usman Ali",
    due: "Dec 06, 2026",
    priority: "High",
  },
  {
    id: "SUP-027",
    name: "Workflow automation review",
    meta: "People & Culture → Operations · Employee Management",
    status: "In progress",
    owner: "Sara Ahmed",
    due: "Dec 09, 2026",
    priority: "Medium",
  },
  {
    id: "SUP-026",
    name: "Infrastructure capacity request",
    meta: "Operations → IT & Engineering · Digital Transformation",
    status: "Needs clarification",
    owner: "Fatima Noor",
    due: "Dec 10, 2026",
    priority: "High",
  },
  {
    id: "SUP-025",
    name: "Data quality consultation",
    meta: "Product → Finance · Customer Experience Hub",
    status: "Resolved",
    owner: "Mariam Shah",
    due: "Dec 03, 2026",
    priority: "Low",
  },
];

const approvals: Item[] = [
  {
    id: "APR-041",
    name: "ERP architecture sign-off",
    meta: "Enterprise Resource Planning · Technical design",
    status: "Pending review",
    owner: "Ahmed Khan",
    due: "Today",
    priority: "Critical",
  },
  {
    id: "APR-040",
    name: "Q4 resource allocation",
    meta: "Digital Transformation · Budget & capacity",
    status: "Pending review",
    owner: "Fatima Noor",
    due: "Today",
    priority: "High",
  },
  {
    id: "APR-039",
    name: "Onboarding workflow release",
    meta: "Employee Management System · Process change",
    status: "In review",
    owner: "Sara Ahmed",
    due: "Dec 06",
    priority: "Medium",
  },
  {
    id: "APR-038",
    name: "Data access policy",
    meta: "Data Governance Initiative · Security",
    status: "Approved",
    owner: "Bilal Ahmed",
    due: "Dec 02",
    priority: "Low",
  },
];

// =====================================================
// Shared Header Component
// =====================================================

type HeaderProps = {
  eyebrow: string;
  title: string;
  description: string;
  action?: string;
  onAction?: () => void;
};

function Header({
  eyebrow,
  title,
  description,
  action = "Create new",
  onAction,
}: HeaderProps) {
  const handleAction = () => {
    if (onAction) {
      onAction();
      return;
    }

    toast(action, {
      description: "This action will be connected to your workspace API.",
    });
  };

  return (
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="eyebrow">{eyebrow}</p>

        <h1 className="mt-2 text-[32px] font-semibold tracking-[-.055em] text-[#101828] sm:text-[38px]">
          {title}
        </h1>

        <p className="mt-2 max-w-2xl text-[12px] leading-6 text-slate-500">
          {description}
        </p>
      </div>

      <button
        onClick={handleAction}
        className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#526dff] px-4 text-[11px] font-semibold text-white shadow-lg shadow-[#526dff]/20 transition hover:-translate-y-0.5 hover:bg-[#4059ec]"
      >
        <Plus size={14} />
        {action}
      </button>
    </div>
  );
}

// =====================================================
// Status Styling
// =====================================================

function statusClass(status: string) {
  if (/risk|critical|urgent|clarification/i.test(status)) {
    return "bg-rose-50 text-rose-700";
  }

  if (/track|approved|completed|resolved/i.test(status)) {
    return "bg-emerald-50 text-emerald-700";
  }

  if (/pending|waiting|review|response/i.test(status)) {
    return "bg-amber-50 text-amber-700";
  }

  return "bg-blue-50 text-blue-700";
}

// =====================================================
// Shared Table Workspace
// =====================================================

type TableWorkspaceProps = {
  kind: "projects" | "tasks" | "requests" | "approvals";
};

function TableWorkspace({ kind }: TableWorkspaceProps) {
  const config = {
    projects: {
      eyebrow: "DELIVERY PORTFOLIO",
      title: "Projects",
      desc: "A living view of the initiatives shaping your organization. Track ownership, momentum and delivery confidence.",
      data: projects,
      action: "New project",
      labels: ["Portfolio", "On track", "At risk"],
    },
    tasks: {
      eyebrow: "PERSONAL WORKSPACE",
      title: "My tasks",
      desc: "Prioritize the next meaningful action. See what is moving, what is waiting and where your attention has the greatest impact.",
      data: tasks,
      action: "Create task",
      labels: ["Assigned to me", "Due soon", "Completed"],
    },
    requests: {
      eyebrow: "CROSS-DEPARTMENT COLLABORATION",
      title: "Support requests",
      desc: "Coordinate expertise across teams with transparent ownership, clear expectations and a traceable resolution path.",
      data: requests,
      action: "Request support",
      labels: ["All requests", "Awaiting response", "Resolved"],
    },
    approvals: {
      eyebrow: "DECISION CENTER",
      title: "Approvals",
      desc: "Make timely, accountable decisions. Review context, understand downstream impact and keep work moving.",
      data: approvals,
      action: "Review queue",
      labels: ["All decisions", "Needs review", "Approved"],
    },
  }[kind];

  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      config.data.filter(
        (item) =>
          (
            item.name +
            " " +
            item.meta +
            " " +
            item.owner +
            " " +
            item.id
          )
            .toLowerCase()
            .includes(q.toLowerCase()) &&
          (filter === "All" ||
            item.status.toLowerCase().includes(filter.toLowerCase()) ||
            (filter === "Active" &&
              !/completed|resolved|approved/i.test(item.status)))
      ),
    [q, filter, config.data]
  );

  return (
    <>
      <Header
        eyebrow={config.eyebrow}
        title={config.title}
        description={config.desc}
        action={config.action}
      />

      {/* Workspace Metrics */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(
          kind === "projects"
            ? [
                ["TOTAL PROJECTS", "24"],
                ["ON TRACK", "18"],
                ["AT RISK", "3"],
                ["AVG. PROGRESS", "68%"],
              ]
            : kind === "tasks"
              ? [
                  ["OPEN TASKS", "42"],
                  ["DUE THIS WEEK", "8"],
                  ["IN REVIEW", "6"],
                  ["COMPLETED", "386"],
                ]
              : kind === "requests"
                ? [
                    ["OPEN REQUESTS", "14"],
                    ["AWAITING RESPONSE", "5"],
                    ["IN PROGRESS", "6"],
                    ["RESOLVED", "32"],
                  ]
                : [
                    ["PENDING DECISIONS", "12"],
                    ["URGENT", "3"],
                    ["IN REVIEW", "4"],
                    ["APPROVED THIS WEEK", "18"],
                  ]
        ).map(([label, value], index) => (
          <div key={label} className="panel p-4">
            <p className="eyebrow">{label}</p>

            <p className="number mt-2 text-2xl font-semibold">
              {value}
            </p>

            <p
              className={`mt-1 text-[9px] ${
                index === 1 && kind === "approvals"
                  ? "text-rose-600"
                  : "text-slate-400"
              }`}
            >
              {index === 0
                ? "Current workspace"
                : "Compared with current period"}
            </p>
          </div>
        ))}
      </div>

      {/* Data Table */}
      <section className="panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex flex-wrap gap-1.5">
            {["All", "Active", "In progress", "At risk"].map((value) => (
              <button
                key={value}
                onClick={() => setFilter(value)}
                className={`rounded-lg px-3 py-2 text-[10px] font-semibold transition ${
                  filter === value
                    ? "bg-[#eef1ff] text-[#526dff]"
                    : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                {value}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <div className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3 sm:w-56">
              <Search size={13} className="text-slate-400" />

              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={`Search ${kind}...`}
                className="w-full min-w-0 bg-transparent text-[10px] outline-none placeholder:text-slate-400"
              />
            </div>

            <button
              onClick={() =>
                toast("Filters", {
                  description: "Advanced filters are ready for API integration.",
                })
              }
              className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-[10px] text-slate-500 hover:bg-slate-50"
            >
              <Filter size={13} />
              Filter
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="bg-[#fafbfc] text-[9px] font-bold uppercase tracking-[.13em] text-slate-400">
                <th className="px-5 py-3">Name / context</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Owner</th>

                {kind === "projects" && (
                  <th className="px-4 py-3">Progress</th>
                )}

                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Due</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>

            <tbody>
              {filtered.map((item) => (
                <tr
                  key={item.id}
                  className="data-row border-t border-slate-50"
                >
                  <td className="px-5 py-4">
                    <button
                      onClick={() => setSelected(item.id)}
                      className="text-left"
                    >
                      <span className="block text-[11px] font-semibold text-slate-800 hover:text-[#526dff]">
                        {item.name}
                      </span>

                      <span className="mt-1 block max-w-[300px] truncate text-[9px] text-slate-400">
                        {item.meta}
                      </span>
                    </button>
                  </td>

                  <td className="px-4 py-4 font-mono text-[9px] text-slate-400">
                    {item.id}
                  </td>

                  <td className="px-4 py-4 text-[10px] text-slate-600">
                    {item.owner}
                  </td>

                  {kind === "projects" && (
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#526dff]"
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>

                        <span className="font-mono text-[9px] text-slate-500">
                          {item.progress}%
                        </span>
                      </div>
                    </td>
                  )}

                  <td className="px-4 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${statusClass(item.status)}`}
                    >
                      {item.status}
                    </span>
                  </td>

                  <td className="px-4 py-4 text-[10px] text-slate-500">
                    {item.due}
                  </td>

                  <td className="px-4 py-4">
                    <button
                      onClick={() => setSelected(item.id)}
                      aria-label={`Open ${item.name}`}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <ArrowUpRight size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="p-12 text-center text-xs text-slate-400">
              No matching records. Try a different search.
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-[9px] text-slate-400">
          <span>
            Showing {filtered.length} of {config.data.length} illustrative
            records
          </span>

          <span className="font-mono">DEMO DATA · NOT LIVE</span>
        </div>
      </section>

      {/* Record Inspector */}
      {selected && (
        <div
          className="fixed inset-0 z-[60] flex justify-end bg-slate-950/30 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setSelected(null);
            }
          }}
        >
          <aside className="h-full w-full max-w-[420px] animate-rise overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="eyebrow">RECORD INSPECTOR</span>

              <button
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X size={17} />
              </button>
            </div>

            {(() => {
              const item = config.data.find((i) => i.id === selected)!;

              return (
                <>
                  <p className="mt-8 font-mono text-[10px] text-[#526dff]">
                    {item.id}
                  </p>

                  <h2 className="mt-2 text-2xl font-semibold tracking-tight">
                    {item.name}
                  </h2>

                  <p className="mt-2 text-xs leading-6 text-slate-500">
                    {item.meta}
                  </p>

                  <div className="mt-8 space-y-4 border-y border-slate-100 py-5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Owner</span>
                      <b>{item.owner}</b>
                    </div>

                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Status</span>

                      <span
                        className={`rounded-full px-2 py-1 text-[9px] font-semibold ${statusClass(item.status)}`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Due date</span>
                      <b>{item.due}</b>
                    </div>

                    {item.progress !== undefined && (
                      <div>
                        <div className="mb-2 flex justify-between text-xs">
                          <span className="text-slate-400">Progress</span>
                          <b>{item.progress}%</b>
                        </div>

                        <div className="h-2 rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#526dff]"
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-6 rounded-xl bg-[#f5f7ff] p-4">
                    <p className="eyebrow !text-[#526dff]">
                      WORKSPACE NOTE
                    </p>

                    <p className="mt-2 text-[11px] leading-5 text-slate-600">
                      This record uses demonstration data. Connect the
                      corresponding NexusOS API to enable live updates and
                      actions.
                    </p>
                  </div>

                  <button
                    onClick={() =>
                      toast("Record action", {
                        description:
                          "This workflow is ready for API integration.",
                      })
                    }
                    className="mt-6 w-full rounded-xl bg-[#526dff] py-3 text-xs font-semibold text-white"
                  >
                    Open full record
                  </button>
                </>
              );
            })()}
          </aside>
        </div>
      )}
    </>
  );
}

// =====================================================
// Workspace Route Components
// =====================================================

export function ProjectsWorkspace() {
  return <TableWorkspace kind="projects" />;
}

export function TasksWorkspace() {
  return <TableWorkspace kind="tasks" />;
}

export function SupportWorkspace() {
  return <TableWorkspace kind="requests" />;
}

export function ApprovalsWorkspace() {
  return <TableWorkspace kind="approvals" />;
}

// =====================================================
// Organization Workspace
// =====================================================

const people = [
  ["AK", "Ahmed Khan", "Engineering", "Director of Engineering", "#6478dc"],
  ["SA", "Sara Ahmed", "People & Culture", "HR Lead", "#b184db"],
  ["UA", "Usman Ali", "Finance", "Finance Manager", "#56a8a4"],
  ["FN", "Fatima Noor", "Operations", "Operations Lead", "#d98f64"],
  ["BM", "Bilal Mahmood", "Engineering", "Platform Engineer", "#7897bf"],
  ["MS", "Mariam Shah", "Product", "Product Manager", "#c58e9c"],
];

export function OrganizationWorkspace() {
  return (
    <>
      <Header
        eyebrow="PEOPLE & STRUCTURE"
        title="The people behind the work"
        description="Explore teams, roles and the connections that turn individual expertise into organizational momentum."
        action="Invite member"
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="panel p-5">
          <Users className="text-[#526dff]" size={18} />

          <p className="number mt-4 text-3xl font-semibold">148</p>

          <p className="mt-1 text-[10px] text-slate-400">
            People in workspace
          </p>
        </div>

        <div className="panel p-5">
          <Layers3 className="text-violet-500" size={18} />

          <p className="number mt-4 text-3xl font-semibold">08</p>

          <p className="mt-1 text-[10px] text-slate-400">
            Departments
          </p>
        </div>

        <div className="panel p-5">
          <GitBranch className="text-emerald-600" size={18} />

          <p className="number mt-4 text-3xl font-semibold">32</p>

          <p className="mt-1 text-[10px] text-slate-400">
            Cross-team connections · demo
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        {/* Department Directory */}
        <section className="panel p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow">DEPARTMENT DIRECTORY</p>
              <h2 className="mt-1 text-base font-semibold">
                Teams and people
              </h2>
            </div>

            <button
              className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] text-slate-500"
              onClick={() =>
                toast("Directory export", {
                  description:
                    "The directory export will be available after data integration.",
                })
              }
            >
              <Download size={12} className="mr-1 inline" />
              Export
            </button>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {people.map(([initials, name, team, role, color]) => (
              <div
                key={name}
                className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-[#d9defa] hover:bg-[#fafbff]"
              >
                <span
                  className="flex size-10 items-center justify-center rounded-full text-[10px] font-bold text-white"
                  style={{ background: color }}
                >
                  {initials}
                </span>

                <span className="min-w-0 flex-1">
                  <b className="block text-[11px] text-slate-800">
                    {name}
                  </b>

                  <span className="mt-1 block text-[9px] text-slate-400">
                    {role}
                  </span>
                </span>

                <span className="rounded-lg bg-slate-50 px-2 py-1 text-[8px] text-slate-500">
                  {team}
                </span>
              </div>
            ))}
          </div>

          <p className="mt-5 text-[9px] text-slate-400">
            Representative directory preview · illustrative records
          </p>
        </section>

        {/* Department Overview */}
        <section className="panel p-5 sm:p-6">
          <p className="eyebrow">DEPARTMENT OVERVIEW</p>

          <h2 className="mt-1 text-base font-semibold">
            Where expertise lives
          </h2>

          <div className="mt-6 space-y-5">
            {[
              ["Engineering", 42, 148],
              ["Operations", 28, 148],
              ["People & Culture", 19, 148],
              ["Finance", 16, 148],
              ["Product", 14, 148],
            ].map(([name, value, total]) => (
              <div key={name}>
                <div className="mb-2 flex justify-between text-[10px]">
                  <b className="font-medium text-slate-700">{name}</b>

                  <span className="font-mono text-slate-400">
                    {value}
                  </span>
                </div>

                <div className="h-2 rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#526dff] to-[#35c9d5]"
                    style={{
                      width: `${(Number(value) / Number(total)) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <Link
            href="/organization/network"
            className="mt-7 flex items-center justify-between rounded-xl bg-[#f2f4ff] p-4 text-[10px] font-semibold text-[#526dff]"
          >
            Explore organizational network
            <ArrowRight size={14} />
          </Link>
        </section>
      </div>
    </>
  );
}

// =====================================================
// Organizational Network Workspace
// =====================================================

export function NetworkWorkspace() {
  return (
    <>
      <Header
        eyebrow="SPATIAL ORGANIZATION MODEL"
        title="See how work connects."
        description="Explore the relationships between teams, initiatives and decision paths. A spatial view of your organization, designed to make complexity legible."
        action="Recenter graph"
        onAction={() =>
          toast("Graph centered", {
            description: "The organizational map is in its default view.",
          })
        }
      />

      <div className="panel relative min-h-[540px] overflow-hidden bg-[#101827] p-5 text-white sm:p-7">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(rgba(133,157,207,.28) 1px,transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        <div className="orb orb-a left-[36%] top-[25%] opacity-60" />

        <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow !text-[#7d8eac]">
              NETWORK TOPOLOGY · DEMO
            </p>

            <h2 className="mt-1 text-lg font-semibold">
              Organizational connection map
            </h2>
          </div>

          <div className="flex gap-2">
            <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[9px] text-slate-300">
              148 people
            </span>

            <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[9px] text-slate-300">
              8 departments
            </span>
          </div>
        </div>

        <div className="relative mx-auto mt-8 h-[400px] max-w-[900px]">
          <svg
            viewBox="0 0 900 400"
            className="absolute inset-0 h-full w-full"
          >
            <g
              fill="none"
              stroke="#6d82bb"
              strokeOpacity=".42"
              strokeWidth="1.4"
            >
              <path d="M450 190 L180 75 M450 190 L720 75 M450 190 L170 300 M450 190 L730 300 M450 190 L450 48 M180 75 L90 190 M180 75 L290 190 M720 75 L610 190 M720 75 L810 190 M170 300 L310 300 M730 300 L590 300 M450 48 L450 110" />
            </g>

            <g fill="#35c9d5" fillOpacity=".6">
              <circle cx="180" cy="75" r="3" />
              <circle cx="720" cy="75" r="3" />
              <circle cx="170" cy="300" r="3" />
              <circle cx="730" cy="300" r="3" />
            </g>
          </svg>

          {[
            {
              x: 50,
              y: 40,
              n: "Engineering",
              s: "42 members",
              c: "#6478ff",
            },
            {
              x: 590,
              y: 40,
              n: "Operations",
              s: "28 members",
              c: "#35b9c5",
            },
            {
              x: 50,
              y: 265,
              n: "People & Culture",
              s: "19 members",
              c: "#a88be8",
            },
            {
              x: 600,
              y: 265,
              n: "Finance",
              s: "16 members",
              c: "#e3a363",
            },
            {
              x: 370,
              y: 0,
              n: "Product",
              s: "14 members",
              c: "#d987a6",
            },
          ].map((point) => (
            <div
              key={point.n}
              className="absolute z-10 w-[150px] rounded-xl border border-white/10 bg-[#1b2940]/95 p-3 shadow-xl transition duration-300 hover:-translate-y-1 hover:border-white/30"
              style={{
                left: `${point.x / 9}%`,
                top: `${point.y / 4}%`,
              }}
            >
              <span
                className="mb-2 block size-2 rounded-full"
                style={{
                  background: point.c,
                  boxShadow: `0 0 14px ${point.c}`,
                }}
              />

              <b className="block text-[10px]">{point.n}</b>

              <span className="mt-1 block text-[9px] text-slate-400">
                {point.s}
              </span>
            </div>
          ))}

          {/* Central Organization Node */}
          <div className="absolute left-1/2 top-[47%] z-20 flex size-28 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-[#8ba0ff]/50 bg-[#293d68]/90 text-center shadow-[0_0_70px_rgba(82,109,255,.3)] [transform-style:preserve-3d] transition hover:scale-105">
            <span className="text-[9px] font-bold uppercase tracking-[.15em] text-[#a9b9ff]">
              NexusOS
            </span>

            <span className="mt-1 text-[18px] font-semibold">148</span>

            <span className="text-[8px] text-slate-400">
              people connected
            </span>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <span className="text-[9px] text-slate-500">
            Illustrative topology · connections are not live
          </span>

          <div className="flex gap-4 text-[9px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <i className="size-2 rounded-full bg-[#6478ff]" />
              Teams
            </span>

            <span className="flex items-center gap-1.5">
              <i className="size-2 rounded-full bg-[#35b9c5]" />
              Workflows
            </span>
          </div>
        </div>
      </div>
    </>
  );
}

// =====================================================
// Organizational Intelligence Workspace
// =====================================================

export function IntelligenceWorkspace() {
  return (
    <>
      <Header
        eyebrow="ORGANIZATIONAL INTELLIGENCE"
        title="Find the signal in the system."
        description="A decision-support layer for understanding delivery health, capacity pressure and the connections between work. Insights below are illustrative, not generated from live organizational data."
        action="Generate report"
      />

      {/* Intelligence Metrics */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="panel p-5">
          <div className="flex justify-between">
            <span className="eyebrow">PORTFOLIO HEALTH</span>
            <Activity className="text-[#526dff]" size={17} />
          </div>

          <p className="number mt-4 text-4xl font-semibold">86.4</p>

          <p className="mt-1 text-[10px] text-slate-400">
            Illustrative composite index
          </p>

          <div className="mt-4 h-1.5 rounded-full bg-slate-100">
            <div className="h-full w-[86.4%] rounded-full bg-gradient-to-r from-[#526dff] to-[#35c9d5]" />
          </div>
        </div>

        <div className="panel p-5">
          <div className="flex justify-between">
            <span className="eyebrow">CAPACITY UTILIZATION</span>
            <Users className="text-violet-500" size={17} />
          </div>

          <p className="number mt-4 text-4xl font-semibold">
            78<span className="text-xl text-slate-400">%</span>
          </p>

          <p className="mt-1 text-[10px] text-slate-400">
            Sample allocation across teams
          </p>

          <div className="mt-4 h-1.5 rounded-full bg-slate-100">
            <div className="h-full w-[78%] rounded-full bg-violet-400" />
          </div>
        </div>

        <div className="panel p-5">
          <div className="flex justify-between">
            <span className="eyebrow">DECISION LATENCY</span>
            <Clock3 className="text-amber-500" size={17} />
          </div>

          <p className="number mt-4 text-4xl font-semibold">
            2.4<span className="text-xl text-slate-400">d</span>
          </p>

          <p className="mt-1 text-[10px] text-slate-400">
            Illustrative average turnaround
          </p>

          <div className="mt-4 flex gap-1">
            {Array.from({ length: 12 }).map((_, index) => (
              <span
                key={index}
                className={`h-1.5 flex-1 rounded-full ${
                  index < 8 ? "bg-amber-400" : "bg-slate-100"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Intelligence Insights */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <section className="panel p-6">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-[#526dff]" />

            <p className="eyebrow">EMERGING PATTERNS · DEMO</p>
          </div>

          <h2 className="mt-2 text-xl font-semibold tracking-tight">
            Three signals worth exploring
          </h2>

          <div className="mt-6 space-y-4">
            {[
              {
                n: "01",
                title: "Delivery pressure is concentrated",
                body: "A small number of cross-functional initiatives account for most near-term deadline exposure.",
                tag: "Delivery risk",
                tone: "rose",
              },
              {
                n: "02",
                title: "Specialist capacity may be a bottleneck",
                body: "Engineering and Operations appear in multiple high-priority workstreams.",
                tag: "Capacity",
                tone: "amber",
              },
              {
                n: "03",
                title: "Decision turnaround is an opportunity",
                body: "A clearer approval owner and review cadence could reduce waiting between milestones.",
                tag: "Decision flow",
                tone: "blue",
              },
            ].map((item) => (
              <div
                key={item.n}
                className="flex gap-4 rounded-xl border border-slate-100 p-4"
              >
                <span className="font-mono text-[11px] text-slate-300">
                  {item.n}
                </span>

                <div className="flex-1">
                  <h3 className="text-[12px] font-semibold">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-[10px] leading-5 text-slate-500">
                    {item.body}
                  </p>

                  <span
                    className={`mt-3 inline-block rounded-full px-2 py-1 text-[8px] font-bold ${
                      item.tone === "rose"
                        ? "bg-rose-50 text-rose-600"
                        : item.tone === "amber"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-blue-50 text-blue-700"
                    }`}
                  >
                    {item.tag}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Operational Recommendations */}
        <section className="panel p-6">
          <p className="eyebrow">OPERATIONAL LENS</p>

          <h2 className="mt-2 text-base font-semibold">
            Where to focus next
          </h2>

          <div className="mt-6 space-y-5">
            {[
              [
                "Protect delivery commitments",
                "Review the Digital Transformation milestone and rebalance specialist capacity",
                "High",
              ],
              [
                "Shorten approval loops",
                "Clarify decision ownership for architecture and resource requests",
                "High",
              ],
              [
                "Connect expertise",
                "Map Finance and Engineering dependencies before the next reporting release",
                "Medium",
              ],
            ].map(([title, description, priority]) => (
              <div
                key={title}
                className="border-l-2 border-[#526dff] pl-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <b className="text-[11px]">{title}</b>

                  <span className="text-[8px] font-bold uppercase text-amber-600">
                    {priority}
                  </span>
                </div>

                <p className="mt-1 text-[10px] leading-5 text-slate-500">
                  {description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-7 rounded-xl bg-[#f4f6ff] p-4">
            <p className="text-[10px] font-semibold text-[#526dff]">
              Interpretation note
            </p>

            <p className="mt-1 text-[9px] leading-5 text-slate-500">
              These are sample insights for interface demonstration. A
              production intelligence layer requires validated event data
              and transparent scoring logic.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}

// =====================================================
// Activity Workspace
// =====================================================

export function ActivityWorkspace() {
  const [q, setQ] = useState("");

  const rows = [
    [
      "Ahmed Khan",
      "completed a task",
      "Database Architecture Review",
      "12 min ago",
      "completed",
    ],
    [
      "Sara Ahmed",
      "submitted an approval request",
      "Employee Management System",
      "35 min ago",
      "approval",
    ],
    [
      "Usman Ali",
      "created a new project",
      "Financial Reporting Portal",
      "1 hr ago",
      "project",
    ],
    [
      "Fatima Noor",
      "requested departmental support",
      "Digital Transformation",
      "2 hr ago",
      "support",
    ],
    [
      "Bilal Mahmood",
      "updated project milestone",
      "Data Governance Initiative",
      "3 hr ago",
      "project",
    ],
    [
      "Mariam Shah",
      "commented on a task",
      "Customer Experience Hub",
      "5 hr ago",
      "comment",
    ],
  ];

  const filteredRows = rows.filter((row) =>
    row.join(" ").toLowerCase().includes(q.toLowerCase())
  );

  return (
    <>
      <Header
        eyebrow="AUDIT & EVENT STREAM"
        title="Every action has a story."
        description="A searchable timeline of activity across people, projects and decisions. Demonstration events are shown until live audit data is connected."
        action="Export activity"
      />

      <section className="panel p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="eyebrow">ORGANIZATION EVENT STREAM</p>

            <h2 className="mt-1 text-base font-semibold">
              Recent activity
            </h2>
          </div>

          <div className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 sm:w-64">
            <Search size={13} className="text-slate-400" />

            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search activity..."
              className="w-full bg-transparent text-[10px] outline-none"
            />
          </div>
        </div>

        <div className="mt-7 space-y-0">
          {filteredRows.map((row, index) => (
            <div
              key={row[0] + row[2]}
              className="relative flex gap-4 pb-6 last:pb-0"
            >
              <div className="relative flex flex-col items-center">
                <span
                  className={`z-10 flex size-9 items-center justify-center rounded-full ${
                    row[4] === "completed"
                      ? "bg-emerald-50 text-emerald-600"
                      : row[4] === "approval"
                        ? "bg-amber-50 text-amber-600"
                        : "bg-blue-50 text-blue-600"
                  }`}
                >
                  <Activity size={15} />
                </span>

                {index !== filteredRows.length - 1 && (
                  <span className="absolute top-9 h-full w-px bg-slate-100" />
                )}
              </div>

              <div className="min-w-0 flex-1 border-b border-slate-100 pb-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-slate-700">
                    <b>{row[0]}</b> {row[1]}
                  </p>

                  <span className="text-[9px] text-slate-400">
                    {row[3]}
                  </span>
                </div>

                <p className="mt-1 text-[10px] font-medium text-[#526dff]">
                  {row[2]}
                </p>

                <span className="mt-2 inline-block rounded-full bg-slate-50 px-2 py-1 text-[8px] uppercase tracking-wider text-slate-400">
                  {row[4]}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

// =====================================================
// Settings Workspace
// =====================================================

export function SettingsWorkspace() {
  const [tab, setTab] = useState("Workspace");

  const settings = {
    Workspace: [
      ["Workspace name", "Nexus Organization"],
      ["Workspace URL", "nexusos.internal"],
      ["Default timezone", "Asia/Karachi"],
      ["Week starts on", "Monday"],
    ],
    Profile: [
      ["Display name", "Workspace Admin"],
      ["Email address", "admin@nexusos.local"],
      ["Role", "Administrator"],
      ["Department", "Operations"],
    ],
    Notifications: [
      ["Task assignments", "Enabled"],
      ["Approval reminders", "Enabled"],
      ["Weekly digest", "Every Monday"],
      ["Product updates", "Disabled"],
    ],
    Security: [
      ["Multi-factor authentication", "Recommended"],
      ["Session timeout", "30 minutes"],
      ["Password policy", "Strong"],
      ["Audit retention", "365 days"],
    ],
    Appearance: [
      ["Interface theme", "Light"],
      ["Motion preference", "System"],
      ["Density", "Comfortable"],
      ["Accent color", "Electric blue"],
    ],
  };

  return (
    <>
      <Header
        eyebrow="CONTROL PLANE"
        title="Make the workspace yours."
        description="Manage workspace identity, personal preferences and access conventions. Settings shown here are interface previews until connected to your organization services."
        action="Save changes"
        onAction={() =>
          toast("Settings saved", {
            description:
              "Demo preferences have been kept for this session only.",
          })
        }
      />

      <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
        {/* Settings Navigation */}
        <nav className="panel h-fit p-2">
          {Object.keys(settings).map((settingTab) => (
            <button
              key={settingTab}
              onClick={() => setTab(settingTab)}
              className={`block w-full rounded-lg px-3 py-3 text-left text-[11px] font-medium ${
                tab === settingTab
                  ? "bg-[#eef1ff] text-[#526dff]"
                  : "text-slate-500 hover:bg-slate-50"
              }`}
            >
              {settingTab}
            </button>
          ))}
        </nav>

        {/* Settings Content */}
        <section className="panel p-6">
          <p className="eyebrow">{tab.toUpperCase()} PREFERENCES</p>

          <h2 className="mt-2 text-lg font-semibold">
            {tab} settings
          </h2>

          <p className="mt-1 text-[10px] text-slate-400">
            Configure how NexusOS works for your team.
          </p>

          <div className="mt-7 space-y-5">
            {settings[tab as keyof typeof settings].map(
              ([label, value]) => (
                <div
                  key={label}
                  className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <b className="block text-[11px]">{label}</b>

                    <span className="mt-1 block text-[9px] text-slate-400">
                      Workspace-level preference
                    </span>
                  </div>

                  <input
                    defaultValue={value}
                    className="w-full rounded-lg border border-slate-200 bg-[#fafbfc] px-3 py-2 text-[10px] text-slate-600 outline-none focus:border-[#526dff] sm:w-56"
                  />
                </div>
              )
            )}
          </div>

          <div className="mt-6 rounded-xl bg-[#f5f7ff] p-4 text-[10px] leading-5 text-slate-500">
            These controls are a frontend demonstration. Persisted
            settings require an authenticated backend endpoint.
          </div>
        </section>
      </div>
    </>
  );
}
