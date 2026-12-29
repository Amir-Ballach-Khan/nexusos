
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { SupportRequestsWorkspace } from "@/components/support-requests/support-requests-workspace";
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
import { useDashboardAnalyticsContext } from "@/features/dashboard/components/dashboard-analytics-provider";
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
    return <SupportRequestsWorkspace />;
}


export function ApprovalsWorkspace() {
  return <TableWorkspace kind="approvals" />;
}

// =====================================================
// Organization Workspace
// =====================================================


type OrganizationPerson = {
  id: number;
  full_name: string;
  role_name: string;
  department_id: number | null;
  department_name: string | null;
};

type OrganizationDepartment = {
  id: number;
  name: string;
  description: string | null;
  member_count: number;
};

type OrganizationDirectoryData = {
  total_people: number;
  total_departments: number;
  people: OrganizationPerson[];
  departments: OrganizationDepartment[];
};

const avatarColors = [
  "#6478dc",
  "#b184db",
  "#56a8a4",
  "#d98f64",
  "#7897bf",
  "#c58e9c",
  "#789c6a",
];

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function OrganizationWorkspace() {
  const [directory, setDirectory] =
    useState<OrganizationDirectoryData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadDirectory() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/organization", {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data?.detail || "Unable to load the organization directory."
          );
        }

        setDirectory(data as OrganizationDirectoryData);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading the directory."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDirectory();

    return () => controller.abort();
  }, []);

  const filteredPeople = useMemo(() => {
    if (!directory) return [];

    const query = search.trim().toLowerCase();

    if (!query) return directory.people;

    return directory.people.filter((person) => {
      return [
        person.full_name,
        person.role_name,
        person.department_name ?? "Unassigned",
      ].some((value) => value.toLowerCase().includes(query));
    });
  }, [directory, search]);

  const unassignedPeople = directory
    ? directory.people.filter((person) => !person.department_id).length
    : 0;

  function exportDirectory() {
    if (!directory || directory.people.length === 0) {
      toast.info("There are no people to export.");
      return;
    }

    const headers = [
      "Employee ID",
      "Full Name",
      "Role",
      "Department",
    ];

    const rows = directory.people.map((person) => [
      person.id,
      person.full_name,
      person.role_name,
      person.department_name ?? "Unassigned",
    ]);

    const escapeCsv = (value: string | number) =>
      `"${String(value).replace(/"/g, '""')}"`;

    const csv = [
      headers.map(escapeCsv).join(","),
      ...rows.map((row) => row.map(escapeCsv).join(",")),
    ].join("\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = "nexusos-organization-directory.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    URL.revokeObjectURL(url);

    toast.success("Organization directory exported.");
  }

  return (
    <>
      <Header
        eyebrow="PEOPLE & STRUCTURE"
        title="The people behind the work"
        description="Explore your live organizational directory, departments and team structure."
      />

      {error && (
        <div className="panel mb-5 flex flex-wrap items-center justify-between gap-3 border border-rose-200 bg-rose-50 p-4">
          <div>
            <p className="text-[11px] font-semibold text-rose-700">
              Unable to load organization data
            </p>
            <p className="mt-1 text-[10px] text-rose-600">
              {error}
            </p>
          </div>

          <button
            onClick={() => window.location.reload()}
            className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-[10px] font-semibold text-rose-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* Live organization metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="panel p-5">
          <Users className="text-[#526dff]" size={18} />

          <p className="number mt-4 text-3xl font-semibold">
            {loading ? "—" : directory?.total_people ?? 0}
          </p>

          <p className="mt-1 text-[10px] text-slate-400">
            Active people
          </p>
        </div>

        <div className="panel p-5">
          <Layers3 className="text-violet-500" size={18} />

          <p className="number mt-4 text-3xl font-semibold">
            {loading ? "—" : directory?.total_departments ?? 0}
          </p>

          <p className="mt-1 text-[10px] text-slate-400">
            Departments
          </p>
        </div>

        <div className="panel p-5">
          <GitBranch className="text-emerald-600" size={18} />

          <p className="number mt-4 text-3xl font-semibold">
            {loading ? "—" : unassignedPeople}
          </p>

          <p className="mt-1 text-[10px] text-slate-400">
            People without a department
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        {/* Live People Directory */}
        <section className="panel p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">PEOPLE DIRECTORY</p>

              <h2 className="mt-1 text-base font-semibold">
                Teams and people
              </h2>
            </div>

            <button
              onClick={exportDirectory}
              disabled={loading || !directory}
              className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] text-slate-500 transition hover:border-[#d9defa] hover:text-[#526dff] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={12} className="mr-1 inline" />
              Export CSV
            </button>
          </div>

          <div className="relative mt-5">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search people, roles or departments..."
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-9 pr-3 text-[11px] outline-none transition focus:border-[#aebcff] focus:ring-2 focus:ring-[#526dff]/10"
            />
          </div>

          {loading ? (
            <div className="mt-5 space-y-3">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-[66px] animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : !error && filteredPeople.length > 0 ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {filteredPeople.map((person) => (
                <div
                  key={person.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-[#d9defa] hover:bg-[#fafbff]"
                >
                  <span
                    className="flex size-10 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                    style={{
                      background:
                        avatarColors[person.id % avatarColors.length],
                    }}
                  >
                    {getInitials(person.full_name)}
                  </span>

                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-[11px] text-slate-800">
                      {person.full_name}
                    </b>

                    <span className="mt-1 block truncate text-[9px] text-slate-400">
                      {person.role_name}
                    </span>
                  </span>

                  <span className="max-w-[100px] truncate rounded-lg bg-slate-50 px-2 py-1 text-[8px] text-slate-500">
                    {person.department_name ?? "Unassigned"}
                  </span>
                </div>
              ))}
            </div>
          ) : !error ? (
            <div className="py-12 text-center">
              <Users
                size={25}
                className="mx-auto text-slate-300"
              />

              <p className="mt-3 text-[11px] font-semibold text-slate-600">
                {search
                  ? "No matching people found"
                  : "No active people found"}
              </p>

              <p className="mt-1 text-[9px] text-slate-400">
                {search
                  ? "Try another name, role or department."
                  : "Active organization members will appear here."}
              </p>
            </div>
          ) : null}

          {!loading && directory && !error && (
            <p className="mt-5 text-[9px] text-slate-400">
              Showing {filteredPeople.length} of {directory.total_people} active people.
            </p>
          )}
        </section>

        {/* Live Department Overview */}
        <section className="panel p-5 sm:p-6">
          <p className="eyebrow">DEPARTMENT OVERVIEW</p>

          <h2 className="mt-1 text-base font-semibold">
            Where expertise lives
          </h2>

          {loading ? (
            <div className="mt-6 space-y-5">
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="animate-pulse">
                  <div className="mb-2 h-3 w-2/3 rounded bg-slate-100" />
                  <div className="h-2 rounded bg-slate-100" />
                </div>
              ))}
            </div>
          ) : !error && directory ? (
            <div className="mt-6 space-y-5">
              {directory.departments.map((department) => {
                const percentage =
                  directory.total_people > 0
                    ? (department.member_count /
                        directory.total_people) *
                      100
                    : 0;

                return (
                  <div key={department.id}>
                    <div className="mb-2 flex items-start justify-between gap-3 text-[10px]">
                      <div className="min-w-0">
                        <b className="block font-medium text-slate-700">
                          {department.name}
                        </b>

                        {department.description && (
                          <span className="mt-1 block text-[9px] text-slate-400">
                            {department.description}
                          </span>
                        )}
                      </div>

                      <span className="shrink-0 font-mono text-slate-500">
                        {department.member_count}
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#526dff] to-[#35c9d5] transition-all duration-500"
                        style={{
                          width: `${percentage}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}

              {directory.departments.length === 0 && (
                <p className="py-8 text-center text-[10px] text-slate-400">
                  No departments have been created yet.
                </p>
              )}
            </div>
          ) : null}

          <Link
            href="/organization/network"
            className="mt-7 flex items-center justify-between rounded-xl bg-[#f2f4ff] p-4 text-[10px] font-semibold text-[#526dff] transition hover:bg-[#e9edff]"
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
  const [directory, setDirectory] =
    useState<OrganizationDirectoryData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrganization() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/organization", {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data?.detail || "Unable to load organizational structure."
          );
        }

        setDirectory(data as OrganizationDirectoryData);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load organizational structure."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadOrganization();

    return () => controller.abort();
  }, []);

  const departmentPositions = useMemo(() => {
    if (!directory) return [];

    const departments = directory.departments;
    const radiusX = 325;
    const radiusY = 145;

    return departments.map((department, index) => {
      const angle =
        -Math.PI / 2 +
        (2 * Math.PI * index) /
          Math.max(departments.length, 1);

      return {
        ...department,
        x: 450 + radiusX * Math.cos(angle),
        y: 200 + radiusY * Math.sin(angle),
        color: [
          "#6478ff",
          "#35b9c5",
          "#a88be8",
          "#e3a363",
          "#d987a6",
          "#789c6a",
          "#6f9bc7",
          "#c58e9c",
        ][index % 8],
      };
    });
  }, [directory]);

  return (
    <>
      <Header
        eyebrow="SPATIAL ORGANIZATION MODEL"
        title="See how work connects."
        description="Explore your live organizational hierarchy, departments and team distribution."
      />

      {error && (
        <div className="panel mb-5 flex flex-wrap items-center justify-between gap-3 border border-rose-200 bg-rose-50 p-4">
          <div>
            <p className="text-[11px] font-semibold text-rose-700">
              Unable to load organizational data
            </p>

            <p className="mt-1 text-[10px] text-rose-600">
              {error}
            </p>
          </div>

          <button
            onClick={() => window.location.reload()}
            className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-[10px] font-semibold text-rose-700"
          >
            Retry
          </button>
        </div>
      )}

      <div className="panel relative overflow-hidden bg-[#101827] p-5 text-white sm:p-7">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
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
              LIVE ORGANIZATIONAL STRUCTURE
            </p>

            <h2 className="mt-1 text-lg font-semibold">
              Department hierarchy
            </h2>

            <p className="mt-1 text-[10px] text-slate-400">
              Live department membership from the NexusOS directory.
            </p>
          </div>

          <div className="flex gap-2">
            <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[9px] text-slate-300">
              {loading ? "—" : directory?.total_people ?? 0} active people
            </span>

            <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[9px] text-slate-300">
              {loading ? "—" : directory?.total_departments ?? 0} departments
            </span>
          </div>
        </div>

        {loading ? (
          <div className="relative z-10 mt-8 flex min-h-[400px] items-center justify-center">
            <div className="text-center">
              <div className="mx-auto size-10 animate-spin rounded-full border-2 border-white/10 border-t-[#7d8eff]" />

              <p className="mt-4 text-[10px] text-slate-400">
                Loading organizational structure...
              </p>
            </div>
          </div>
        ) : !error && directory ? (
          <>
            <div className="relative z-10 mt-8 overflow-x-auto">
              <div className="relative mx-auto h-[420px] min-w-[600px] max-w-[900px]">
                <svg
                  viewBox="0 0 900 400"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  preserveAspectRatio="xMidYMid meet"
                >
                  <defs>
                    <radialGradient id="networkGlow">
                      <stop offset="0%" stopColor="#8297ff" stopOpacity=".8" />
                      <stop offset="100%" stopColor="#8297ff" stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  <circle
                    cx="450"
                    cy="200"
                    r="95"
                    fill="url(#networkGlow)"
                    opacity=".2"
                  />

                  <g
                    fill="none"
                    stroke="#8297ff"
                    strokeOpacity=".48"
                    strokeWidth="1.5"
                    strokeDasharray="5 5"
                  >
                    {departmentPositions.map((point) => (
                      <line
                        key={point.id}
                        x1="450"
                        y1="200"
                        x2={point.x}
                        y2={point.y}
                      />
                    ))}
                  </g>

                  <g fill="#35c9d5">
                    {departmentPositions.map((point) => (
                      <circle
                        key={point.id}
                        cx={point.x}
                        cy={point.y}
                        r="4"
                        opacity=".9"
                      />
                    ))}
                  </g>
                </svg>

                {/* Live department nodes */}
                {departmentPositions.map((point) => (
                  <div
                    key={point.id}
                    className="absolute z-10 w-[150px] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-white/10 bg-[#1b2940]/95 p-3 shadow-xl transition duration-300 hover:-translate-y-[55%] hover:border-white/30"
                    style={{
                      left: `${(point.x / 900) * 100}%`,
                      top: `${(point.y / 400) * 100}%`,
                    }}
                  >
                    <span
                      className="mb-2 block size-2 rounded-full"
                      style={{
                        background: point.color,
                        boxShadow: `0 0 14px ${point.color}`,
                      }}
                    />

                    <b className="block truncate text-[10px]">
                      {point.name}
                    </b>

                    <span className="mt-1 block text-[9px] text-slate-400">
                      {point.member_count} active{" "}
                      {point.member_count === 1 ? "member" : "members"}
                    </span>

                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${
                            directory.total_people > 0
                              ? (point.member_count /
                                  directory.total_people) *
                                100
                              : 0
                          }%`,
                          background: point.color,
                        }}
                      />
                    </div>
                  </div>
                ))}

                {/* Central organization node */}
                <div className="absolute left-1/2 top-1/2 z-20 flex size-28 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-[#8ba0ff]/50 bg-[#293d68]/95 text-center shadow-[0_0_70px_rgba(82,109,255,.3)] transition hover:scale-105">
                  <span className="text-[9px] font-bold uppercase tracking-[.15em] text-[#a9b9ff]">
                    NexusOS
                  </span>

                  <span className="mt-1 text-[22px] font-semibold">
                    {directory.total_people}
                  </span>

                  <span className="text-[8px] text-slate-400">
                    active people
                  </span>
                </div>
              </div>
            </div>

            {directory.departments.length === 0 && (
              <div className="relative z-10 py-6 text-center text-[10px] text-slate-400">
                No departments have been created yet.
              </div>
            )}

            <div className="relative z-10 mt-4 grid gap-3 border-t border-white/10 pt-5 sm:grid-cols-2 lg:grid-cols-3">
              {departmentPositions.map((department) => (
                <div
                  key={department.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ background: department.color }}
                    />

                    <span className="truncate text-[10px] text-slate-300">
                      {department.name}
                    </span>
                  </div>

                  <span className="shrink-0 font-mono text-[10px] text-white">
                    {department.member_count}
                  </span>
                </div>
              ))}
            </div>
          </>
        ) : null}

        <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <span className="text-[9px] text-slate-500">
            Live department hierarchy · connections represent organizational membership only
          </span>

          <span className="flex items-center gap-2 text-[9px] text-slate-400">
            <i className="size-2 rounded-full bg-emerald-400" />
            Database synchronized
          </span>
        </div>
      </div>
    </>
  );
}


