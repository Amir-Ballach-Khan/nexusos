from __future__ import annotations
from datetime import date
from typing import Any
_TERMINAL_TASK_STATES = {"completed", "cancelled"}


def _risk_for_project(
    project: Project,
    tasks: list[Task],
    active_assignee_task_ids: set[int],
    blocked_task_ids: set[int],
    pending_review_task_ids: set[int],
    today: date,
) -> dict[str, Any]:
    active = [t for t in tasks if t.status not in _TERMINAL_TASK_STATES]
    overdue = [t for t in active if t.due_date and t.due_date < today]
    unassigned = [t for t in active if t.id not in active_assignee_task_ids]
    blocked = [t for t in active if t.id in blocked_task_ids]
    pending_review = [t for t in active if t.id in pending_review_task_ids]

    # Transparent rule score, intentionally not a probability.
    score_parts = {
        "overdue_tasks": min(35, len(overdue) * 12),
        "blocked_tasks": min(25, len(blocked) * 10),
        "unassigned_tasks": min(15, len(unassigned) * 5),
        "pending_reviews": min(15, len(pending_review) * 5),
        "deadline_pressure": 0,
    }
    days_to_due = (project.due_date - today).days if project.due_date else None
    if days_to_due is not None and active:
        if days_to_due < 0:
            score_parts["deadline_pressure"] = 10
        elif days_to_due <= 3:
            score_parts["deadline_pressure"] = 10
        elif days_to_due <= 7:
            score_parts["deadline_pressure"] = 6
        elif days_to_due <= 14:
            score_parts["deadline_pressure"] = 3

    score = min(100, sum(score_parts.values()))
    level = (
        "critical" if score >= 75 else
        "high" if score >= 50 else
        "moderate" if score >= 30 else "low"
    )
    evidence = []
    if overdue:
        evidence.append({"signal": "overdue_tasks", "count": len(overdue), "task_ids": [t.id for t in overdue]})
    if blocked:
        evidence.append({"signal": "blocked_tasks", "count": len(blocked), "task_ids": [t.id for t in blocked]})
    if unassigned:
        evidence.append({"signal": "unassigned_tasks", "count": len(unassigned), "task_ids": [t.id for t in unassigned]})
    if pending_review:
        evidence.append({"signal": "pending_reviews", "count": len(pending_review), "task_ids": [t.id for t in pending_review]})
    if days_to_due is not None:
        evidence.append({"signal": "project_deadline", "days_remaining": days_to_due})

    actions = []
    if overdue:
        actions.append("Review overdue tasks and confirm revised delivery dates.")
    if blocked:
        actions.append("Resolve task dependencies blocking active work.")
    if unassigned:
        actions.append("Assign accountable owners to unassigned active tasks.")
    if pending_review:
        actions.append("Review submitted work awaiting a decision.")
    if not actions:
        actions.append("Continue monitoring; no elevated rule-based signals were found.")

    return {
        "project_id": project.id,
        "project_name": project.name,
        "score": score,
        "classification": level,
        "score_type": "deterministic_rule_score_not_probability",
        "active_tasks": len(active),
        "overdue_tasks": len(overdue),
        "blocked_tasks": len(blocked),
        "unassigned_tasks": len(unassigned),
        "pending_reviews": len(pending_review),
        "days_to_deadline": days_to_due,
        "evidence": evidence,
        "recommended_actions": actions,
    }
