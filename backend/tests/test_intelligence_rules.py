from datetime import date
from types import SimpleNamespace

from app.services.intelligence_rules import _risk_for_project


def test_project_risk_score_is_deterministic_and_explainable():
    project = SimpleNamespace(id=7, name="Migration", due_date=date(2026, 12, 27))
    overdue = SimpleNamespace(id=11, status="todo", due_date=date(2026, 12, 20))
    result = _risk_for_project(
        project=project,
        tasks=[overdue],
        active_assignee_task_ids=set(),
        blocked_task_ids=set(),
        pending_review_task_ids=set(),
        today=date(2026, 12, 26),
    )
    assert result["score"] == 27
    assert result["classification"] == "low"
    assert result["score_type"] == "deterministic_rule_score_not_probability"
    assert {item["signal"] for item in result["evidence"]} == {
        "overdue_tasks", "unassigned_tasks", "project_deadline"
    }


def test_project_without_risk_signals_is_low_risk():
    project = SimpleNamespace(id=8, name="Stable", due_date=None)
    result = _risk_for_project(
        project=project,
        tasks=[],
        active_assignee_task_ids=set(),
        blocked_task_ids=set(),
        pending_review_task_ids=set(),
        today=date(2026, 12, 26),
    )
    assert result["score"] == 0
    assert result["classification"] == "low"
    assert result["recommended_actions"]
