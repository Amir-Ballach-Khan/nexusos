
"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  LoaderCircle,
  RefreshCw,
  Search,
  Target,
  X,
  History,
  MessageSquareText,
  CircleCheck,
  CircleX,
  Hourglass,
  Send,
  Save,
  Plus,
  ClipboardCheck,
  ThumbsUp,
  ThumbsDown,
  GitBranch,
  Trash2,
} from "lucide-react";

type TaskStatus =
  | "todo"
  | "in_progress"
  | "in_review"
  | "completed"
  | "cancelled";

type TaskPriority = "low" | "medium" | "high" | "critical";

interface Task {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  project_id: number;
  created_by: number;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

interface ProjectSummary {
  id: number;
  name: string;
  status: string;
}

interface CurrentUser {
  id: number;
  full_name: string;
  email: string;
  is_active: boolean;
  role: string;
}

interface Assignment {
  task_id: number;
  user_id: number;
  status: "assigned" | "in_progress" | "completed" | "removed";
  progress: number;
  assigned_at: string;
}

interface TaskAssignee {
  id: number;
  task_id: number;
  user_id: number;
  employee_name: string;
  employee_email: string;
  status: "assigned" | "in_progress" | "completed" | "removed";
  progress: number;
  assigned_at: string;
  ended_at: string | null;
}

interface EligibleEmployee {
  id: number;
  full_name: string;
  email: string;
  department_id: number;
  department_name: string;
}

interface SubmissionApproval {
  id: number;
  reviewer_id: number;
  reviewer_name: string;
  status: "approved" | "rejected";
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
  task?: {
    id: number;
    title: string;
    status: TaskStatus;
    priority: TaskPriority;
    project_id: number;
    project_name: string;
  };
  approval: SubmissionApproval | null;
}

interface TaskDependencyItem {
  id: number;
  task_id: number;
  depends_on_task_id: number;
  prerequisite_title: string;
  prerequisite_status: TaskStatus;
  is_satisfied: boolean;
  created_by: number;
  created_at: string;
}

interface TaskBlockerResponse {
  task_id: number;
  is_blocked: boolean;
  blocker_count: number;
  blockers: TaskDependencyItem[];
}
interface TaskHistory {
  id: number;
  task_id: number;
  actor_id: number | null;
  action: string;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  created_at: string | null;
}

type Filter = "all" | "overdue" | TaskStatus;

const statusLabels: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  in_review: "In review",
  completed: "Completed",
  cancelled: "Cancelled",
};

const priorityStyles: Record<TaskPriority, string> = {
  low: "bg-slate-100 text-slate-600",
  medium: "bg-blue-50 text-blue-700",
  high: "bg-amber-50 text-amber-700",
  critical: "bg-red-50 text-red-700",
};

const statusStyles: Record<TaskStatus, string> = {
  todo: "bg-slate-100 text-slate-600",
  in_progress: "bg-blue-50 text-blue-700",
  in_review: "bg-violet-50 text-violet-700",
  completed: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-red-50 text-red-700",
};

async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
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


function formatDate(value: string | null) {
  if (!value) return "No deadline";

  let date: Date;

  // Parse date-only values as local calendar dates.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    date = new Date(year, month - 1, day);
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) return "Invalid date";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatDateTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Invalid date";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function isOverdue(task: Task) {
  if (
    !task.due_date ||
    task.status === "completed" ||
    task.status === "cancelled"
  ) {
    return false;
  }

  // Compare calendar dates to avoid timezone shifts.
  const today = new Date();
  const todayKey = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  return task.due_date.slice(0, 10) < todayKey;
}


