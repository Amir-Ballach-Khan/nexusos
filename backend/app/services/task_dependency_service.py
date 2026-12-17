
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload
from app.services.task_service import get_task
from app.models import (
    AuditLog,
    Project,
    Task,
    TaskDependency,
    TaskHistory,
    User,
)


class TaskDependencyNotFoundError(Exception):
    pass


class TaskDependencyPermissionError(Exception):
    pass


class TaskDependencyValidationError(Exception):
    pass


def _get_manageable_task(
    db: Session,
    task_id: int,
    current_user: User,
) -> Task:
    task = db.get(Task, task_id)

    if task is None:
        raise TaskDependencyNotFoundError("Task not found.")

    project = db.get(Project, task.project_id)

    if project is None:
        raise TaskDependencyNotFoundError(
            "The task's project could not be found."
        )

    role = current_user.role.name

    if role == "Admin":
        return task

    if role == "Manager" and project.manager_id == current_user.id:
        return task

    raise TaskDependencyPermissionError(
        "Only Admins and the assigned project Manager can manage task dependencies."
    )


def _has_circular_dependency(
    db: Session,
    task_id: int,
    prerequisite_id: int,
) -> bool:
    """
    A task cannot depend on itself, directly or indirectly.

    Starting from the proposed prerequisite, follow its own
    prerequisites. If the dependent task is reached, the
    proposed relationship would create a cycle.
    """
    visited = set()
    pending = [prerequisite_id]

    while pending:
        current_id = pending.pop()

        if current_id == task_id:
            return True

        if current_id in visited:
            continue

        visited.add(current_id)

        prerequisite_ids = db.scalars(
            select(TaskDependency.depends_on_task_id).where(
                TaskDependency.task_id == current_id
            )
        ).all()

        pending.extend(prerequisite_ids)

    return False


def _record_dependency_change(
    db: Session,
    task: Task,
    current_user: User,
    action: str,
    before_data: dict | None,
    after_data: dict | None,
) -> None:
    db.add(
        TaskHistory(
            task_id=task.id,
            actor_id=current_user.id,
            action=action,
            before_data=before_data,
            after_data=after_data,
        )
    )

    db.add(
        AuditLog(
            user_id=current_user.id,
            action=action,
            entity_type="task_dependency",
            entity_id=str(task.id),
            details={
                "task_id": task.id,
                "before": before_data,
                "after": after_data,
            },
        )
    )


def add_task_dependency(
    db: Session,
    task_id: int,
    prerequisite_id: int,
    current_user: User,
) -> TaskDependency:
    task = _get_manageable_task(
        db,
        task_id,
        current_user,
    )

    if task_id == prerequisite_id:
        raise TaskDependencyValidationError(
            "A task cannot depend on itself."
        )

    prerequisite = db.get(Task, prerequisite_id)

    if prerequisite is None:
        raise TaskDependencyNotFoundError(
            "Prerequisite task not found."
        )

    if task.project_id != prerequisite.project_id:
        raise TaskDependencyValidationError(
            "Task dependencies must belong to the same project."
        )

    if task.status in ("in_review", "completed", "cancelled"):
        raise TaskDependencyValidationError(
            "Dependencies cannot be changed while a task is in review, completed, or cancelled."
        )

    existing = db.scalar(
        select(TaskDependency).where(
            TaskDependency.task_id == task_id,
            TaskDependency.depends_on_task_id == prerequisite_id,
        )
    )

    if existing is not None:
        raise TaskDependencyValidationError(
            "This task dependency already exists."
        )

    if _has_circular_dependency(
        db,
        task_id,
        prerequisite_id,
    ):
        raise TaskDependencyValidationError(
            "This dependency would create a circular task dependency."
        )

    dependency = TaskDependency(
        task_id=task_id,
        depends_on_task_id=prerequisite_id,
        created_by=current_user.id,
    )

    db.add(dependency)

    _record_dependency_change(
        db=db,
        task=task,
        current_user=current_user,
        action="task.dependency_added",
        before_data=None,
        after_data={
            "depends_on_task_id": prerequisite_id,
            "prerequisite_title": prerequisite.title,
        },
    )

    try:
        db.commit()
        db.refresh(dependency)

    except IntegrityError as exc:
        db.rollback()
        raise TaskDependencyValidationError(
            "The dependency conflicts with an existing database record."
        ) from exc

    return dependency


def remove_task_dependency(
    db: Session,
    task_id: int,
    prerequisite_id: int,
    current_user: User,
) -> None:
    task = _get_manageable_task(
        db,
        task_id,
        current_user,
    )

    if task.status in ("in_review", "completed", "cancelled"):
        raise TaskDependencyValidationError(
            "Dependencies cannot be changed while a task is in review, completed, or cancelled."
        )

    dependency = db.scalar(
        select(TaskDependency).where(
            TaskDependency.task_id == task_id,
            TaskDependency.depends_on_task_id == prerequisite_id,
        )
    )

    if dependency is None:
        raise TaskDependencyNotFoundError(
            "Task dependency not found."
        )

    prerequisite = db.get(Task, prerequisite_id)

    _record_dependency_change(
        db=db,
        task=task,
        current_user=current_user,
        action="task.dependency_removed",
        before_data={
            "depends_on_task_id": prerequisite_id,
            "prerequisite_title": (
                prerequisite.title if prerequisite else None
            ),
        },
        after_data=None,
    )

    db.delete(dependency)

    try:
        db.commit()

    except IntegrityError as exc:
        db.rollback()
        raise TaskDependencyValidationError(
            "The dependency could not be removed."
        ) from exc


def get_task_dependencies(
    db: Session,
    task_id: int,
    current_user: User,
) -> list[dict]:
    task = db.get(Task, task_id)

    if task is None:
        raise TaskDependencyNotFoundError("Task not found.")

    get_task(
      db=db,
      task_id=task_id,
      current_user=current_user,
    )

    dependencies = db.scalars(
        select(TaskDependency)
        .options(
            joinedload(TaskDependency.depends_on_task)
        )
        .where(TaskDependency.task_id == task_id)
        .order_by(TaskDependency.id)
    ).all()

    result = []

    for dependency in dependencies:
        prerequisite = dependency.depends_on_task

        result.append({
            "id": dependency.id,
            "task_id": dependency.task_id,
            "depends_on_task_id": prerequisite.id,
            "prerequisite_title": prerequisite.title,
            "prerequisite_status": prerequisite.status,
            "is_satisfied": prerequisite.status == "completed",
            "created_by": dependency.created_by,
            "created_at": dependency.created_at,
        })

    return result


def get_task_blocker_status(
    db: Session,
    task_id: int,
    current_user: User,
) -> dict:
    dependencies = get_task_dependencies(
        db,
        task_id,
        current_user,
    )

    blockers = [
        dependency
        for dependency in dependencies
        if not dependency["is_satisfied"]
    ]

    return {
        "task_id": task_id,
        "is_blocked": len(blockers) > 0,
        "blocker_count": len(blockers),
        "blockers": blockers,
    }