// =====================================================
// Organizational Intelligence Workspace
// =====================================================


export function IntelligenceWorkspace() {
  const { analytics, loading, error, refresh } =
    useDashboardAnalyticsContext();

  const signals = [];

  if (analytics) {
    if (analytics.tasks.overdue > 0) {
      signals.push({
        title: "Overdue work requires attention",
        body: `${analytics.tasks.overdue} task(s) are currently overdue. Review their owners, blockers and revised deadlines.`,
        tag: "Delivery risk",
        tone: "rose",
        href: "/tasks",
      });
    }

    if (analytics.approvals.pending_reviews > 0) {
      signals.push({
        title: "Reviews are awaiting decisions",
        body: `${analytics.approvals.pending_reviews} task submission(s) are awaiting review. Review the queue to prevent unnecessary delays.`,
        tag: "Review queue",
        tone: "amber",
        href: "/approvals",
      });
    }

    if (
      analytics.tasks.total > 0 &&
      analytics.tasks.completion_rate < 50
    ) {
      signals.push({
        title: "Task completion needs attention",
        body: `The current task completion rate is ${analytics.tasks.completion_rate}%. Review open assignments and identify blockers.`,
        tag: "Task performance",
        tone: "blue",
        href: "/tasks",
      });
    }

    if (analytics.projects.active === 0 && analytics.projects.total > 0) {
      signals.push({
        title: "No projects are currently active",
        body: `${analytics.projects.total} project(s) exist in your visible portfolio, but none currently have active status.`,
        tag: "Project portfolio",
        tone: "blue",
        href: "/projects",
      });
    }

    if (signals.length === 0) {
      signals.push({
        title: "No immediate operational risks detected",
        body: "The available analytics do not currently identify overdue tasks, pending reviews or a low task completion rate.",
        tag: "Operational status",
        tone: "green",
        href: "/tasks",
      });
    }
  }

  const metrics = [
    {
      label: "OVERDUE TASKS",
      value: analytics?.tasks.overdue,
      description: "Tasks past their due date",
      icon: Clock3,
      color: "text-rose-500",
    },
    {
      label: "TASK COMPLETION",
      value: analytics?.tasks.completion_rate,
      suffix: "%",
      description: "Current completion rate",
      icon: Activity,
      color: "text-emerald-600",
    },
    {
      label: "ACTIVE PROJECTS",
      value: analytics?.projects.active,
      description: "Projects currently active",
      icon: Target,
      color: "text-blue-600",
    },
    {
      label: "PENDING REVIEWS",
      value: analytics?.approvals.pending_reviews,
      description: "Submissions awaiting review",
      icon: Users,
      color: "text-amber-600",
    },
  ];

  return (
    <>
      <Header
        eyebrow="ORGANIZATIONAL INTELLIGENCE"
        title="Find the signal in the system."
        description="Evidence-based operational insights generated from your organization's live project and task analytics."
        action="Generate report"
      />

      {error && !analytics ? (
        <section className="panel p-6">
          <h2 className="text-sm font-semibold text-slate-800">
            Unable to load organizational intelligence
          </h2>
          <p className="mt-2 text-xs text-slate-500">{error}</p>
          <button
            onClick={refresh}
            className="mt-4 rounded-lg bg-[#526dff] px-4 py-2 text-xs font-semibold text-white"
          >
            Retry analytics
          </button>
        </section>
      ) : (
        <>
          {/* Live Intelligence Metrics */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => {
              const Icon = metric.icon;

              return (
                <section key={metric.label} className="panel p-5">
                  <div className="flex items-center justify-between">
                    <span className="eyebrow">{metric.label}</span>
                    <Icon size={18} className={metric.color} />
                  </div>

                  <p className="number mt-4 text-4xl font-semibold">
                    {loading && !analytics
                      ? "—"
                      : `${metric.value ?? 0}${metric.suffix ?? ""}`}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    {metric.description}
                  </p>
                </section>
              );
            })}
          </div>

          {/* Operational Signals */}
          <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
            <section className="panel p-6">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-[#526dff]" />
                <p className="eyebrow">LIVE OPERATIONAL SIGNALS</p>
              </div>

              <h2 className="mt-2 text-xl font-semibold tracking-tight">
                Signals worth exploring
              </h2>

              {loading && !analytics ? (
                <p className="mt-6 text-xs text-slate-400">
                  Loading operational analytics...
                </p>
              ) : (
                <div className="mt-6 space-y-4">
                  {signals.map((signal, index) => (
                    <div
                      key={signal.title}
                      className="flex gap-4 rounded-xl border border-slate-100 p-4"
                    >
                      <span className="font-mono text-[11px] text-slate-300">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <div className="min-w-0 flex-1">
                        <h3 className="text-[12px] font-semibold">
                          {signal.title}
                        </h3>

                        <p className="mt-1 text-[10px] leading-5 text-slate-500">
                          {signal.body}
                        </p>

                        <span
                          className={`mt-3 inline-block rounded-full px-2 py-1 text-[8px] font-bold ${
                            signal.tone === "rose"
                              ? "bg-rose-50 text-rose-600"
                              : signal.tone === "amber"
                                ? "bg-amber-50 text-amber-700"
                                : signal.tone === "green"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-blue-50 text-blue-700"
                          }`}
                        >
                          {signal.tag}
                        </span>

                        <div className="mt-3">
                          <Link
                            href={signal.href}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#526dff]"
                          >
                            Investigate
                            <ArrowRight size={12} />
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Operational Summary */}
            <section className="panel p-6">
              <p className="eyebrow">OPERATIONAL OVERVIEW</p>

              <h2 className="mt-2 text-base font-semibold">
                Current workload position
              </h2>

              {loading && !analytics ? (
                <p className="mt-6 text-xs text-slate-400">
                  Loading workload information...
                </p>
              ) : analytics ? (
                <div className="mt-6 space-y-5">
                  {[
                    {
                      label: "Total tasks",
                      value: analytics.tasks.total,
                    },
                    {
                      label: "Open tasks",
                      value: analytics.tasks.open,
                    },
                    {
                      label: "In progress",
                      value: analytics.tasks.in_progress,
                    },
                    {
                      label: "In review",
                      value: analytics.tasks.in_review,
                    },
                    {
                      label: "Completed",
                      value: analytics.tasks.completed,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0"
                    >
                      <span className="text-[11px] text-slate-500">
                        {item.label}
                      </span>
                      <span className="number text-sm font-semibold text-slate-800">
                        {item.value}
                      </span>
                    </div>
                  ))}

                  <div className="rounded-xl bg-[#f4f6ff] p-4">
                    <p className="text-[10px] font-semibold text-[#526dff]">
                      Data interpretation
                    </p>
                    <p className="mt-1 text-[9px] leading-5 text-slate-500">
                      Insights are generated using current analytics
                      counts and predefined operational rules. They
                      are not AI predictions or historical trend
                      analysis.
                    </p>
                  </div>
                </div>
              ) : null}
            </section>
          </div>
        </>
      )}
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
