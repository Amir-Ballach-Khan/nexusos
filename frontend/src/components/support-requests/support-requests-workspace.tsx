"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  AlertCircle,
  ArrowDownToLine,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  CircleDot,
  Clock3,
  FileText,
  Inbox,
  Loader2,
  RefreshCw,
  Search,
  XCircle,
  Plus,
  Send,
} from "lucide-react";

type RequestStatus =
  | "pending"
  | "information_requested"
  | "accepted"
  | "rejected"
  | "cancelled"
  | "fulfilled";

type RequestPriority = "low" | "medium" | "high" | "critical";

type WorkRequest = {
  id: number;
  task_id: number;
  requested_by: number;
  target_department_id: number;
  required_skills: string | null;
  priority: RequestPriority;
  requested_deadline: string | null;
  status: RequestStatus;
  request_notes: string | null;
  reviewed_by: number | null;
  review_comments: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  task_title: string;
  project_name: string;
  requester_name: string;
  target_department_name: string;
  source_department_name: string | null;
};

const PAGE_SIZE = 20;

type TaskOption = {
  id: number;
  title: string;
  status: string;
  priority: string;
  project_id: number;
  due_date: string | null;
};

type ProjectOption = {
  id: number;
  name: string;
  department_id: number | null;
  manager_id: number | null;
};

type DepartmentOption = { id: number; name: string };

type RequestForm = {
  task_id: string;
  target_department_id: string;
  required_skills: string;
  priority: RequestPriority;
  requested_deadline: string;
  request_notes: string;
};

const EMPTY_FORM: RequestForm = {
  task_id: "",
  target_department_id: "",
  required_skills: "",
  priority: "medium",
  requested_deadline: "",
  request_notes: "",
};

async function readApiError(response: Response, fallback: string): Promise<string> {
  const payload: unknown = await response.json().catch(() => null);
  if (payload && typeof payload === "object" && "detail" in payload) {
    const detail = (payload as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      return detail.map((item) => item && typeof item === "object" && "msg" in item ? String((item as { msg: unknown }).msg) : String(item)).join("; ");
    }
  }
  return `${fallback} (${response.status}).`;
}

const statusLabels: Record<RequestStatus, string> = {
  pending: "Pending",
  information_requested: "Information requested",
  accepted: "Accepted",
  rejected: "Rejected",
  cancelled: "Cancelled",
  fulfilled: "Fulfilled",
};

const priorityLabels: Record<RequestPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

function formatDate(value: string | null | undefined) {
  if (!value) return "Not specified";
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return "Not recorded";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function StatusPill({ status }: { status: RequestStatus }) {
  const styles: Record<RequestStatus, string> = {
    pending: "border-amber-200 bg-amber-50 text-amber-700",
    information_requested: "border-violet-200 bg-violet-50 text-violet-700",
    accepted: "border-blue-200 bg-blue-50 text-blue-700",
    rejected: "border-rose-200 bg-rose-50 text-rose-700",
    cancelled: "border-slate-200 bg-slate-100 text-slate-600",
    fulfilled: "border-emerald-200 bg-emerald-50 text-emerald-700",
  };
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${styles[status]}`}>
      {statusLabels[status] ?? status}
    </span>
  );
}

function PriorityPill({ priority }: { priority: RequestPriority }) {
  const styles: Record<RequestPriority, string> = {
    low: "bg-slate-100 text-slate-600",
    medium: "bg-sky-50 text-sky-700",
    high: "bg-orange-50 text-orange-700",
    critical: "bg-rose-50 text-rose-700",
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${styles[priority]}`}>
      {priorityLabels[priority] ?? priority}
    </span>
  );
}

function MetricCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: number;
  hint: string;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[#EAECF0] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,.03)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#667085]">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-[-.045em] text-[#101828]">{value}</p>
          <p className="mt-1 text-xs text-[#98A2B3]">{hint}</p>
        </div>
        <span className="rounded-xl bg-[#F2F4F7] p-2.5 text-[#475467]">{icon}</span>
      </div>
    </div>
  );
}

