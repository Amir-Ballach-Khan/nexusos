
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Archive,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  FolderKanban,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
  Pencil,
} from "lucide-react";
import { toast } from "sonner";

type ProjectStatus =
  | "planned"
  | "active"
  | "on_hold"
  | "completed"
  | "archived";

interface Project {
  id: number;
  name: string;
  description: string | null;
  status: ProjectStatus;
  department_id: number | null;
  manager_id: number | null;
  start_date: string | null;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

interface ProjectTeamMember {
  id: number;
  full_name: string;
  department_name: string | null;
}

interface UserProfile {
  id: number;
  full_name: string;
  email: string;
  is_active: boolean;
  role: string;
}

interface ProjectForm {
  name: string;
  description: string;
  status: ProjectStatus;
  department_id: string;
  manager_id: string;
  start_date: string;
  due_date: string;
}

interface DepartmentOption {
  id: number;
  name: string;
  description: string | null;
}

interface ProjectManagerOption {
  id: number;
  full_name: string;
  department_id: number | null;
  department_name: string | null;
}

const emptyForm: ProjectForm = {
  name: "",
  description: "",
  status: "planned",
  department_id: "",
  manager_id: "",
  start_date: "",
  due_date: "",
};

const statusLabels: Record<ProjectStatus, string> = {
  planned: "Planned",
  active: "Active",
  on_hold: "On hold",
  completed: "Completed",
  archived: "Archived",
};

function formatDate(value: string | null) {
  if (!value) return "Not set";

  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function statusStyle(status: ProjectStatus) {
  const styles: Record<ProjectStatus, string> = {
    planned: "bg-slate-100 text-slate-600",
    active: "bg-emerald-50 text-emerald-700",
    on_hold: "bg-amber-50 text-amber-700",
    completed: "bg-blue-50 text-blue-700",
    archived: "bg-slate-100 text-slate-400",
  };

  return styles[status];
}

async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body
        ? { "Content-Type": "application/json" }
        : {}),
      ...options.headers,
    },
    cache: "no-store",
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.detail ||
        data?.message ||
        `Request failed (${response.status})`
    );
  }

  return data as T;
}

