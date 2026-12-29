"""Evidence-backed operational intelligence for NexusOS.

All outputs are deterministic calculations over the authenticated user's
existing visibility scope. This module deliberately does not claim to make
statistical/ML predictions when the schema has no historical snapshots,
effort estimates, or capacity records.
"""
from __future__ import annotations

from datetime import date, datetime, timezone
import os
from statistics import median
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.services.intelligence_rules import _risk_for_project

from app.models import (
    DepartmentWorkRequest,
    Project,
    Task,
    TaskAssignee,
    TaskDependency,
    TaskSubmission,
    User,
)

_TERMINAL_TASK_STATES = {"completed", "cancelled"}
_TERMINAL_REQUEST_STATES = {"rejected", "cancelled", "fulfilled"}


def _age_days(start: datetime | None, now: datetime) -> float | None:
    if start is None:
        return None
    if start.tzinfo is None:
        start = start.replace(tzinfo=timezone.utc)
    if now.tzinfo is None:
        now = now.replace(tzinfo=timezone.utc)
    return max(0.0, (now - start).total_seconds() / 86400)




def get_intelligence_overview(
    db: Session,
    current_user: User,
    *,
    now: datetime | None = None,
) -> dict[str, Any]:
    """Build permission-scoped risk, workforce and bottleneck intelligence."""
    now = now or datetime.now(timezone.utc)
    today = now.date()
    role = current_user.role.name

    project_query = select(Project).options(selectinload(Project.tasks))
    if role == "Manager":
        project_query = project_query.where(Project.manager_id == current_user.id)
    elif role == "Employee":
        if current_user.department_id is None:
            project_query = project_query.where(Project.id == -1)
        else:
            project_query = project_query.where(Project.department_id == current_user.department_id)
    elif role != "Admin":
        raise ValueError("Unsupported user role.")
    projects = list(db.scalars(project_query.order_by(Project.id)).unique().all())
    project_ids = {p.id for p in projects}

    task_query = select(Task).where(Task.project_id.in_(project_ids)).options(
        selectinload(Task.assignees), selectinload(Task.submissions)
    )
    if role == "Employee":
        task_query = task_query.join(TaskAssignee, TaskAssignee.task_id == Task.id).where(
            TaskAssignee.user_id == current_user.id,
            TaskAssignee.status != "removed",
        )
    tasks = list(db.scalars(task_query.order_by(Task.id)).unique().all())
    task_ids = {t.id for t in tasks}

    active_assignments = [
        a for task in tasks for a in task.assignees
        if a.status != "removed"
    ]
    assigned_task_ids = {a.task_id for a in active_assignments}

    dependencies = list(db.scalars(select(TaskDependency).where(
        TaskDependency.task_id.in_(task_ids),
        TaskDependency.depends_on_task_id.in_(task_ids),
    )).all()) if task_ids else []
    task_by_id = {t.id: t for t in tasks}
    blocked_task_ids = {
        d.task_id for d in dependencies
        if d.depends_on_task_id in task_by_id
        and task_by_id[d.depends_on_task_id].status != "completed"
        and task_by_id[d.task_id].status not in _TERMINAL_TASK_STATES
    }

    pending_review_task_ids = set()
    for task in tasks:
        if task.status != "in_review":
            continue
        latest = max(task.submissions, key=lambda s: s.submitted_at, default=None)
        if latest is not None and not latest.approvals:
            pending_review_task_ids.add(task.id)

    # Employee visibility is restricted to own assigned tasks. Manager/Admin
    # visibility follows the existing analytics project scope.
    risks = [
        _risk_for_project(
            project,
            [t for t in tasks if t.project_id == project.id],
            assigned_task_ids,
            blocked_task_ids,
            pending_review_task_ids,
            today,
        )
        for project in projects
    ]
    risks.sort(key=lambda item: (-item["score"], item["project_name"].casefold()))

    # Workforce summaries are workload counts, never employee productivity scores.
    workforce: dict[int, dict[str, Any]] = {}
    for assignment in active_assignments:
        task = task_by_id.get(assignment.task_id)
        person = assignment.user
        if task is None or person is None or not person.is_active:
            continue
        entry = workforce.setdefault(person.id, {
            "user_id": person.id,
            "name": person.full_name,
            "department_id": person.department_id,
            "assigned_tasks": 0,
            "open_tasks": 0,
            "overdue_tasks": 0,
            "completed_tasks": 0,
            "priority_counts": {"low": 0, "medium": 0, "high": 0, "critical": 0},
        })
        entry["assigned_tasks"] += 1
        if task.status == "completed":
            entry["completed_tasks"] += 1
        elif task.status != "cancelled":
            entry["open_tasks"] += 1
            if task.due_date and task.due_date < today:
                entry["overdue_tasks"] += 1
        if task.priority in entry["priority_counts"]:
            entry["priority_counts"][task.priority] += 1
    workforce_rows = sorted(workforce.values(), key=lambda x: (-x["open_tasks"], x["name"].casefold()))
    if role == "Employee":
        workforce_rows = [x for x in workforce_rows if x["user_id"] == current_user.id]

    # Support workflow queues are only exposed to Admins and Managers.
    request_rows: list[DepartmentWorkRequest] = []
    if role in {"Admin", "Manager"} and task_ids:
        request_query = select(DepartmentWorkRequest).where(DepartmentWorkRequest.task_id.in_(task_ids))
        request_rows = list(db.scalars(request_query).all())

    bottlenecks = []
    for task in tasks:
        if task.id in pending_review_task_ids:
            submission = max(task.submissions, key=lambda s: s.submitted_at)
            bottlenecks.append({
                "type": "task_review", "record_id": task.id,
                "title": task.title, "status": "awaiting_review",
                "age_days": round(_age_days(submission.submitted_at, now) or 0, 1),
            })
    for request in request_rows:
        if request.status not in _TERMINAL_REQUEST_STATES:
            bottlenecks.append({
                "type": "department_work_request", "record_id": request.id,
                "title": request.request_notes or f"Department work request #{request.id}",
                "status": request.status,
                "age_days": round(_age_days(request.created_at, now) or 0, 1),
            })
    bottlenecks.sort(key=lambda x: (-x["age_days"], x["type"], x["record_id"]))
    ages = [item["age_days"] for item in bottlenecks]

    return {
        "generated_at": now.isoformat(),
        "scope": role.lower(),
        "data_quality": {
            "source": "live operational database records",
            "historical_snapshots_available": False,
            "task_effort_estimates_available": False,
            "employee_capacity_records_available": False,
        },
        "project_risk_radar": {
            "method": "explainable deterministic rules; not a probability",
            "projects_assessed": len(risks),
            "projects": risks,
        },
        "workforce_intelligence": {
            "method": "active task assignment and status counts; not a productivity rating",
            "people_in_scope": len(workforce_rows),
            "people": workforce_rows,
            "capacity_utilization": {"available": False, "reason": "No employee capacity or effort-estimate fields exist in the current data model."},
        },
        "bottleneck_detection": {
            "method": "current open workflow age; historical baseline unavailable",
            "open_records": len(bottlenecks),
            "average_age_days": round(sum(ages) / len(ages), 1) if ages else None,
            "median_age_days": round(median(ages), 1) if ages else None,
            "records": bottlenecks,
        },
        "forecasting_engine": {
            "status": "insufficient_historical_data",
            "forecast_available": False,
            "reason": "The current schema does not retain validated historical snapshots needed to evaluate forecasts.",
        },
        "what_if_simulator": {
            "status": "insufficient_effort_and_capacity_inputs",
            "simulation_available": False,
            "reason": "Task effort estimates and employee capacity are not stored; duration impacts cannot be calculated credibly.",
        },
        "ask_nexus_ai": {
            "status": "provider_configured" if os.getenv("NEXUS_AI_API_KEY") else "provider_not_configured",
            "llm_available": bool(os.getenv("NEXUS_AI_API_KEY")),
            "reason": None if os.getenv("NEXUS_AI_API_KEY") else "Set NEXUS_AI_API_KEY in backend/.env and restart FastAPI.",
        },
    }
