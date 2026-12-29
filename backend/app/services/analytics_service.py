
from datetime import date

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import (
    Approval,
    Project,
    Task,
    TaskAssignee,
    TaskSubmission,
    User,
)


def get_dashboard_analytics(
    db: Session,
    current_user: User,
) -> dict:
    """
    Return dashboard analytics scoped to the authenticated user's
    existing project and task visibility rules.
    """

    role = current_user.role.name

    # ---------------------------------------------------------
    # 1. Determine visible projects
    # ---------------------------------------------------------

    project_query = select(Project.id)

    if role == "Manager":
        project_query = project_query.where(
            Project.manager_id == current_user.id
        )

    elif role == "Employee":
        if current_user.department_id is None:
            project_query = project_query.where(
                Project.id == -1
            )
        else:
            project_query = project_query.where(
                Project.department_id == current_user.department_id
            )

    elif role != "Admin":
        raise ValueError("Unsupported user role.")

    visible_project_ids = project_query.subquery()

    # ---------------------------------------------------------
    # 2. Project status metrics
    # ---------------------------------------------------------

    project_status_rows = db.execute(
        select(
            Project.status,
            func.count(Project.id),
        )
        .where(Project.id.in_(select(visible_project_ids.c.id)))
        .group_by(Project.status)
    ).all()

    project_status = {
        status: count
        for status, count in project_status_rows
    }

    total_projects = sum(project_status.values())

    active_projects = (
        project_status.get("planned", 0)
        + project_status.get("active", 0)
    )

    # ---------------------------------------------------------
    # 3. Determine visible tasks
    # ---------------------------------------------------------

    task_query = (
        select(Task.id)
        .join(Project, Project.id == Task.project_id)
        .where(
            Project.id.in_(select(visible_project_ids.c.id))
        )
    )

    if role == "Employee":
        task_query = (
            task_query
            .join(
                TaskAssignee,
                TaskAssignee.task_id == Task.id,
            )
            .where(
                TaskAssignee.user_id == current_user.id,
                TaskAssignee.status != "removed",
            )
        )

    visible_task_ids = task_query.distinct().subquery()

    # ---------------------------------------------------------
    # 4. Task status metrics
    # ---------------------------------------------------------

    task_status_rows = db.execute(
        select(
            Task.status,
            func.count(Task.id),
        )
        .where(Task.id.in_(select(visible_task_ids.c.id)))
        .group_by(Task.status)
    ).all()

    task_status = {
        status: count
        for status, count in task_status_rows
    }

    total_tasks = sum(task_status.values())

    completed_tasks = task_status.get("completed", 0)

    open_tasks = (
        total_tasks
        - completed_tasks
        - task_status.get("cancelled", 0)
    )

    overdue_tasks = db.scalar(
        select(func.count(Task.id))
        .where(
            Task.id.in_(select(visible_task_ids.c.id)),
            Task.due_date < date.today(),
            Task.status.notin_(("completed", "cancelled")),
        )
    ) or 0

    eligible_tasks = total_tasks - task_status.get("cancelled", 0)

    completion_rate = (
      round((completed_tasks / eligible_tasks) * 100, 1)
      if eligible_tasks
      else 0.0
    )

    # ---------------------------------------------------------
    # 5. Pending task reviews
    # ---------------------------------------------------------

    pending_reviews = 0

    if role in ("Admin", "Manager"):
        pending_reviews = db.scalar(
            select(func.count(TaskSubmission.id))
            .join(
                Task,
                Task.id == TaskSubmission.task_id,
            )
            .where(
                Task.id.in_(select(visible_task_ids.c.id)),
                Task.status == "in_review",
                ~TaskSubmission.approvals.any(),
            )
        ) or 0


    # ---------------------------------------------------------
    # 6. Active workforce visibility
    # ---------------------------------------------------------

    if role == "Admin":
        active_people = db.scalar(
            select(func.count(User.id))
            .where(User.is_active.is_(True))
        ) or 0

    else:
        active_people = db.scalar(
            select(func.count(func.distinct(User.id)))
            .join(
                TaskAssignee,
                TaskAssignee.user_id == User.id,
            )
            .where(
                User.is_active.is_(True),
                TaskAssignee.status != "removed",
                TaskAssignee.task_id.in_(
                    select(visible_task_ids.c.id)
                ),
            )
        ) or 0


    # ---------------------------------------------------------
    # 7. Return shared analytics response
    # ---------------------------------------------------------

    return {
        "scope": role.lower(),
        "projects": {
            "total": total_projects,
            "active": active_projects,
            "planned": project_status.get("planned", 0),
            "on_hold": project_status.get("on_hold", 0),
            "completed": project_status.get("completed", 0),
            "archived": project_status.get("archived", 0),
        },
        "tasks": {
            "total": total_tasks,
            "completed": completed_tasks,
            "open": open_tasks,
            "in_progress": task_status.get("in_progress", 0),
            "in_review": task_status.get("in_review", 0),
            "overdue": overdue_tasks,
            "completion_rate": completion_rate,
        },
        "workforce": {
            "active_people": active_people,
        },
        "approvals": {
            "pending_reviews": pending_reviews,
        },
    }