function ProjectModal({
  project,
  canAssignManager,
  departments,
  managers,
  onClose,
  onSave,
}: {
  project: Project | null;
  canAssignManager: boolean;
  departments: DepartmentOption[];
  managers: ProjectManagerOption[];
  onClose: () => void;
  onSave: (form: ProjectForm) => Promise<void>;
}) {
  const [form, setForm] = useState<ProjectForm>(() =>
    project
      ? {
          name: project.name,
          description: project.description ?? "",
          status: project.status,
          department_id:
            project.department_id?.toString() ?? "",
          manager_id: project.manager_id?.toString() ?? "",
          start_date: project.start_date ?? "",
          due_date: project.due_date ?? "",
        }
      : emptyForm
  );

  const [saving, setSaving] = useState(false);

  function updateField<K extends keyof ProjectForm>(
    key: K,
    value: ProjectForm[K]
  ) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (form.name.trim().length < 2) {
      toast.error("Project name must contain at least 2 characters.");
      return;
    }

    if (
      form.start_date &&
      form.due_date &&
      form.due_date < form.start_date
    ) {
      toast.error("Due date cannot be earlier than start date.");
      return;
    }

    setSaving(true);

    try {
      await onSave(form);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="my-auto w-full max-w-[560px] rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="eyebrow">
              {project ? "PROJECT MANAGEMENT" : "NEW INITIATIVE"}
            </p>
            <h2 className="mt-1 text-xl font-semibold text-slate-900">
              {project ? "Edit project" : "Create project"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-[10px] font-semibold text-slate-500">
              PROJECT NAME *
            </label>
            <input
              required
              minLength={2}
              maxLength={150}
              value={form.name}
              onChange={(event) =>
                updateField("name", event.target.value)
              }
              placeholder="e.g. Enterprise Resource Planning"
              className="w-full rounded-xl border border-slate-200 px-3 py-3 text-xs outline-none focus:border-[#526dff]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] font-semibold text-slate-500">
              DESCRIPTION
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              placeholder="Describe the project objectives and scope..."
              className="w-full resize-none rounded-xl border border-slate-200 px-3 py-3 text-xs outline-none focus:border-[#526dff]"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[10px] font-semibold text-slate-500">
                STATUS
              </label>
              <select
                value={form.status}
                onChange={(event) =>
                  updateField(
                    "status",
                    event.target.value as ProjectStatus
                  )
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs outline-none focus:border-[#526dff]"
              >
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[10px] font-semibold text-slate-500">
                DEPARTMENT
              </label>
              <select
                value={form.department_id}
                onChange={(event) =>
                  updateField("department_id", event.target.value)
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs outline-none focus:border-[#526dff]"
              >
                <option value="">Unassigned</option>
                {departments.map((department) => (
                  <option key={department.id} value={String(department.id)}>
                    {department.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {canAssignManager && (
            <div>
              <label className="mb-1.5 block text-[10px] font-semibold text-slate-500">
                PROJECT MANAGER
              </label>
              <select
                value={form.manager_id}
                onChange={(event) =>
                  updateField("manager_id", event.target.value)
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs outline-none focus:border-[#526dff]"
              >
                <option value="">Unassigned</option>
                {managers.map((manager) => (
                  <option key={manager.id} value={String(manager.id)}>
                    {manager.full_name}
                    {manager.department_name
                      ? ` — ${manager.department_name}`
                      : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[10px] font-semibold text-slate-500">
                START DATE
              </label>
              <input
                type="date"
                value={form.start_date}
                onChange={(event) =>
                  updateField("start_date", event.target.value)
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-3 text-xs outline-none focus:border-[#526dff]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[10px] font-semibold text-slate-500">
                DUE DATE
              </label>
              <input
                type="date"
                value={form.due_date}
                onChange={(event) =>
                  updateField("due_date", event.target.value)
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-3 text-xs outline-none focus:border-[#526dff]"
              />
            </div>
          </div>
        </div>

        <div className="mt-7 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-[#526dff] px-5 py-3 text-xs font-semibold text-white hover:bg-[#4058e8] disabled:opacity-60"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            {project ? "Save changes" : "Create project"}
          </button>
        </div>
      </form>
    </div>
  );
}

export function ProjectsWorkspace() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [managers, setManagers] = useState<ProjectManagerOption[]>([]);
  const [selected, setSelected] = useState<Project | null>(null);
  const [team, setTeam] = useState<ProjectTeamMember[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [teamLoading, setTeamLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const departmentNameById = useMemo(
    () =>
      new Map(
        departments.map(
          (department) => [department.id, department.name] as const
        )
      ),
    [departments]
  );

  const managerNameById = useMemo(
    () =>
      new Map(
        managers.map(
          (manager) => [manager.id, manager.full_name] as const
        )
      ),
    [managers]
  );

  const role = profile?.role ?? "";
  const isAdmin = role === "Admin";
  const canEdit =
    isAdmin ||
    (role === "Manager" &&
      selected?.manager_id === profile?.id);

  const loadProjects = useCallback(async () => {
    setLoading(true);

    try {
      const [
        projectData,
        userData,
        departmentData,
        managerData,
      ] = await Promise.all([
        apiRequest<Project[]>("/api/projects?skip=0&limit=100"),
        apiRequest<UserProfile>("/api/auth/me"),
        apiRequest<DepartmentOption[]>("/api/departments"),
        apiRequest<ProjectManagerOption[]>("/api/users/project-managers"),
      ]);

      setProjects(projectData);
      setProfile(userData);
      setDepartments(departmentData);
      setManagers(managerData);

      setSelected((current) =>
        current
          ? projectData.find((project) => project.id === current.id) ??
            null
          : null
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load projects."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (!selected) {
      setTeam([]);
      return;
    }

    let cancelled = false;

    async function loadTeam() {
      setTeamLoading(true);

      try {
        const members = await apiRequest<ProjectTeamMember[]>(
          `/api/projects/${selected!.id}/team`
        );

        if (!cancelled) {
          setTeam(members);
        }
      } catch {
        if (!cancelled) {
          setTeam([]);
        }
      } finally {
        if (!cancelled) {
          setTeamLoading(false);
        }
      }
    }

    void loadTeam();

    return () => {
      cancelled = true;
    };
  }, [selected?.id]);

  const metrics = useMemo(
    () => ({
      total: projects.filter((project) => project.status !== "archived")
        .length,
      active: projects.filter((project) => project.status === "active")
        .length,
      planned: projects.filter((project) => project.status === "planned")
        .length,
      completed: projects.filter(
        (project) => project.status === "completed"
      ).length,
    }),
    [projects]
  );

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();

    return projects.filter((project) => {
      const matchesSearch =
        !query ||
        [
          project.name,
          project.description ?? "",
          String(project.id),
          String(project.department_id ?? ""),
          String(project.manager_id ?? ""),
          departmentNameById.get(project.department_id ?? -1) ?? "",
          managerNameById.get(project.manager_id ?? -1) ?? "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);

      const matchesFilter =
        filter === "all" || project.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [projects, search, filter, departmentNameById, managerNameById]);

  function toPayload(form: ProjectForm, isUpdate: boolean) {
    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      status: form.status,
      department_id: form.department_id
        ? Number(form.department_id)
        : null,
      start_date: form.start_date || null,
      due_date: form.due_date || null,
    };

    if (isAdmin) {
      payload.manager_id = form.manager_id
        ? Number(form.manager_id)
        : null;
    }

    return payload;
  }

  async function saveProject(form: ProjectForm) {
    setActionLoading(true);

    try {
      if (editing) {
        const updated = await apiRequest<Project>(
          `/api/projects/${editing.id}`,
          {
            method: "PATCH",
            body: JSON.stringify(toPayload(form, true)),
          }
        );

        setProjects((current) =>
          current.map((project) =>
            project.id === updated.id ? updated : project
          )
        );

        setSelected(updated);
        toast.success("Project updated successfully.");
      } else {
        const created = await apiRequest<Project>("/api/projects", {
          method: "POST",
          body: JSON.stringify(toPayload(form, false)),
        });

        setProjects((current) => [created, ...current]);
        setSelected(created);
        toast.success("Project created successfully.");
      }

      setModalOpen(false);
      setEditing(null);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save project."
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function archiveProject(project: Project) {
    const confirmed = window.confirm(
      `Archive "${project.name}"? This will change its status to Archived.`
    );

    if (!confirmed) return;

    setActionLoading(true);

    try {
      const archived = await apiRequest<Project>(
        `/api/projects/${project.id}/archive`,
        { method: "POST" }
      );

      setProjects((current) =>
        current.map((item) =>
          item.id === archived.id ? archived : item
        )
      );

      setSelected(archived);
      toast.success("Project archived.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to archive project."
      );
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">DELIVERY PORTFOLIO</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            Projects
          </h1>
          <p className="mt-2 max-w-2xl text-xs leading-6 text-slate-500">
            A live view of the initiatives shaping your organization.
            Track project ownership, status and delivery timelines.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => void loadProjects()}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw
              size={14}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          {isAdmin && (
            <button
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="flex items-center gap-2 rounded-xl bg-[#526dff] px-4 py-3 text-xs font-semibold text-white shadow-sm hover:bg-[#4058e8]"
            >
              <Plus size={15} />
              New project
            </button>
          )}
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "TOTAL PROJECTS",
            value: metrics.total,
            icon: FolderKanban,
          },
          {
            label: "ACTIVE",
            value: metrics.active,
            icon: Activity,
          },
          {
            label: "PLANNED",
            value: metrics.planned,
            icon: CalendarDays,
          },
          {
            label: "COMPLETED",
            value: metrics.completed,
            icon: CheckCircle2,
          },
        ].map((metric) => {
          const Icon = metric.icon;

          return (
            <div key={metric.label} className="panel p-5">
              <Icon size={17} className="text-[#526dff]" />
              <p className="number mt-4 text-2xl font-semibold text-slate-900">
                {loading ? "—" : metric.value}
              </p>
              <p className="mt-1 text-[9px] font-semibold tracking-wide text-slate-400">
                {metric.label}
              </p>
            </div>
          );
        })}
      </div>

      <section className="panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex flex-wrap gap-1.5">
            {[
              ["all", "All"],
              ["planned", "Planned"],
              ["active", "Active"],
              ["on_hold", "On hold"],
              ["completed", "Completed"],
              ["archived", "Archived"],
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => setFilter(value)}
                className={`rounded-lg px-3 py-2 text-[10px] font-semibold transition ${
                  filter === value
                    ? "bg-[#eef1ff] text-[#526dff]"
                    : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 sm:w-64">
            <Search size={13} className="text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search projects..."
              className="w-full bg-transparent text-[10px] outline-none placeholder:text-slate-400"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="bg-[#fafbfc] text-[9px] font-bold uppercase tracking-[.13em] text-slate-400">
                <th className="px-5 py-3">Project</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Manager</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Due date</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>

            <tbody>
              {filteredProjects.map((project) => (
                <tr
                  key={project.id}
                  className="border-t border-slate-50 transition hover:bg-slate-50/70"
                >
                  <td className="px-5 py-4">
                    <button
                      onClick={() => setSelected(project)}
                      className="text-left"
                    >
                      <span className="block text-[11px] font-semibold text-slate-800 hover:text-[#526dff]">
                        {project.name}
                      </span>
                      <span className="mt-1 block max-w-[280px] truncate text-[9px] text-slate-400">
                        {project.description || "No description provided"}
                      </span>
                    </button>
                  </td>

                  <td className="px-4 py-4 font-mono text-[10px] text-slate-400">
                    PRJ-{String(project.id).padStart(4, "0")}
                  </td>

                  <td className="px-4 py-4 text-[10px] text-slate-600">
                    {project.department_id
                      ? departmentNameById.get(project.department_id) ?? "Unknown department"
                      : "Unassigned"}
                  </td>

                  <td className="px-4 py-4 text-[10px] text-slate-600">
                    {project.manager_id
                      ? managerNameById.get(project.manager_id) ?? "Unknown manager"
                      : "Unassigned"}
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${statusStyle(project.status)}`}
                    >
                      {statusLabels[project.status]}
                    </span>
                  </td>

                  <td className="px-4 py-4 text-[10px] text-slate-500">
                    {formatDate(project.due_date)}
                  </td>

                  <td className="px-4 py-4">
                    <button
                      onClick={() => setSelected(project)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      aria-label={`View ${project.name}`}
                    >
                      <FolderKanban size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {loading && (
            <div className="flex items-center justify-center gap-2 p-12 text-xs text-slate-400">
              <Loader2 size={16} className="animate-spin" />
              Loading projects...
            </div>
          )}

          {!loading && filteredProjects.length === 0 && (
            <div className="p-12 text-center">
              <FolderKanban
                size={28}
                className="mx-auto text-slate-300"
              />
              <p className="mt-3 text-sm font-semibold text-slate-700">
                {projects.length === 0
                  ? "No projects yet"
                  : "No matching projects"}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {projects.length === 0
                  ? "Create your first project to start building your portfolio."
                  : "Try changing your search or status filter."}
              </p>
              {isAdmin && projects.length === 0 && (
                <button
                  onClick={() => setModalOpen(true)}
                  className="mt-4 rounded-xl bg-[#526dff] px-4 py-2.5 text-xs font-semibold text-white"
                >
                  <Plus size={13} className="mr-1 inline" />
                  Create first project
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-[9px] text-slate-400">
          <span>
            Showing {filteredProjects.length} of {projects.length} live
            records
          </span>
          <span className="font-mono">NEXUSOS · LIVE API</span>
        </div>
      </section>

      {selected && (
        <div
          className="fixed inset-0 z-[60] flex justify-end bg-slate-950/30 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelected(null);
            }
          }}
        >
          <aside className="h-full w-full max-w-[440px] animate-rise overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="eyebrow">PROJECT INSPECTOR</span>
              <button
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X size={17} />
              </button>
            </div>

            <p className="mt-8 font-mono text-[10px] text-[#526dff]">
              PRJ-{String(selected.id).padStart(4, "0")}
            </p>

            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
              {selected.name}
            </h2>

            <p className="mt-3 text-xs leading-6 text-slate-500">
              {selected.description || "No project description provided."}
            </p>

            <div className="mt-7 space-y-4 border-y border-slate-100 py-5">
              <div className="flex justify-between gap-4 text-xs">
                <span className="text-slate-400">Status</span>
                <span
                  className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${statusStyle(selected.status)}`}
                >
                  {statusLabels[selected.status]}
                </span>
              </div>

              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Department</span>
                <b className="text-right text-slate-700">
                  {selected.department_id
                    ? departmentNameById.get(selected.department_id) ?? "Unknown department"
                    : "Unassigned"}
                </b>
              </div>

              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Project Manager</span>
                <b className="text-right text-slate-700">
                  {selected.manager_id
                    ? managerNameById.get(selected.manager_id) ?? "Unknown manager"
                    : "Unassigned"}
                </b>
              </div>

              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Start date</span>
                <b className="text-slate-700">
                  {formatDate(selected.start_date)}
                </b>
              </div>

              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Due date</span>
                <b className="text-slate-700">
                  {formatDate(selected.due_date)}
                </b>
              </div>

              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Created</span>
                <b className="text-slate-700">
                  {formatDate(selected.created_at)}
                </b>
              </div>
            </div>

            <div className="mt-7">
              <div className="flex items-center justify-between">
                <div>
                  <p className="eyebrow">PROJECT TEAM</p>
                  <h3 className="mt-1 text-sm font-semibold text-slate-800">
                    Assigned contributors
                  </h3>
                </div>
                <Users size={17} className="text-[#526dff]" />
              </div>

              {teamLoading ? (
                <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
                  <Loader2 size={14} className="animate-spin" />
                  Loading team...
                </div>
              ) : team.length > 0 ? (
                <div className="mt-4 space-y-2">
                  {team.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"
                    >
                      <div className="flex size-9 items-center justify-center rounded-full bg-[#eef1ff] text-[10px] font-bold text-[#526dff]">
                        {member.full_name
                          .split(" ")
                          .map((part) => part[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase()}
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-slate-800">
                          {member.full_name}
                        </p>
                        <p className="mt-1 text-[9px] text-slate-400">
                          {member.department_name || "Department not set"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 rounded-xl bg-slate-50 p-4 text-[10px] leading-5 text-slate-400">
                  No active team members are currently assigned to tasks
                  in this project.
                </p>
              )}
            </div>

            {canEdit && selected.status !== "archived" && (
              <button
                onClick={() => {
                  setEditing(selected);
                  setModalOpen(true);
                }}
                className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Pencil size={14} />
                Edit project
              </button>
            )}

            {isAdmin && selected.status !== "archived" && (
              <button
                disabled={actionLoading}
                onClick={() => void archiveProject(selected)}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-rose-100 py-3 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
              >
                {actionLoading ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Archive size={14} />
                )}
                Archive project
              </button>
            )}

            {selected.status === "archived" && (
              <div className="mt-6 rounded-xl bg-slate-50 p-4 text-[10px] text-slate-500">
                <CircleAlert size={15} className="mb-2 text-slate-400" />
                This project is archived.
              </div>
            )}
          </aside>
        </div>
      )}

      {modalOpen && (
        <ProjectModal
          key={editing?.id ?? "new-project"}
          project={editing}
          canAssignManager={isAdmin}
          departments={departments}
          managers={managers}
          onClose={() => {
            setModalOpen(false);
            setEditing(null);
          }}
          onSave={saveProject}
        />
      )}
    </>
  );
}