export function SupportRequestsWorkspace() {
  const [requests, setRequests] = useState<WorkRequest[]>([]);
  const [selected, setSelected] = useState<WorkRequest | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [skip, setSkip] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<RequestForm>(EMPTY_FORM);
  const [tasks, setTasks] = useState<TaskOption[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const loadRequests = useCallback(async (offset: number, append: boolean) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/department-work-requests?skip=${offset}&limit=${PAGE_SIZE}`,
        { method: "GET", cache: "no-store", headers: { Accept: "application/json" } },
      );
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const detail =
          payload && typeof payload === "object" && "detail" in payload
            ? String((payload as { detail: unknown }).detail)
            : `Unable to load requests (${response.status}).`;
        throw new Error(detail);
      }
      if (!Array.isArray(payload)) throw new Error("The server returned an unexpected request list.");

      const page = payload as WorkRequest[];
      setRequests((current) => (append ? [...current, ...page] : page));
      setHasMore(page.length === PAGE_SIZE);
      setSkip(offset + page.length);
      setSelected((current) => {
        if (!current) return null;
        return page.find((item) => item.id === current.id) ?? current;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong while loading requests.");
      if (!append) setRequests([]);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  const eligibleProjects = useMemo(
    () => projects.filter((project) => project.department_id !== null),
    [projects],
  );

  const eligibleProjectIds = useMemo(
    () => new Set(eligibleProjects.map((project) => project.id)),
    [eligibleProjects],
  );

  const eligibleTasks = useMemo(
    () => tasks.filter((task) => eligibleProjectIds.has(task.project_id)),
    [tasks, eligibleProjectIds],
  );

  const selectedTask = eligibleTasks.find((task) => String(task.id) === form.task_id);
  const selectedProject = selectedTask
    ? eligibleProjects.find((project) => project.id === selectedTask.project_id)
    : undefined;
  const eligibleDepartments = departments.filter(
    (department) => department.id !== selectedProject?.department_id,
  );

  const openCreateForm = async () => {
    setCreateOpen(true);
    setFormError(null);
    setFormSuccess(null);
    if (tasks.length && projects.length && departments.length) return;

    setOptionsLoading(true);
    setOptionsError(null);
    try {
      const [taskResponse, projectResponse, departmentResponse] = await Promise.all([
        fetch("/api/tasks?skip=0&limit=100", { cache: "no-store", headers: { Accept: "application/json" } }),
        fetch("/api/projects?skip=0&limit=100", { cache: "no-store", headers: { Accept: "application/json" } }),
        fetch("/api/departments", { cache: "no-store", headers: { Accept: "application/json" } }),
      ]);
      const responses = [taskResponse, projectResponse, departmentResponse];
      const labels = ["tasks", "projects", "departments"];
      for (let index = 0; index < responses.length; index += 1) {
        if (!responses[index].ok) throw new Error(await readApiError(responses[index], `Unable to load ${labels[index]}`));
      }
      const [taskPayload, projectPayload, departmentPayload] = await Promise.all(
        responses.map((response) => response.json()),
      );
      if (!Array.isArray(taskPayload) || !Array.isArray(projectPayload) || !Array.isArray(departmentPayload)) {
        throw new Error("The server returned an unexpected task, project or department response.");
      }
      setTasks(taskPayload as TaskOption[]);
      setProjects(projectPayload as ProjectOption[]);
      setDepartments(departmentPayload as DepartmentOption[]);
    } catch (err) {
      setOptionsError(err instanceof Error ? err.message : "Unable to load request form data.");
    } finally {
      setOptionsLoading(false);
    }
  };

  const submitRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    if (!form.task_id || !form.target_department_id) {
      setFormError("Select a task and a target department before submitting.");
      return;
    }
    if (selectedProject?.department_id === Number(form.target_department_id)) {
      setFormError("The target department must differ from the task project's department.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/department-work-requests", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({
          task_id: Number(form.task_id),
          target_department_id: Number(form.target_department_id),
          required_skills: form.required_skills.trim() || null,
          priority: form.priority,
          requested_deadline: form.requested_deadline || null,
          request_notes: form.request_notes.trim() || null,
        }),
      });
      if (!response.ok) throw new Error(await readApiError(response, "Unable to create support request"));
      setForm(EMPTY_FORM);
      setFormSuccess("Support request submitted. The target department's active managers have been notified.");
      await loadRequests(0, false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong while submitting the request.");
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    void loadRequests(0, false);
  }, [loadRequests]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return requests.filter((request) => {
      const matchesSearch =
        !term ||
        [
          request.task_title,
          request.project_name,
          request.requester_name,
          request.target_department_name,
          request.source_department_name ?? "",
          String(request.id),
        ].some((value) => value.toLowerCase().includes(term));
      const matchesStatus = statusFilter === "all" || request.status === statusFilter;
      const matchesPriority = priorityFilter === "all" || request.priority === priorityFilter;
      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [requests, search, statusFilter, priorityFilter]);

  const metrics = useMemo(() => ({
    total: requests.length,
    pending: requests.filter((item) => item.status === "pending").length,
    accepted: requests.filter((item) => item.status === "accepted").length,
    fulfilled: requests.filter((item) => item.status === "fulfilled").length,
  }), [requests]);

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">CROSS-DEPARTMENT COLLABORATION</p>
          <h1 className="mt-2 text-[32px] font-semibold tracking-[-.055em] text-[#101828] sm:text-[38px]">
            Support requests
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#667085]">
            Coordinate work between departments, review incoming requests and follow their delivery status.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void openCreateForm()}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#101828] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#344054]"
        >
          <Plus className="h-4 w-4" /> New support request
        </button>
        <button
          type="button"
          onClick={() => void loadRequests(0, false)}
          disabled={loading}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#D0D5DD] bg-white px-4 text-sm font-medium text-[#344054] shadow-sm transition hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
        </div>
      </div>

      {createOpen && (
        <section className="rounded-2xl border border-[#D0D5DD] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,.03)] sm:p-6" aria-labelledby="create-support-request-title">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[.08em] text-[#667085]">NEW CROSS-DEPARTMENT REQUEST</p>
              <h2 id="create-support-request-title" className="mt-1 text-xl font-semibold tracking-[-.03em] text-[#101828]">Request departmental support</h2>
              <p className="mt-1 text-sm text-[#667085]">Choose a task from a project you manage and route it to another department.</p>
            </div>
            <button type="button" onClick={() => { setCreateOpen(false); setFormError(null); }} className="self-start rounded-lg px-3 py-2 text-sm font-medium text-[#667085] hover:bg-[#F2F4F7]">Close</button>
          </div>

          {optionsLoading ? (
            <div className="flex min-h-32 items-center gap-3 text-sm text-[#667085]"><Loader2 className="h-5 w-5 animate-spin" /> Loading eligible tasks and departments...</div>
          ) : optionsError ? (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800" role="alert"><p className="font-semibold">Form data could not be loaded</p><p className="mt-1">{optionsError}</p><button type="button" onClick={() => { setTasks([]); setProjects([]); setDepartments([]); void openCreateForm(); }} className="mt-3 text-xs font-semibold underline">Try again</button></div>
          ) : (
            <form onSubmit={submitRequest} className="mt-5 space-y-5">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="block text-sm font-medium text-[#344054]">Task <span className="text-rose-600">*</span>
                  <select required value={form.task_id} onChange={(event) => { setForm((current) => ({ ...current, task_id: event.target.value, target_department_id: "" })); setFormError(null); }} className="mt-2 h-11 w-full rounded-xl border border-[#D0D5DD] bg-white px-3 text-sm outline-none focus:border-[#667085] focus:ring-2 focus:ring-[#EAECF0]">
                    <option value="">Select a task from your projects</option>
                    {eligibleTasks.map((task) => { const project = eligibleProjects.find((item) => item.id === task.project_id); return <option key={task.id} value={task.id}>{task.title} — {project?.name ?? `Project #${task.project_id}`} (#{task.id})</option>; })}
                  </select>
                  {eligibleTasks.length === 0 && <span className="mt-1 block text-xs text-amber-700">No eligible tasks were returned. Check that you manage a project assigned to a department and that its tasks are visible to you.</span>}
                </label>
                <label className="block text-sm font-medium text-[#344054]">Target department <span className="text-rose-600">*</span>
                  <select required value={form.target_department_id} onChange={(event) => setForm((current) => ({ ...current, target_department_id: event.target.value }))} disabled={!selectedTask} className="mt-2 h-11 w-full rounded-xl border border-[#D0D5DD] bg-white px-3 text-sm outline-none focus:border-[#667085] focus:ring-2 focus:ring-[#EAECF0] disabled:cursor-not-allowed disabled:bg-[#F9FAFB]">
                    <option value="">{selectedTask ? "Select a different department" : "Select a task first"}</option>
                    {eligibleDepartments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
                  </select>
                  {selectedProject && <span className="mt-1 block text-xs text-[#667085]">Source department: {departments.find((item) => item.id === selectedProject.department_id)?.name ?? `Department #${selectedProject.department_id}`}</span>}
                </label>
                <label className="block text-sm font-medium text-[#344054]">Priority
                  <select value={form.priority} onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value as RequestPriority }))} className="mt-2 h-11 w-full rounded-xl border border-[#D0D5DD] bg-white px-3 text-sm outline-none focus:border-[#667085]">
                    {Object.entries(priorityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <label className="block text-sm font-medium text-[#344054]">Requested deadline
                  <input type="date" value={form.requested_deadline} onChange={(event) => setForm((current) => ({ ...current, requested_deadline: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-[#D0D5DD] bg-white px-3 text-sm outline-none focus:border-[#667085]" />
                </label>
              </div>
              <label className="block text-sm font-medium text-[#344054]">Required skills or expertise
                <textarea rows={3} maxLength={5000} value={form.required_skills} onChange={(event) => setForm((current) => ({ ...current, required_skills: event.target.value }))} placeholder="Describe the skills, tools or expertise needed..." className="mt-2 w-full rounded-xl border border-[#D0D5DD] px-3 py-2.5 text-sm outline-none placeholder:text-[#98A2B3] focus:border-[#667085]" />
                <span className="mt-1 block text-right text-xs text-[#98A2B3]">{form.required_skills.length}/5000</span>
              </label>
              <label className="block text-sm font-medium text-[#344054]">Request notes
                <textarea rows={4} maxLength={10000} value={form.request_notes} onChange={(event) => setForm((current) => ({ ...current, request_notes: event.target.value }))} placeholder="Explain the support required, context and expected deliverables..." className="mt-2 w-full rounded-xl border border-[#D0D5DD] px-3 py-2.5 text-sm outline-none placeholder:text-[#98A2B3] focus:border-[#667085]" />
                <span className="mt-1 block text-right text-xs text-[#98A2B3]">{form.request_notes.length}/10000</span>
              </label>
              {formError && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800" role="alert">{formError}</div>}
              {formSuccess && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{formSuccess}</div>}
              <div className="flex flex-col-reverse gap-2 border-t border-[#EAECF0] pt-4 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => { setCreateOpen(false); setFormError(null); }} disabled={submitting} className="h-10 rounded-xl border border-[#D0D5DD] px-4 text-sm font-medium text-[#344054] hover:bg-[#F9FAFB] disabled:opacity-60">Cancel</button>
                <button type="submit" disabled={submitting || !eligibleTasks.length || !eligibleDepartments.length} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#101828] px-4 text-sm font-semibold text-white hover:bg-[#344054] disabled:cursor-not-allowed disabled:opacity-60">
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {submitting ? "Submitting..." : "Submit support request"}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Loaded requests" value={metrics.total} hint="Requests in the current loaded pages" icon={<Inbox className="h-5 w-5" />} />
        <MetricCard label="Pending review" value={metrics.pending} hint="Awaiting a department decision" icon={<Clock3 className="h-5 w-5" />} />
        <MetricCard label="Accepted" value={metrics.accepted} hint="Approved for cross-team support" icon={<CheckCircle2 className="h-5 w-5" />} />
        <MetricCard label="Fulfilled" value={metrics.fulfilled} hint="Completed support requests" icon={<CircleDot className="h-5 w-5" />} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,.85fr)]">
        <section className="min-w-0 overflow-hidden rounded-2xl border border-[#EAECF0] bg-white shadow-[0_1px_2px_rgba(16,24,40,.03)]">
          <div className="flex flex-col gap-4 border-b border-[#EAECF0] p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#101828]">Request register</h2>
              <p className="mt-1 text-xs text-[#667085]">Live records returned by the department work request API.</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative block min-w-0 sm:w-52">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98A2B3]" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search requests..."
                  className="h-10 w-full rounded-xl border border-[#D0D5DD] bg-white pl-9 pr-3 text-sm text-[#101828] outline-none placeholder:text-[#98A2B3] focus:border-[#98A2B3] focus:ring-2 focus:ring-[#E4E7EC]"
                />
              </label>
              <label className="relative">
                <span className="sr-only">Filter by status</span>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="h-10 w-full appearance-none rounded-xl border border-[#D0D5DD] bg-white py-2 pl-3 pr-9 text-sm text-[#344054] outline-none focus:border-[#98A2B3] sm:w-44"
                >
                  <option value="all">All statuses</option>
                  {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" />
              </label>
              <label className="relative">
                <span className="sr-only">Filter by priority</span>
                <select
                  value={priorityFilter}
                  onChange={(event) => setPriorityFilter(event.target.value)}
                  className="h-10 w-full appearance-none rounded-xl border border-[#D0D5DD] bg-white py-2 pl-3 pr-9 text-sm text-[#344054] outline-none focus:border-[#98A2B3] sm:w-36"
                >
                  <option value="all">All priorities</option>
                  {Object.entries(priorityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" />
              </label>
            </div>
          </div>

          {error && (
            <div className="m-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="min-w-0 flex-1"><p className="font-semibold">Could not load support requests</p><p className="mt-1 break-words">{error}</p></div>
              <button type="button" onClick={() => void loadRequests(0, false)} className="text-xs font-semibold underline">Retry</button>
            </div>
          )}

          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-[#667085]"><Loader2 className="h-5 w-5 animate-spin" /> Loading support requests...</div>
          ) : filtered.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
              <span className="rounded-2xl bg-[#F2F4F7] p-3 text-[#667085]"><FileText className="h-6 w-6" /></span>
              <p className="mt-4 text-sm font-semibold text-[#344054]">{requests.length === 0 ? "No support requests found" : "No matching requests"}</p>
              <p className="mt-1 max-w-sm text-xs leading-5 text-[#98A2B3]">{requests.length === 0 ? "Requests available to your account will appear here." : "Try changing your search or filter criteria."}</p>
              {(search || statusFilter !== "all" || priorityFilter !== "all") && <button type="button" onClick={() => { setSearch(""); setStatusFilter("all"); setPriorityFilter("all"); }} className="mt-4 text-xs font-semibold text-[#344054] underline">Clear filters</button>}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse text-left">
                  <thead className="bg-[#F9FAFB] text-[11px] font-semibold uppercase tracking-[.06em] text-[#667085]">
                    <tr>
                      <th className="px-5 py-3">Request / task</th>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Priority</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-5 py-3">Deadline</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECF0]">
                    {filtered.map((request) => (
                      <tr
                        key={request.id}
                        onClick={() => setSelected(request)}
                        className={`cursor-pointer transition hover:bg-[#F9FAFB] ${selected?.id === request.id ? "bg-[#F8FAFC]" : ""}`}
                      >
                        <td className="px-5 py-4">
                          <p className="max-w-[270px] truncate text-sm font-semibold text-[#101828]">{request.task_title || `Task #${request.task_id}`}</p>
                          <p className="mt-1 text-xs text-[#667085]">SR-{String(request.id).padStart(4, "0")} · {request.project_name || "Project not available"}</p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="max-w-[170px] truncate text-sm text-[#344054]">{request.target_department_name}</p>
                          <p className="mt-1 max-w-[170px] truncate text-xs text-[#98A2B3]">From {request.source_department_name || "Unspecified"}</p>
                        </td>
                        <td className="px-4 py-4"><PriorityPill priority={request.priority} /></td>
                        <td className="px-4 py-4"><StatusPill status={request.status} /></td>
                        <td className="px-5 py-4 text-sm text-[#475467]">{formatDate(request.requested_deadline)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-col gap-3 border-t border-[#EAECF0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[#667085]">Showing {filtered.length} of {requests.length} loaded requests</p>
                {hasMore && (
                  <button type="button" disabled={loadingMore} onClick={() => void loadRequests(skip, true)} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#D0D5DD] px-3 text-xs font-semibold text-[#344054] hover:bg-[#F9FAFB] disabled:opacity-60">
                    {loadingMore ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowDownToLine className="h-3.5 w-3.5" />}
                    Load more
                  </button>
                )}
              </div>
            </>
          )}
        </section>

        <aside className="min-w-0 rounded-2xl border border-[#EAECF0] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,.03)]">
          {selected ? (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div><p className="text-[11px] font-semibold uppercase tracking-[.08em] text-[#98A2B3]">Request details</p><h2 className="mt-2 text-lg font-semibold tracking-[-.025em] text-[#101828]">{selected.task_title || `Task #${selected.task_id}`}</h2><p className="mt-1 text-xs text-[#667085]">SR-{String(selected.id).padStart(4, "0")}</p></div>
                <button type="button" onClick={() => setSelected(null)} aria-label="Close request details" className="rounded-lg p-1.5 text-[#667085] hover:bg-[#F2F4F7]"><XCircle className="h-5 w-5" /></button>
              </div>
              <div className="flex flex-wrap gap-2"><StatusPill status={selected.status} /><PriorityPill priority={selected.priority} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#F9FAFB] p-3"><p className="text-[11px] text-[#98A2B3]">Project</p><p className="mt-1 text-sm font-medium text-[#344054]">{selected.project_name}</p></div>
                <div className="rounded-xl bg-[#F9FAFB] p-3"><p className="text-[11px] text-[#98A2B3]">Task ID</p><p className="mt-1 text-sm font-medium text-[#344054]">#{selected.task_id}</p></div>
              </div>
              <div className="space-y-3 border-t border-[#EAECF0] pt-4">
                <div><p className="text-xs text-[#98A2B3]">Requested by</p><p className="mt-1 text-sm font-medium text-[#344054]">{selected.requester_name}</p></div>
                <div><p className="text-xs text-[#98A2B3]">Source department</p><p className="mt-1 text-sm font-medium text-[#344054]">{selected.source_department_name || "Not specified"}</p></div>
                <div><p className="text-xs text-[#98A2B3]">Target department</p><p className="mt-1 text-sm font-medium text-[#344054]">{selected.target_department_name}</p></div>
                <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-[#98A2B3]" /><div><p className="text-xs text-[#98A2B3]">Requested deadline</p><p className="mt-0.5 text-sm font-medium text-[#344054]">{formatDate(selected.requested_deadline)}</p></div></div>
                <div><p className="text-xs text-[#98A2B3]">Required skills</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#475467]">{selected.required_skills || "No specific skills listed."}</p></div>
                <div><p className="text-xs text-[#98A2B3]">Request notes</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#475467]">{selected.request_notes || "No additional notes."}</p></div>
                {selected.review_comments && <div className="rounded-xl border border-[#EAECF0] p-3"><p className="text-xs font-semibold text-[#344054]">Review comments</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#667085]">{selected.review_comments}</p></div>}
              </div>
              <div className="border-t border-[#EAECF0] pt-4 text-xs text-[#98A2B3]">
                <p>Submitted {formatDateTime(selected.created_at)}</p>
                <p className="mt-1">Last updated {formatDateTime(selected.updated_at)}</p>
              </div>
              <p className="rounded-xl bg-[#F9FAFB] p-3 text-xs leading-5 text-[#667085]">Review, allocation and progress actions will be connected in the next Support Requests implementation milestones.</p>
            </div>
          ) : (
            <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
              <span className="rounded-2xl bg-[#F2F4F7] p-3 text-[#667085]"><FileText className="h-6 w-6" /></span>
              <h2 className="mt-4 text-sm font-semibold text-[#344054]">Request overview</h2>
              <p className="mt-1 max-w-xs text-xs leading-5 text-[#98A2B3]">Select a request from the register to inspect its details, department routing and review notes.</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
