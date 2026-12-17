from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Task, TaskDependency


def get_unresolved_dependencies(
    db: Session,
    task_id: int,
) -> list[dict]:
    rows = db.execute(
        select(
            Task.id,
            Task.title,
            Task.status,
        )
        .join(
            TaskDependency,
            TaskDependency.depends_on_task_id == Task.id,
        )
        .where(TaskDependency.task_id == task_id)
        .where(Task.status != "completed")
        .order_by(Task.id)
    ).all()

    return [
        {
            "task_id": row.id,
            "title": row.title,
            "status": row.status,
        }
        for row in rows
    ]


def get_blocker_message(blockers: list[dict]) -> str:
    titles = ", ".join(
        f"#{blocker['task_id']} {blocker['title']}"
        for blocker in blockers
    )

    return (
        "This task is blocked by incomplete prerequisite tasks: "
        f"{titles}. Complete all prerequisites before proceeding."
    )