export function TasksWorkspace() {
  const searchParams = useSearchParams();
  const requestedTaskId = searchParams.get("task_id");

  const [tasks, setTasks] = useState<Task[]>([]);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [creatingTask, setCreatingTask] = useState(false);
  const [createTaskError, setCreateTaskError] = useState("");
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    priority: "medium" as TaskPriority,
    project_id: "",
    due_date: "",
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [editDueDate, setEditDueDate] = useState("");
  const [savingDueDate, setSavingDueDate] = useState(false);
  const [dueDateError, setDueDateError] = useState("");
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [assignmentLoading, setAssignmentLoading] = useState(false);
  const [taskAssignees, setTaskAssignees] = useState<TaskAssignee[]>([]);
  const [taskAssigneesLoading, setTaskAssigneesLoading] = useState(false);
  const [taskAssigneesError, setTaskAssigneesError] = useState("");
  const [removingAssigneeId, setRemovingAssigneeId] = useState<number | null>(null);
  const [eligibleEmployees, setEligibleEmployees] = useState<EligibleEmployee[]>([]);
  const [eligibleEmployeesLoading, setEligibleEmployeesLoading] = useState(false);
  const [eligibleEmployeesError, setEligibleEmployeesError] = useState("");
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<number[]>([]);
  const [assigningEmployees, setAssigningEmployees] = useState(false);
  const [progressValue, setProgressValue] = useState(0);
  const [savingProgress, setSavingProgress] = useState(false);

  const [taskDependencies, setTaskDependencies] = useState<TaskDependencyItem[]>([]);
  const [taskBlockers, setTaskBlockers] = useState<TaskBlockerResponse | null>(null);
  const [dependencyCandidates, setDependencyCandidates] = useState<Task[]>([]);
  const [selectedPrerequisiteId, setSelectedPrerequisiteId] = useState("");
  const [dependenciesLoading, setDependenciesLoading] = useState(false);
  const [dependencySaving, setDependencySaving] = useState(false);
  const [removingDependencyId, setRemovingDependencyId] = useState<number | null>(null);
  const [dependencyError, setDependencyError] = useState("");
  const [dependencySuccess, setDependencySuccess] = useState("");

  const [submissionNotes, setSubmissionNotes] = useState("");
  const [submittingWork, setSubmittingWork] = useState(false);

  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const [submissions, setSubmissions] = useState<TaskSubmission[]>([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);
  const [submissionsError, setSubmissionsError] = useState("");

  const [taskHistory, setTaskHistory] = useState<TaskHistory[]>([]);
  const [taskHistoryLoading, setTaskHistoryLoading] = useState(false);
  const [taskHistoryError, setTaskHistoryError] = useState("");

  const [reviewQueue, setReviewQueue] = useState<TaskSubmission[]>([]);
  const [reviewQueueLoading, setReviewQueueLoading] = useState(false);
  const [reviewQueueError, setReviewQueueError] = useState("");
  const [selectedReview, setSelectedReview] = useState<TaskSubmission | null>(null);
  const [reviewDetailLoading, setReviewDetailLoading] = useState(false);
  const [reviewComments, setReviewComments] = useState("");
  const [reviewDecision, setReviewDecision] = useState<"approved" | "rejected" | null>(null);
  const [savingReview, setSavingReview] = useState(false);
  const [reviewActionError, setReviewActionError] = useState("");
  const [reviewActionSuccess, setReviewActionSuccess] = useState("");

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [taskData, userData] = await Promise.all([
        apiRequest<Task[]>("/api/tasks"),
        apiRequest<CurrentUser>("/api/auth/me"),
      ]);

      setTasks(taskData);
      setUser(userData);

      if (userData.role === "Admin" || userData.role === "Manager") {
        setReviewQueueLoading(true);
        const [projectData, reviewData] = await Promise.all([
          apiRequest<ProjectSummary[]>("/api/projects?skip=0&limit=100"),
          apiRequest<TaskSubmission[]>("/api/tasks/review-queue"),
        ]);
        setProjects(projectData.filter((project) => project.status !== "archived"));
        setReviewQueue(reviewData);
        setReviewQueueError("");
      } else {
        setProjects([]);
        setReviewQueue([]);
      }

      setSelectedTask((current) => {
  // Preserve the currently selected task after workspace refresh.
  if (current) {
    return taskData.find((task) => task.id === current.id) ?? null;
  }

  // Open a task requested through the URL.
  const params = new URLSearchParams(window.location.search);
  const requestedTaskId = Number(params.get("task_id"));

  if (!Number.isInteger(requestedTaskId) || requestedTaskId <= 0) {
    return null;
  }

  return (
    taskData.find((task) => task.id === requestedTaskId) ?? null
  );
});
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load your tasks."
      );
    } finally {
      setLoading(false);
      setReviewQueueLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  // Open a task whenever the task_id query parameter changes. This supports
  // both direct links and client-side navigation from notifications.
  useEffect(() => {
    if (!requestedTaskId || tasks.length === 0) return;

    const taskId = Number(requestedTaskId);
    if (!Number.isSafeInteger(taskId) || taskId <= 0) return;

    const requestedTask = tasks.find((task) => task.id === taskId);
    if (requestedTask) {
      setSelectedTask(requestedTask);
    }
  }, [requestedTaskId, tasks]);

  const loadTaskDetails = useCallback(async (task: Task, role: string) => {
    setActionError("");
    setActionSuccess("");
    setAssignment(null);
    setTaskAssignees([]);
    setTaskAssigneesError("");
    setTaskAssigneesLoading(false);
    setEligibleEmployees([]);
    setEligibleEmployeesError("");
    setSelectedEmployeeIds([]);
    setSubmissions([]);
    setSubmissionsError("");
    setSubmissionNotes("");
    setTaskHistory([]);
    setTaskHistoryError("");
    setTaskHistoryLoading(false);
    setTaskDependencies([]);
    setTaskBlockers(null);
    setDependencyCandidates([]);
    setSelectedPrerequisiteId("");
    setDependencyError("");
    setDependencySuccess("");

    const isEmployee = role === "Employee";
    const canAssignEmployees = role === "Admin" || role === "Manager";
    setDependenciesLoading(true);

    if (isEmployee) {
      setAssignmentLoading(true);
    }

    if (canAssignEmployees) {
      setEligibleEmployeesLoading(true);
    }
    if (canAssignEmployees) {
      setTaskAssigneesLoading(true);
    }

    setSubmissionsLoading(true);
    setTaskHistoryLoading(true);
    const requests: Promise<void>[] = [];

    requests.push(
      Promise.all([
        apiRequest<TaskDependencyItem[]>(`/api/tasks/${task.id}/dependencies`),
        apiRequest<TaskBlockerResponse>(`/api/tasks/${task.id}/blockers`),
      ])
        .then(([dependencyData, blockerData]) => {
          setTaskDependencies(dependencyData);
          setTaskBlockers(blockerData);
        })
        .catch((err) => {
          setDependencyError(
            err instanceof Error ? err.message : "Unable to load task dependencies."
          );
        })
        .finally(() => setDependenciesLoading(false))
    );

    if (canAssignEmployees) {
      requests.push(
        apiRequest<Task[]>(
          `/api/tasks?project_id=${task.project_id}&skip=0&limit=100`
        )
          .then(setDependencyCandidates)
          .catch((err) => {
            setDependencyError(
              err instanceof Error ? err.message : "Unable to load project tasks for dependencies."
            );
          })
      );
    }

    if (canAssignEmployees) {
      requests.push(
        apiRequest<EligibleEmployee[]>(
          `/api/users/eligible-task-assignees?project_id=${task.project_id}`
        )
          .then(setEligibleEmployees)
          .catch((err) => {
            setEligibleEmployeesError(
              err instanceof Error
                ? err.message
                : "Unable to load eligible employees."
            );
          })
          .finally(() => setEligibleEmployeesLoading(false))
      );
    }

    if (canAssignEmployees) {
  requests.push(
    apiRequest<TaskAssignee[]>(`/api/tasks/${task.id}/assignments`)
      .then(setTaskAssignees)
      .catch((err) => {
        setTaskAssigneesError(
          err instanceof Error
            ? err.message
            : "Unable to load assigned employees."
        );
      })
      .finally(() => setTaskAssigneesLoading(false))
  );
}



    if (isEmployee) {
      requests.push(
        apiRequest<Assignment>(
          `/api/tasks/${task.id}/my-assignment`
        )
          .then((data) => {
            setAssignment(data);
            setProgressValue(data.progress);
          })
          .catch((err) => {
            setActionError(
              err instanceof Error
                ? err.message
                : "Unable to load assignment progress."
            );
          })
          .finally(() => setAssignmentLoading(false))
      );
    }

    requests.push(
      apiRequest<TaskSubmission[]>(
        `/api/tasks/${task.id}/submissions`
      )
        .then(setSubmissions)
        .catch((err) => {
          setSubmissionsError(
            err instanceof Error
              ? err.message
              : "Unable to load submission history."
          );
        })
        .finally(() => setSubmissionsLoading(false))
    );

    requests.push(
  apiRequest<TaskHistory[]>(
    `/api/tasks/${task.id}/history`
  )
    .then(setTaskHistory)
    .catch((err) => {
      setTaskHistoryError(
        err instanceof Error
          ? err.message
          : "Unable to load task activity history."
      );
    })
    .finally(() => setTaskHistoryLoading(false))
);

    await Promise.all(requests);
  }, []);

  useEffect(() => {
    if (!selectedTask || !user) {
      setAssignment(null);
      setSubmissions([]);
      return;
    }

    void loadTaskDetails(selectedTask, user.role);
  }, [selectedTask?.id, user?.role, loadTaskDetails]);

  useEffect(() => {
  setEditDueDate(selectedTask?.due_date?.slice(0, 10) ?? "");
  setDueDateError("");
  }, [selectedTask?.id, selectedTask?.due_date]);
  const counts = useMemo(() => {
    return {
      total: tasks.length,
      inProgress: tasks.filter((task) => task.status === "in_progress").length,
      inReview: tasks.filter((task) => task.status === "in_review").length,
      completed: tasks.filter((task) => task.status === "completed").length,
      overdue: tasks.filter(isOverdue).length,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tasks.filter((task) => {
      const matchesSearch =
        !query ||
        task.title.toLowerCase().includes(query) ||
        (task.description ?? "").toLowerCase().includes(query);

      const matchesFilter =
        filter === "all" ||
        (filter === "overdue"
          ? isOverdue(task)
          : task.status === filter);

      return matchesSearch && matchesFilter;
    });
  }, [tasks, search, filter]);

  const canEditProgress =
    user?.role === "Employee" &&
    assignment !== null &&
    assignment.status !== "completed" &&
    assignment.status !== "removed" &&
    selectedTask?.status !== "in_review" &&
    selectedTask?.status !== "completed" &&
    selectedTask?.status !== "cancelled";

  const canSubmitWork =
    user?.role === "Employee" &&
    assignment?.progress === 100 &&
    assignment.status === "completed" &&
    selectedTask !== null &&
    (selectedTask.status === "todo" ||
      selectedTask.status === "in_progress");

  async function handleSaveProgress() {
    if (!selectedTask || !assignment || !canEditProgress) return;

    setSavingProgress(true);
    setActionError("");
    setActionSuccess("");

    try {
      const updated = await apiRequest<Assignment>(
        `/api/tasks/${selectedTask.id}/progress`,
        {
          method: "PATCH",
          body: JSON.stringify({
            progress: progressValue,
          }),
        }
      );

      setAssignment(updated);
      setProgressValue(updated.progress);

      setActionSuccess("Your task progress has been updated.");

      await loadWorkspace();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to update progress."
      );
    } finally {
      setSavingProgress(false);
    }
  }


async function handleSubmitWork() {
  if (!selectedTask || !canSubmitWork) return;

  setSubmittingWork(true);
  setActionError("");
  setActionSuccess("");

  try {
    const submittedWork = await apiRequest<TaskSubmission>(
      `/api/tasks/${selectedTask.id}/submissions`,
      {
        method: "POST",
        body: JSON.stringify({
          submission_notes: submissionNotes.trim() || null,
        }),
      }
    );

    setActionSuccess(
      "Your work has been submitted successfully for manager review."
    );

    setSubmissionNotes("");

    // Immediately display the newly created submission.
    setSubmissions((current) => [
      submittedWork,
      ...current.filter((item) => item.id !== submittedWork.id),
    ]);

    // Refresh the task list and selected task status.
    await loadWorkspace();

    const refreshedTasks = await apiRequest<Task[]>("/api/tasks");

    const updatedTask = refreshedTasks.find(
      (task) => task.id === selectedTask.id
    );

    if (updatedTask) {
      setSelectedTask(updatedTask);
    }

    // Re-fetch authoritative submission history from the backend.
    const updatedSubmissions = await apiRequest<TaskSubmission[]>(
      `/api/tasks/${selectedTask.id}/submissions`
    );

    setSubmissions(updatedSubmissions);
    setSubmissionsError("");
  } catch (err) {
    setActionError(
      err instanceof Error ? err.message : "Unable to submit your work."
    );
  } finally {
    setSubmittingWork(false);
  }
}


  const canCreateTask = user?.role === "Admin" || user?.role === "Manager";
  async function handleSaveDueDate() {
  if (!selectedTask || !canCreateTask) return;

  setSavingDueDate(true);
  setDueDateError("");
  setActionError("");
  setActionSuccess("");

  try {
    const updatedTask = await apiRequest<Task>(
      `/api/tasks/${selectedTask.id}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          due_date: editDueDate || null,
        }),
      }
    );

    setSelectedTask(updatedTask);

    setTasks((current) =>
      current.map((task) =>
        task.id === updatedTask.id ? updatedTask : task
      )
    );

    setActionSuccess("Task due date updated successfully.");
  } catch (err) {
    setDueDateError(
      err instanceof Error
        ? err.message
        : "Unable to update the task due date."
    );
  } finally {
    setSavingDueDate(false);
  }
}
  const canManageDependencies =
    (user?.role === "Admin" || user?.role === "Manager") &&
    selectedTask !== null &&
    !["in_review", "completed", "cancelled"].includes(selectedTask.status);

  async function refreshTaskDependencies(taskId: number) {
    const [dependencyData, blockerData] = await Promise.all([
      apiRequest<TaskDependencyItem[]>(`/api/tasks/${taskId}/dependencies`),
      apiRequest<TaskBlockerResponse>(`/api/tasks/${taskId}/blockers`),
    ]);
    setTaskDependencies(dependencyData);
    setTaskBlockers(blockerData);
  }

  async function handleAddDependency() {
    if (!selectedTask || !canManageDependencies || !selectedPrerequisiteId) return;

    setDependencySaving(true);
    setDependencyError("");
    setDependencySuccess("");

    try {
      await apiRequest<TaskDependencyItem>(
        `/api/tasks/${selectedTask.id}/dependencies`,
        {
          method: "POST",
          body: JSON.stringify({
            depends_on_task_id: Number(selectedPrerequisiteId),
          }),
        }
      );
      await refreshTaskDependencies(selectedTask.id);
      setSelectedPrerequisiteId("");
      setDependencySuccess("Task dependency added successfully.");
    } catch (err) {
      setDependencyError(
        err instanceof Error ? err.message : "Unable to add this dependency."
      );
    } finally {
      setDependencySaving(false);
    }
  }

  async function handleRemoveDependency(prerequisiteId: number) {
    if (!selectedTask || !canManageDependencies) return;

    setRemovingDependencyId(prerequisiteId);
    setDependencyError("");
    setDependencySuccess("");

    try {
      await apiRequest<null>(
        `/api/tasks/${selectedTask.id}/dependencies/${prerequisiteId}`,
        { method: "DELETE" }
      );
      await refreshTaskDependencies(selectedTask.id);
      setDependencySuccess("Task dependency removed.");
    } catch (err) {
      setDependencyError(
        err instanceof Error ? err.message : "Unable to remove this dependency."
      );
    } finally {
      setRemovingDependencyId(null);
    }
  }

  async function handleAssignEmployees() {
    if (!selectedTask || !canCreateTask || selectedEmployeeIds.length === 0) return;

    setAssigningEmployees(true);
    setActionError("");
    setActionSuccess("");

    try {
      const createdAssignments = await apiRequest<Assignment[]>(
        `/api/tasks/${selectedTask.id}/assign`,
        {
          method: "POST",
          body: JSON.stringify({ employee_ids: selectedEmployeeIds }),
        }
      );

      const assignedCount = Array.isArray(createdAssignments)
        ? createdAssignments.length
        : selectedEmployeeIds.length;

      setSelectedEmployeeIds([]);

const updatedAssignments = await apiRequest<TaskAssignee[]>(
  `/api/tasks/${selectedTask.id}/assignments`
);

setTaskAssignees(updatedAssignments);

setActionSuccess(
  `${assignedCount} employee${assignedCount === 1 ? "" : "s"} assigned successfully.`
);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to assign employees."
      );
    } finally {
      setAssigningEmployees(false);
    }
  }


async function handleRemoveAssignee(assignmentId: number) {
  if (!selectedTask) return;

  setRemovingAssigneeId(assignmentId);
  setActionError("");
  setActionSuccess("");

  try {
    await apiRequest<TaskAssignee>(
      `/api/tasks/${selectedTask.id}/assignments/${assignmentId}`,
      { method: "DELETE" }
    );

    setTaskAssignees((current) =>
      current.filter((assignee) => assignee.id !== assignmentId)
    );

    setActionSuccess("Employee removed from the task successfully.");
  } catch (err) {
    setActionError(
      err instanceof Error
        ? err.message
        : "Unable to remove this employee."
    );
  } finally {
    setRemovingAssigneeId(null);
  }
}

  async function openReviewSubmission(submissionId: number) {
    const queueItem = reviewQueue.find((item) => item.id === submissionId);
    if (queueItem) setSelectedReview(queueItem);
    setReviewDetailLoading(true);
    setReviewActionError("");
    setReviewActionSuccess("");
    setReviewComments("");
    setReviewDecision(null);
    try {
      const detail = await apiRequest<TaskSubmission>(
        `/api/tasks/submissions/${submissionId}`
      );
      setSelectedReview(detail);
    } catch (err) {
      setReviewActionError(
        err instanceof Error ? err.message : "Unable to load submission details."
      );
    } finally {
      setReviewDetailLoading(false);
    }
  }

  async function handleReviewDecision() {
    if (!selectedReview || !reviewDecision || savingReview) return;
    if (reviewDecision === "rejected" && !reviewComments.trim()) {
      setReviewActionError("Please provide feedback when rejecting a submission.");
      return;
    }

    setSavingReview(true);
    setReviewActionError("");
    setReviewActionSuccess("");
    try {
      await apiRequest(`/api/tasks/submissions/${selectedReview.id}/review`, {
        method: "POST",
        body: JSON.stringify({
          status: reviewDecision,
          comments: reviewComments.trim() || null,
        }),
      });
      setReviewActionSuccess(
        reviewDecision === "approved"
          ? "Submission approved successfully."
          : "Submission rejected and returned for rework."
      );
      const [updatedDetail, updatedQueue] = await Promise.all([
        apiRequest<TaskSubmission>(`/api/tasks/submissions/${selectedReview.id}`),
        apiRequest<TaskSubmission[]>("/api/tasks/review-queue"),
      ]);
      setSelectedReview(updatedDetail);
      setReviewQueue(updatedQueue);
      setReviewDecision(null);
      await loadWorkspace();
    } catch (err) {
      setReviewActionError(
        err instanceof Error ? err.message : "Unable to save the review decision."
      );
    } finally {
      setSavingReview(false);
    }
  }

  async function handleCreateTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canCreateTask) return;

    setCreatingTask(true);
    setCreateTaskError("");

    try {
      await apiRequest<Task>("/api/tasks", {
        method: "POST",
        body: JSON.stringify({
          title: newTask.title.trim(),
          description: newTask.description.trim() || null,
          priority: newTask.priority,
          project_id: Number(newTask.project_id),
          due_date: newTask.due_date || null,
        }),
      });

      setShowCreateTask(false);
      setNewTask({
        title: "",
        description: "",
        priority: "medium",
        project_id: "",
        due_date: "",
      });
      await loadWorkspace();
    } catch (err) {
      setCreateTaskError(
        err instanceof Error ? err.message : "Unable to create this task."
      );
    } finally {
      setCreatingTask(false);
    }
  }

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-blue-600">
            Workspace / Tasks
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            My Tasks
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track your assigned work, deadlines and submissions.
          </p>
          {user && (
            <p className="mt-2 text-xs text-slate-400">
              Signed in as {user.full_name} · {user.role}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCreateTask && (
            <button
              type="button"
              onClick={() => {
                setCreateTaskError("");
                setShowCreateTask(true);
              }}
              disabled={projects.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Create task
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadWorkspace()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Unable to load Tasks</p>
            <p className="mt-1">{error}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          { label: "Total tasks", value: counts.total, icon: ClipboardList },
          { label: "In progress", value: counts.inProgress, icon: Clock3 },
          { label: "In review", value: counts.inReview, icon: Target },
          { label: "Completed", value: counts.completed, icon: CheckCircle2 },
          { label: "Overdue", value: counts.overdue, icon: CalendarDays },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                {item.label}
              </span>
              <item.icon className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {(user?.role === "Admin" || user?.role === "Manager") && (
        <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-4">
            <div>
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-blue-600" />
                <h2 className="font-semibold text-slate-900">Manager review queue</h2>
                <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">
                  {reviewQueue.length} pending
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Review employee submissions for projects you are authorized to manage.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadWorkspace()}
              disabled={loading || reviewQueueLoading}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Refresh queue
            </button>
          </div>
          <div className="p-4">
            {reviewQueueError && (
              <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{reviewQueueError}</div>
            )}
            {reviewQueueLoading ? (
              <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
                <LoaderCircle className="h-4 w-4 animate-spin" /> Loading pending submissions...
              </div>
            ) : reviewQueue.length === 0 ? (
              <div className="rounded-xl bg-slate-50 px-4 py-6 text-center">
                <ClipboardCheck className="mx-auto h-6 w-6 text-slate-400" />
                <p className="mt-2 text-sm font-medium text-slate-700">No submissions awaiting review</p>
                <p className="mt-1 text-xs text-slate-500">New employee submissions will appear here.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {reviewQueue.map((submission) => {
                  const taskTitle = tasks.find((task) => task.id === submission.task_id)?.title;
                  return (
                    <button
                      key={submission.id}
                      type="button"
                      onClick={() => void openReviewSubmission(submission.id)}
                      className={`flex w-full flex-col gap-2 rounded-xl border p-4 text-left transition hover:border-blue-300 hover:bg-blue-50/40 sm:flex-row sm:items-center sm:justify-between ${selectedReview?.id === submission.id ? "border-blue-300 bg-blue-50/40" : "border-slate-200"}`}
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-slate-900">{taskTitle || `Task #${submission.task_id}`}</span>
                        <span className="mt-1 block text-xs text-slate-500">
                          {submission.submitter?.full_name || `Employee #${submission.submitted_by}`} · Submission #{submission.submission_number}
                        </span>
                        <span className="mt-1 block text-[11px] text-slate-400">Submitted {formatDateTime(submission.submitted_at)}</span>
                      </span>
                      <span className="shrink-0 rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">Awaiting review</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {selectedReview && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]">
          <button type="button" aria-label="Close submission review" onClick={() => setSelectedReview(null)} className="absolute inset-0 cursor-default" />
          <section className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-blue-600">Submission review · #{selectedReview.id}</p>
                <h2 className="mt-1 text-xl font-semibold text-slate-900">{selectedReview.task?.title || `Task #${selectedReview.task_id}`}</h2>
                <p className="mt-1 text-sm text-slate-500">{selectedReview.submitter?.full_name || `Employee #${selectedReview.submitted_by}`} · Submission #{selectedReview.submission_number}</p>
              </div>
              <button type="button" onClick={() => setSelectedReview(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>

            {reviewDetailLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500"><LoaderCircle className="h-4 w-4 animate-spin" /> Loading submission...</div>
            ) : (
              <>
                <div className="mt-5 rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-semibold text-slate-500">EMPLOYEE SUBMISSION NOTES</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{selectedReview.submission_notes || "No submission notes provided."}</p>
                  <p className="mt-3 text-[11px] text-slate-400">Submitted {formatDateTime(selectedReview.submitted_at)}</p>
                </div>

                {selectedReview.approval ? (
                  <div className={`mt-4 rounded-xl border p-4 ${selectedReview.approval.status === "approved" ? "border-emerald-200 bg-emerald-50" : "border-red-200 bg-red-50"}`}>
                    <p className="text-sm font-semibold capitalize text-slate-800">Already {selectedReview.approval.status}</p>
                    <p className="mt-1 text-xs text-slate-600">{selectedReview.approval.comments || "No feedback provided."}</p>
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    <div>
                      <label htmlFor="manager-review-comments" className="mb-1.5 block text-xs font-semibold text-slate-700">Review feedback {reviewDecision === "rejected" ? <span className="text-red-600">(required for rejection)</span> : <span className="font-normal text-slate-400">(optional for approval)</span>}</label>
                      <textarea id="manager-review-comments" rows={4} maxLength={5000} value={reviewComments} onChange={(event) => setReviewComments(event.target.value)} placeholder="Provide clear feedback for the employee..." className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100" />
                    </div>
                    {reviewDecision && (
                      <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                        {reviewDecision === "approved" ? "Approving will mark the task as completed." : "Rejecting will return the employee assignment for rework and reset its progress."}
                      </div>
                    )}
                    {reviewActionError && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{reviewActionError}</div>}
                    {reviewActionSuccess && <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{reviewActionSuccess}</div>}
                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                      <button type="button" onClick={() => { setReviewDecision("rejected"); setReviewActionError(""); }} disabled={savingReview} className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"><ThumbsDown className="h-4 w-4" /> Reject for rework</button>
                      <button type="button" onClick={() => { setReviewDecision("approved"); setReviewActionError(""); }} disabled={savingReview} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"><ThumbsUp className="h-4 w-4" /> Approve submission</button>
                    </div>
                    {reviewDecision && (
                      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                        <button type="button" onClick={() => setReviewDecision(null)} disabled={savingReview} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel decision</button>
                        <button type="button" onClick={() => void handleReviewDecision()} disabled={savingReview || (reviewDecision === "rejected" && !reviewComments.trim())} className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40">{savingReview && <LoaderCircle className="h-4 w-4 animate-spin" />}{savingReview ? "Saving decision..." : `Confirm ${reviewDecision}`}</button>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Assigned work</h2>
            <p className="mt-1 text-xs text-slate-500">
              Tasks assigned to your account.
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search tasks..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto border-b border-slate-100 px-4 py-3">
          {(
            [
              "all",
              "overdue",
              "todo",
              "in_progress",
              "in_review",
              "completed",
              "cancelled",
            ] as Filter[]
          ).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                filter === value
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {value === "all"
                ? "All tasks"
                : value === "overdue"
                  ? "Overdue"
                  : statusLabels[value]}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-slate-500">
            <LoaderCircle className="h-5 w-5 animate-spin" />
            Loading tasks...
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="flex min-h-56 flex-col items-center justify-center px-6 text-center">
            <div className="rounded-2xl bg-slate-100 p-4">
              <ClipboardList className="h-7 w-7 text-slate-400" />
            </div>
            <h3 className="mt-4 font-semibold text-slate-800">
              {tasks.length === 0
                ? "No assigned tasks yet"
                : "No matching tasks"}
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              {tasks.length === 0
                ? "Tasks assigned to you will appear here."
                : "Try changing your search or selected status filter."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => setSelectedTask(task)}
                className={`flex w-full flex-col gap-3 p-4 text-left transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between ${
                  selectedTask?.id === task.id ? "bg-blue-50/50" : ""
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-slate-400">
                      TASK-{task.id}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyles[task.status]}`}
                    >
                      {statusLabels[task.status]}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${priorityStyles[task.priority]}`}
                    >
                      {task.priority}
                    </span>
                  </div>
                  <h3 className="mt-2 truncate text-sm font-semibold text-slate-900">
                    {task.title}
                  </h3>
                  <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                    {task.description || "No description provided."}
                  </p>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                  <div className="text-left sm:text-right">
                    <p className="text-[11px] text-slate-400">Due date</p>
                    <p
                      className={`mt-1 text-xs font-medium ${
                        isOverdue(task) ? "text-red-600" : "text-slate-700"
                      }`}
                    >
                      {formatDate(task.due_date)}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-blue-600">
                    View
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {showCreateTask && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]">
          <button
            type="button"
            aria-label="Close create task dialog"
            onClick={() => setShowCreateTask(false)}
            className="absolute inset-0 cursor-default"
          />
          <form
            onSubmit={handleCreateTask}
            className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-blue-600">Task management</p>
                <h2 className="mt-1 text-xl font-semibold text-slate-900">Create new task</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Create a task inside a project you are authorized to manage.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateTask(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {createTaskError && (
              <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{createTaskError}</p>
              </div>
            )}

            <div className="mt-6 space-y-4">
              <div>
                <label htmlFor="new-task-project" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Project <span className="text-red-500">*</span>
                </label>
                <select
                  id="new-task-project"
                  required
                  value={newTask.project_id}
                  onChange={(event) => setNewTask((current) => ({ ...current, project_id: event.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">Choose a project</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name} · #{project.id}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="new-task-title" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Task title <span className="text-red-500">*</span>
                </label>
                <input
                  id="new-task-title"
                  required
                  minLength={2}
                  maxLength={200}
                  value={newTask.title}
                  onChange={(event) => setNewTask((current) => ({ ...current, title: event.target.value }))}
                  placeholder="e.g. Build project reporting dashboard"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label htmlFor="new-task-description" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  id="new-task-description"
                  rows={4}
                  maxLength={5000}
                  value={newTask.description}
                  onChange={(event) => setNewTask((current) => ({ ...current, description: event.target.value }))}
                  placeholder="Describe the expected work and outcome..."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="new-task-priority" className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Priority
                  </label>
                  <select
                    id="new-task-priority"
                    value={newTask.priority}
                    onChange={(event) => setNewTask((current) => ({ ...current, priority: event.target.value as TaskPriority }))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="new-task-due-date" className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Due date
                  </label>
                  <input
                    id="new-task-due-date"
                    type="date"
                    value={newTask.due_date}
                    onChange={(event) => setNewTask((current) => ({ ...current, due_date: event.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowCreateTask(false)}
                disabled={creatingTask}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingTask || !newTask.project_id || newTask.title.trim().length < 2}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creatingTask && <LoaderCircle className="h-4 w-4 animate-spin" />}
                {creatingTask ? "Creating..." : "Create task"}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedTask && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/30 backdrop-blur-[2px]">
          <button
            type="button"
            aria-label="Close task details"
            onClick={() => setSelectedTask(null)}
            className="absolute inset-0 cursor-default"
          />

          <aside className="relative z-10 flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <p className="text-xs font-medium text-slate-400">
                  TASK-{selectedTask.id}
                </p>
                <h2 className="mt-1 text-lg font-semibold text-slate-900">
                  Task details
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTask(null)}
                className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 p-5">
              <div>
                <div className="flex flex-wrap gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[selectedTask.status]}`}
                  >
                    {statusLabels[selectedTask.status]}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${priorityStyles[selectedTask.priority]}`}
                  >
                    {selectedTask.priority} priority
                  </span>
                </div>

                <h3 className="mt-4 text-xl font-semibold text-slate-900">
                  {selectedTask.title}
                </h3>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                  {selectedTask.description || "No description provided."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Project ID</p>
                  <p className="mt-2 font-semibold text-slate-900">
                    {selectedTask.project_id}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Due date</p>

                  {canCreateTask ? (
                    <div className="mt-2 space-y-3">
                      <input
                        id="task-due-date"
                        type="date"
                        value={editDueDate}
                        onChange={(event) => {
                          setEditDueDate(event.target.value);
                          setDueDateError("");
                        }}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                      />

                      <button
                        type="button"
                        onClick={handleSaveDueDate}
                        disabled={
                          savingDueDate ||
                          editDueDate === (selectedTask.due_date?.slice(0, 10) ?? "")
                        }
                        className="w-full rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {savingDueDate ? "Saving..." : "Save due date"}
                      </button>

                      {dueDateError && (
                        <p className="text-xs text-red-600">{dueDateError}</p>
                      )}
                    </div>
                  ) : (
                    <p className="mt-2 font-semibold text-slate-900">
                      {formatDate(selectedTask.due_date)}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <h4 className="text-sm font-semibold text-slate-900">
                  Task information
                </h4>
                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Created by</span>
                    <span className="font-medium text-slate-800">
                      User #{selectedTask.created_by}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Created</span>
                    <span className="font-medium text-slate-800">
                      {formatDate(selectedTask.created_at)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Last updated</span>
                    <span className="font-medium text-slate-800">
                      {formatDate(selectedTask.updated_at)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Task dependencies and blockers */}
              <section className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <GitBranch className="h-4 w-4 text-blue-600" />
                      <h4 className="text-sm font-semibold text-slate-900">Dependencies & blockers</h4>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      Prerequisite tasks that must be completed before this task can proceed.
                    </p>
                  </div>
                  {taskBlockers?.is_blocked ? (
                    <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                      {taskBlockers.blocker_count} blocker{taskBlockers.blocker_count === 1 ? "" : "s"}
                    </span>
                  ) : taskDependencies.length > 0 ? (
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">Unblocked</span>
                  ) : null}
                </div>

                {dependenciesLoading ? (
                  <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
                    <LoaderCircle className="h-4 w-4 animate-spin" /> Loading dependencies...
                  </div>
                ) : dependencyError ? (
                  <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{dependencyError}</div>
                ) : taskDependencies.length === 0 ? (
                  <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                    No prerequisite tasks have been linked to this task.
                  </p>
                ) : (
                  <div className="mt-4 space-y-2">
                    {taskDependencies.map((dependency) => (
                      <div key={dependency.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-800">{dependency.prerequisite_title}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${dependency.is_satisfied ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                              {dependency.is_satisfied ? "Completed" : `Blocked · ${statusLabels[dependency.prerequisite_status]}`}
                            </span>
                            <span className="text-[10px] text-slate-400">Task #{dependency.depends_on_task_id}</span>
                          </div>
                        </div>
                        {canManageDependencies && (
                          <button
                            type="button"
                            onClick={() => void handleRemoveDependency(dependency.depends_on_task_id)}
                            disabled={removingDependencyId === dependency.depends_on_task_id}
                            aria-label={`Remove dependency ${dependency.prerequisite_title}`}
                            className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                          >
                            {removingDependencyId === dependency.depends_on_task_id ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {taskBlockers?.is_blocked && (
                  <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                    <p className="text-xs font-semibold text-amber-800">This task is blocked</p>
                    <p className="mt-1 text-xs leading-5 text-amber-700">
                      Complete {taskBlockers.blocker_count === 1 ? "the prerequisite" : "all prerequisites"} above before proceeding.
                    </p>
                  </div>
                )}

                {canManageDependencies && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <label htmlFor="task-prerequisite" className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Add prerequisite task
                    </label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <select
                        id="task-prerequisite"
                        value={selectedPrerequisiteId}
                        onChange={(event) => setSelectedPrerequisiteId(event.target.value)}
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                      >
                        <option value="">Select a task from this project</option>
                        {dependencyCandidates
                          .filter((candidate) => candidate.id !== selectedTask.id && !taskDependencies.some((dependency) => dependency.depends_on_task_id === candidate.id))
                          .map((candidate) => (
                            <option key={candidate.id} value={candidate.id}>
                              TASK-{candidate.id} · {candidate.title}
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => void handleAddDependency()}
                        disabled={dependencySaving || !selectedPrerequisiteId}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {dependencySaving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                        {dependencySaving ? "Adding..." : "Add dependency"}
                      </button>
                    </div>
                    {dependencyCandidates.filter((candidate) => candidate.id !== selectedTask.id && !taskDependencies.some((dependency) => dependency.depends_on_task_id === candidate.id)).length === 0 && (
                      <p className="mt-2 text-xs text-slate-500">No other eligible tasks are available in this project.</p>
                    )}
                    {selectedTask.status === "in_review" || selectedTask.status === "completed" || selectedTask.status === "cancelled" ? (
                      <p className="mt-2 text-xs text-slate-500">Dependencies cannot be changed while this task is {statusLabels[selectedTask.status].toLowerCase()}.</p>
                    ) : null}
                  </div>
                )}

                {dependencySuccess && (
                  <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">{dependencySuccess}</p>
                )}
              </section>

              {/* Admin / Manager assignment management */}
              {(user?.role === "Admin" || user?.role === "Manager") && (
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center gap-2">
                    <ClipboardList className="h-4 w-4 text-blue-600" />
                    <h4 className="text-sm font-semibold text-slate-900">
                      Assign employees
                    </h4>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Select active employees from the task project&apos;s department.
                  </p>

<div className="mt-4 border-t border-slate-100 pt-4">
  <div className="mb-3 flex items-center justify-between">
    <h5 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
      Currently assigned employees
    </h5>
    <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
      {taskAssignees.length}
    </span>
  </div>

  {taskAssigneesLoading ? (
    <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
      <LoaderCircle className="h-4 w-4 animate-spin" />
      Loading assignments...
    </div>
  ) : taskAssigneesError ? (
    <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">
      {taskAssigneesError}
    </div>
  ) : taskAssignees.length === 0 ? (
    <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
      No employees are currently assigned to this task.
    </p>
  ) : (
    <div className="space-y-2">
      {taskAssignees.map((assignee) => (
        <div
          key={assignee.id}
          className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
        >
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-800">
              {assignee.employee_name}
            </p>
            <p className="truncate text-xs text-slate-500">
              {assignee.employee_email}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">
                {assignee.status.replace("_", " ")}
              </span>
              <span className="text-[10px] text-slate-500">
                Progress: {assignee.progress}%
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleRemoveAssignee(assignee.id)}
            disabled={
              removingAssigneeId !== null ||
              selectedTask.status === "in_review" ||
              selectedTask.status === "completed"
            }
            className="shrink-0 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {removingAssigneeId === assignee.id ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              "Remove"
            )}
          </button>
        </div>
      ))}
    </div>
  )}
</div>


                  {eligibleEmployeesLoading ? (
                    <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                      Loading eligible employees...
                    </div>
                  ) : eligibleEmployeesError ? (
                    <div className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <p>{eligibleEmployeesError}</p>
                    </div>
                  ) : eligibleEmployees.length === 0 ? (
                    <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                      No eligible employees were found in this project&apos;s department.
                    </p>
                  ) : (
                    <>
                      <div className="mt-4 max-h-56 space-y-2 overflow-y-auto">
                        {eligibleEmployees
                          .filter(
                           (employee) =>
                            !taskAssignees.some(
                             (assignee) => assignee.user_id === employee.id
                            )
                          )
                          .map((employee) => {
                          const checked = selectedEmployeeIds.includes(employee.id);

                          return (
                            <label
                              key={employee.id}
                              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                                checked
                                  ? "border-blue-300 bg-blue-50"
                                  : "border-slate-200 hover:bg-slate-50"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(event) =>
                                  setSelectedEmployeeIds((current) =>
                                    event.target.checked
                                      ? [...current, employee.id]
                                      : current.filter((id) => id !== employee.id)
                                  )
                                }
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-blue-600"
                              />
                              <span className="min-w-0">
                                <span className="block text-sm font-medium text-slate-800">
                                  {employee.full_name}
                                </span>
                                <span className="mt-0.5 block truncate text-xs text-slate-500">
                                  {employee.email}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleAssignEmployees()}
                        disabled={assigningEmployees || selectedEmployeeIds.length === 0}
                        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {assigningEmployees && (
                          <LoaderCircle className="h-4 w-4 animate-spin" />
                        )}
                        {assigningEmployees
                          ? "Assigning..."
                          : `Assign ${selectedEmployeeIds.length || ""} selected employee${selectedEmployeeIds.length === 1 ? "" : "s"}`}
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* Employee assignment progress */}
              {user?.role === "Employee" && (
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Target className="h-4 w-4 text-blue-600" />
                        <h4 className="text-sm font-semibold text-slate-900">
                          My progress
                        </h4>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Your individual task assignment progress.
                      </p>
                    </div>

                    {assignment && (
                      <span className="text-xl font-bold tabular-nums text-slate-900">
                        {assignment.progress}%
                      </span>
                    )}
                  </div>

                  {assignmentLoading ? (
                    <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                      Loading assignment...
                    </div>
                  ) : assignment ? (
                    <>
                      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-blue-600 transition-all duration-500"
                          style={{ width: `${assignment.progress}%` }}
                        />
                      </div>

                      <div className="mt-2 flex justify-between text-[11px] text-slate-400">
                        <span>Assignment status</span>
                        <span className="font-medium capitalize text-slate-600">
                          {assignment.status.replace("_", " ")}
                        </span>
                      </div>

                      {canEditProgress && (
                        <div className="mt-5 space-y-4">
                          <div>
                            <div className="flex items-center justify-between">
                              <label
                                htmlFor="task-progress"
                                className="text-xs font-medium text-slate-700"
                              >
                                Update progress
                              </label>
                              <span className="text-sm font-semibold text-blue-700">
                                {progressValue}%
                              </span>
                            </div>

                            <input
                              id="task-progress"
                              type="range"
                              min="0"
                              max="100"
                              step="5"
                              value={progressValue}
                              onChange={(event) =>
                                setProgressValue(Number(event.target.value))
                              }
                              className="mt-3 w-full cursor-pointer accent-blue-600"
                            />

                            <div className="flex justify-between text-[10px] text-slate-400">
                              <span>0%</span>
                              <span>25%</span>
                              <span>50%</span>
                              <span>75%</span>
                              <span>100%</span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleSaveProgress()}
                            disabled={
                              savingProgress ||
                              progressValue === assignment.progress
                            }
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {savingProgress ? (
                              <LoaderCircle className="h-4 w-4 animate-spin" />
                            ) : (
                              <Save className="h-4 w-4" />
                            )}
                            {savingProgress ? "Saving..." : "Save progress"}
                          </button>
                        </div>
                      )}

                      {assignment.status === "completed" &&
                        selectedTask.status !== "completed" &&
                        selectedTask.status !== "in_review" && (
                          <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">
                            Your assignment is 100% complete. You can submit
                            your work for manager review below.
                          </div>
                        )}

                      {selectedTask.status === "in_review" && (
                        <div className="mt-4 rounded-lg bg-violet-50 p-3 text-xs text-violet-800">
                          Your work is awaiting manager review. Progress
                          editing is temporarily unavailable.
                        </div>
                      )}

                      {selectedTask.status === "completed" && (
                        <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">
                          This task has been approved and completed.
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="mt-4 text-sm text-slate-500">
                      Assignment information is unavailable.
                    </p>
                  )}
                </div>
              )}

              {/* Work submission */}
              {user?.role === "Employee" && (
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center gap-2">
                    <Send className="h-4 w-4 text-blue-600" />
                    <h4 className="text-sm font-semibold text-slate-900">
                      Submit completed work
                    </h4>
                  </div>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Submit your completed assignment to your project manager
                    for review.
                  </p>

                  {canSubmitWork ? (
                    <div className="mt-4 space-y-3">
                      <label
                        htmlFor="submission-notes"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Submission notes
                      </label>

                      <textarea
                        id="submission-notes"
                        rows={4}
                        maxLength={5000}
                        value={submissionNotes}
                        onChange={(event) =>
                          setSubmissionNotes(event.target.value)
                        }
                        placeholder="Describe the work completed, tests performed, and any relevant details..."
                        className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                      />

                      <p className="text-right text-[10px] text-slate-400">
                        {submissionNotes.length}/5000 characters
                      </p>

                      <button
                        type="button"
                        onClick={() => void handleSubmitWork()}
                        disabled={submittingWork}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {submittingWork ? (
                          <LoaderCircle className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                        {submittingWork
                          ? "Submitting..."
                          : "Submit for manager review"}
                      </button>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                      {selectedTask.status === "completed"
                        ? "This task has already been approved."
                        : selectedTask.status === "in_review"
                          ? "Your submission is currently awaiting manager review."
                          : assignment?.progress !== 100
                            ? "Complete your assignment and reach 100% progress before submitting."
                            : "Submission is currently unavailable for this assignment."}
                    </div>
                  )}
                </div>
              )}

              {/* Action feedback */}
              {actionError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{actionError}</p>
                </div>
              )}

              {actionSuccess && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{actionSuccess}</p>
                </div>
              )}

              {/* Submission history */}
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <History className="h-4 w-4 text-blue-600" />
                      <h4 className="text-sm font-semibold text-slate-900">
                        Submission history
                      </h4>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Work submissions and manager decisions.
                    </p>
                  </div>

                  {!submissionsLoading && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                      {submissions.length}
                    </span>
                  )}
                </div>

                {submissionsLoading ? (
                  <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                    Loading submission history...
                  </div>
                ) : submissionsError ? (
                  <div className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>{submissionsError}</p>
                  </div>
                ) : submissions.length === 0 ? (
                  <div className="mt-4 rounded-lg bg-slate-50 px-4 py-6 text-center">
                    <History className="mx-auto h-6 w-6 text-slate-400" />
                    <p className="mt-2 text-sm font-medium text-slate-700">
                      No submissions yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Your submitted work will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    {submissions.map((submission, index) => (
                      <div key={submission.id} className="relative">
                        {index !== submissions.length - 1 && (
                          <div className="absolute bottom-0 left-[15px] top-9 w-px bg-slate-200" />
                        )}

                        <div className="relative flex items-start gap-3">
                          <div
                            className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                              submission.approval?.status === "approved"
                                ? "bg-emerald-100 text-emerald-700"
                                : submission.approval?.status === "rejected"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-violet-100 text-violet-700"
                            }`}
                          >
                            {submission.approval?.status === "approved" ? (
                              <CircleCheck className="h-4 w-4" />
                            ) : submission.approval?.status === "rejected" ? (
                              <CircleX className="h-4 w-4" />
                            ) : (
                              <Hourglass className="h-4 w-4" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1 pb-5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-semibold text-slate-900">
                                Submission #{submission.submission_number}
                              </p>

                              {submission.approval ? (
                                <span
                                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${
                                    submission.approval.status === "approved"
                                      ? "bg-emerald-50 text-emerald-700"
                                      : "bg-red-50 text-red-700"
                                  }`}
                                >
                                  {submission.approval.status}
                                </span>
                              ) : (
                                <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-semibold text-violet-700">
                                  Awaiting review
                                </span>
                              )}
                            </div>

                            <p className="mt-1 text-[11px] text-slate-400">
                              Submitted{" "}
                              {formatDateTime(submission.submitted_at)}
                            </p>

                            {submission.submission_notes && (
                              <div className="mt-3 rounded-lg bg-slate-50 p-3">
                                <p className="text-xs font-medium text-slate-600">
                                  Submission notes
                                </p>
                                <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-600">
                                  {submission.submission_notes}
                                </p>
                              </div>
                            )}

                            {submission.approval && (
                              <div
                                className={`mt-3 rounded-lg border p-3 ${
                                  submission.approval.status === "approved"
                                    ? "border-emerald-100 bg-emerald-50/60"
                                    : "border-red-100 bg-red-50/60"
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <MessageSquareText className="h-3.5 w-3.5 text-slate-500" />
                                  <p className="text-xs font-semibold text-slate-700">
                                    Manager feedback
                                  </p>
                                </div>

                                <p className="mt-2 text-xs font-medium text-slate-700">
                                  {submission.approval.reviewer_name}
                                </p>

                                {submission.approval.comments ? (
                                  <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-600">
                                    {submission.approval.comments}
                                  </p>
                                ) : (
                                  <p className="mt-1 text-xs text-slate-500">
                                    No comments provided.
                                  </p>
                                )}

                                <p className="mt-2 text-[10px] text-slate-400">
                                  Decision:{" "}
                                  {formatDateTime(
                                    submission.approval.decision_at
                                  )}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Task activity timeline */}
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <History className="h-4 w-4 text-blue-600" />
                      <h4 className="text-sm font-semibold text-slate-900">
                        Activity timeline
                      </h4>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Recorded changes and actions on this task.
                    </p>
                  </div>

                  {!taskHistoryLoading && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                      {taskHistory.length}
                    </span>
                  )}
                </div>

                {taskHistoryLoading ? (
                  <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                    Loading activity...
                  </div>
                ) : taskHistoryError ? (
                  <div className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>{taskHistoryError}</p>
                  </div>
                ) : taskHistory.length === 0 ? (
                  <div className="mt-4 rounded-lg bg-slate-50 px-4 py-6 text-center">
                    <History className="mx-auto h-6 w-6 text-slate-400" />
                    <p className="mt-2 text-sm font-medium text-slate-700">
                      No activity recorded yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Task changes will appear here when recorded.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    {taskHistory.map((entry, index) => {
                      const before = entry.before_data ?? {};
                      const after = entry.after_data ?? {};
                      const fields = Array.from(
                        new Set([...Object.keys(before), ...Object.keys(after)]),
                      );
                      const formatHistoryValue = (value: unknown) => {
                        if (value === null || value === undefined || value === "") return "Not set";
                        if (typeof value === "boolean") return value ? "Yes" : "No";
                        if (typeof value === "object") return JSON.stringify(value);
                        return String(value).replace(/_/g, " ");
                      };

                      return (
                        <div key={entry.id} className="relative">
                          {index !== taskHistory.length - 1 && (
                            <div className="absolute bottom-0 left-[15px] top-9 w-px bg-slate-200" />
                          )}

                          <div className="relative flex items-start gap-3">
                            <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-blue-100 bg-blue-50 text-blue-600">
                              <History className="h-4 w-4" />
                            </div>

                            <div className="min-w-0 flex-1 pb-5">
                              <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <p className="break-words text-sm font-semibold capitalize text-slate-900">
                                    {entry.action.replace(/[._-]/g, " ")}
                                  </p>
                                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                                    #{entry.id}
                                  </span>
                                </div>

                                <p className="mt-1 text-[11px] text-slate-400">
                                  {entry.actor_id !== null ? `User #${entry.actor_id}` : "System"}
                                  {" · "}
                                  {entry.created_at ? formatDateTime(entry.created_at) : "Date unavailable"}
                                </p>

                                {fields.length > 0 && (
                                  <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-100 bg-slate-50/70">
                                    {fields.map((field) => {
                                      const hasBefore = Object.prototype.hasOwnProperty.call(before, field);
                                      const hasAfter = Object.prototype.hasOwnProperty.call(after, field);
                                      const oldValue = before[field];
                                      const newValue = after[field];
                                      const changed = hasBefore && hasAfter && JSON.stringify(oldValue) !== JSON.stringify(newValue);

                                      return (
                                        <div key={field} className="grid gap-1 px-3 py-2 sm:grid-cols-[minmax(105px,0.8fr)_minmax(0,1.7fr)] sm:items-center">
                                          <span className="text-xs font-medium capitalize text-slate-600">
                                            {field.replace(/[_-]/g, " ")}
                                          </span>
                                          <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
                                            {hasBefore && (
                                              <span className={`break-words ${changed ? "text-slate-500 line-through decoration-slate-300" : "text-slate-600"}`}>
                                                {formatHistoryValue(oldValue)}
                                              </span>
                                            )}
                                            {hasBefore && hasAfter && changed && (
                                              <span className="text-slate-400">→</span>
                                            )}
                                            {hasAfter && (
                                              <span className={`break-words rounded-md px-2 py-1 font-medium ${changed || !hasBefore ? "bg-emerald-50 text-emerald-700" : "text-slate-600"}`}>
                                                {formatHistoryValue(newValue)}
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
