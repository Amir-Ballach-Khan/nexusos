"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  FileText,
  LoaderCircle,
  MessageSquareText,
  RefreshCw,
  Search,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import { toast } from "sonner";

type ReviewStatus = "approved" | "rejected";

interface SubmissionApproval {
  id: number;
  reviewer_id: number;
  reviewer_name: string;
  status: ReviewStatus;
  comments: string | null;
  decision_at: string;
}

interface TaskSubmission {
  id: number;
  task_id: number;
  submitted_by: number;
  submission_number: number;
  submission_notes: string | null;
  submitted_at: string;
  submitter: {
    id: number;
    full_name: string;
    email: string;
  };
  task: {
    id: number;
    title: string;
    status: string;
    priority: string;
    project_id: number;
    project_name: string;
  };
  approval: SubmissionApproval | null;
}

type Decision = "approve" | "reject";

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
    cache: "no-store",
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      data?.detail || data?.message || `Request failed (${response.status})`
    );
  }
  return data as T;
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function priorityClass(priority: string) {
  switch (priority.toLowerCase()) {
    case "critical":
      return "bg-rose-50 text-rose-700";
    case "high":
      return "bg-amber-50 text-amber-700";
    case "medium":
      return "bg-blue-50 text-blue-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

export function ApprovalsWorkspace() {
  const [items, setItems] = useState<TaskSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<TaskSubmission | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [comments, setComments] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadQueue = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const data = await apiRequest<TaskSubmission[]>("/api/tasks/review-queue");
      setItems(Array.isArray(data) ? data : []);
      setSelected((current) => {
        if (!current) return null;
        return data.find((item) => item.id === current.id) ?? null;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load the approval queue."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter((item) =>
      [
        item.task.title,
        item.task.project_name,
        item.submitter.full_name,
        item.submitter.email,
        `#${item.task_id}`,
        `#${item.id}`,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [items, search]);

  const closeDecision = () => {
    if (submitting) return;
    setDecision(null);
    setComments("");
  };

  const submitDecision = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || !decision || submitting) return;

    const normalizedComments = comments.trim();
    if (decision === "reject" && !normalizedComments) {
      toast.error("Feedback is required when rejecting a submission.");
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest(`/api/tasks/submissions/${selected.id}/review`, {
        method: "POST",
        body: JSON.stringify({
          status: decision === "approve" ? "approved" : "rejected",
          comments: normalizedComments || null,
        }),
      });

      toast.success(
        decision === "approve"
          ? "Task submission approved."
          : "Task submission rejected and returned for rework."
      );
      setItems((current) => current.filter((item) => item.id !== selected.id));
      setSelected(null);
      setDecision(null);
      setComments("");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to save the review decision."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#526dff]">
            Decision center
          </p>
          <h1 className="mt-2 text-[32px] font-semibold tracking-[-.055em] text-[#101828] sm:text-[38px]">
            Approvals
          </h1>
          <p className="mt-2 max-w-2xl text-[12px] leading-6 text-slate-500">
            Review completed task submissions, provide a clear decision, and keep delivery moving.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadQueue(true)}
          disabled={loading || refreshing}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
        >
          {refreshing ? (
            <LoaderCircle size={14} className="animate-spin" />
          ) : (
            <RefreshCw size={14} />
          )}
          Refresh queue
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[9px] font-bold uppercase tracking-[.13em] text-slate-400">
            Awaiting decision
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{items.length}</p>
          <p className="mt-1 text-[10px] text-slate-400">Pending task submissions</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[9px] font-bold uppercase tracking-[.13em] text-slate-400">
            Critical priority
          </p>
          <p className="mt-2 text-2xl font-semibold text-rose-600">
            {items.filter((item) => item.task.priority === "critical").length}
          </p>
          <p className="mt-1 text-[10px] text-slate-400">Require close attention</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[9px] font-bold uppercase tracking-[.13em] text-slate-400">
            Projects represented
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {new Set(items.map((item) => item.task.project_id)).size}
          </p>
          <p className="mt-1 text-[10px] text-slate-400">With pending submissions</p>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Review queue</h2>
            <p className="mt-1 text-[10px] text-slate-400">
              Select a submission to inspect its context and decide.
            </p>
          </div>
          <label className="flex h-9 w-full items-center gap-2 rounded-lg border border-slate-200 px-3 sm:w-64">
            <Search size={13} className="shrink-0 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search task, project or employee..."
              className="w-full bg-transparent text-[10px] outline-none placeholder:text-slate-400"
            />
          </label>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 p-14 text-xs text-slate-500">
            <LoaderCircle size={16} className="animate-spin" />
            Loading review queue...
          </div>
        ) : error ? (
          <div className="m-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Unable to load approvals</p>
              <p className="mt-1 leading-5">{error}</p>
              <button
                type="button"
                onClick={() => void loadQueue()}
                className="mt-3 font-semibold underline underline-offset-2"
              >
                Try again
              </button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <ShieldCheck size={22} />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-800">
              {items.length === 0 ? "You're all caught up" : "No matching submissions"}
            </h3>
            <p className="mt-1 max-w-sm text-[11px] leading-5 text-slate-400">
              {items.length === 0
                ? "There are no pending task submissions in your review queue."
                : "Try another search term to find a submission."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => {
                  setSelected(item);
                  setDecision(null);
                  setComments("");
                }}
                className={`flex w-full flex-col gap-3 px-4 py-4 text-left transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
                  selected?.id === item.id ? "bg-[#f7f8ff]" : ""
                }`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <FileText size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold text-slate-800">
                      {item.task.title}
                    </p>
                    <p className="mt-1 truncate text-[10px] text-slate-500">
                      {item.task.project_name} · Submitted by {item.submitter.full_name}
                    </p>
                    <p className="mt-1 text-[9px] text-slate-400">
                      Submission #{item.submission_number} · Task #{item.task_id} · {formatDateTime(item.submitted_at)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3 pl-12 sm:pl-0">
                  <span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold capitalize ${priorityClass(item.task.priority)}`}>
                    {item.task.priority}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#526dff]">
                    Review <span aria-hidden="true">→</span>
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {selected && (
        <div
          className="fixed inset-0 z-[70] flex justify-end bg-slate-950/35 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !submitting) {
              setSelected(null);
              setDecision(null);
              setComments("");
            }
          }}
        >
          <aside className="h-full w-full max-w-[520px] overflow-y-auto bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#526dff]">
                Submission review
              </p>
              <button
                type="button"
                aria-label="Close submission details"
                onClick={() => {
                  if (!submitting) {
                    setSelected(null);
                    setDecision(null);
                    setComments("");
                  }
                }}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={17} />
              </button>
            </div>

            <p className="mt-7 text-[10px] font-mono text-slate-400">
              TASK #{selected.task_id} · SUBMISSION #{selected.submission_number}
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">
              {selected.task.title}
            </h2>
            <p className="mt-2 text-[11px] text-slate-500">
              {selected.task.project_name}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[9px] uppercase tracking-wider text-slate-400">Submitted by</p>
                <p className="mt-1 text-[11px] font-semibold text-slate-800">{selected.submitter.full_name}</p>
                <p className="mt-1 break-all text-[9px] text-slate-400">{selected.submitter.email}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[9px] uppercase tracking-wider text-slate-400">Submitted</p>
                <p className="mt-1 text-[11px] font-semibold text-slate-800">{formatDateTime(selected.submitted_at)}</p>
                <span className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[9px] font-semibold capitalize ${priorityClass(selected.task.priority)}`}>
                  {selected.task.priority} priority
                </span>
              </div>
            </div>

            <div className="mt-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                <MessageSquareText size={14} className="text-slate-400" />
                Employee submission notes
              </div>
              <div className="mt-2 whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-4 text-[11px] leading-6 text-slate-600">
                {selected.submission_notes?.trim() || "No additional submission notes were provided."}
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[10px] leading-5 text-amber-800">
              <Clock3 size={15} className="shrink-0" />
              Approving completes the task. Rejecting returns the assignment to the employee for rework.
            </div>

            {!decision ? (
              <div className="mt-7 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDecision("reject")}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white text-[11px] font-semibold text-rose-700 transition hover:bg-rose-50"
                >
                  <ThumbsDown size={14} />
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => setDecision("approve")}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
                >
                  <ThumbsUp size={14} />
                  Approve
                </button>
              </div>
            ) : (
              <form onSubmit={submitDecision} className="mt-7 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-900">
                    {decision === "approve" ? "Confirm approval" : "Provide rejection feedback"}
                  </h3>
                  <button
                    type="button"
                    onClick={closeDecision}
                    disabled={submitting}
                    className="text-[10px] font-semibold text-slate-400 hover:text-slate-700 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
                {decision === "reject" && (
                  <label className="block">
                    <span className="mb-2 block text-[10px] font-semibold text-slate-600">
                      Feedback for employee <span className="text-rose-600">*</span>
                    </span>
                    <textarea
                      value={comments}
                      onChange={(event) => setComments(event.target.value)}
                      required
                      maxLength={5000}
                      rows={5}
                      placeholder="Explain what needs to be corrected before resubmission..."
                      className="w-full resize-y rounded-xl border border-slate-200 px-3 py-3 text-[11px] leading-5 outline-none transition focus:border-[#526dff] focus:ring-2 focus:ring-[#526dff]/10"
                    />
                    <span className="mt-1 block text-right text-[9px] text-slate-400">
                      {comments.length}/5000
                    </span>
                  </label>
                )}
                {decision === "approve" && (
                  <p className="rounded-xl bg-emerald-50 p-3 text-[10px] leading-5 text-emerald-800">
                    This records an approved decision and marks the task completed.
                  </p>
                )}
                <button
                  type="submit"
                  disabled={submitting || (decision === "reject" && !comments.trim())}
                  className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[11px] font-semibold text-white disabled:opacity-50 ${
                    decision === "approve"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-rose-600 hover:bg-rose-700"
                  }`}
                >
                  {submitting && <LoaderCircle size={14} className="animate-spin" />}
                  {submitting
                    ? "Saving decision..."
                    : decision === "approve"
                      ? "Confirm approval"
                      : "Confirm rejection"}
                </button>
              </form>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
