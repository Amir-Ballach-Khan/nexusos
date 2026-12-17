
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.models import (
    Notification,
    Project,
    Role,
    Task,
    TaskAssignee,
    TaskDeadlineReminder,
    User,
)


def _get_task_recipients(
    db: Session,
    task: Task,
    project: Project,
) -> set[int]:
    """Collect active assignees, project manager and active Admins."""

    recipient_ids: set[int] = set()

    # Active task assignees. Completed assignments remain eligible
    # while the task itself is not completed or cancelled.
    assigned_user_ids = db.scalars(
        select(TaskAssignee.user_id)
        .join(User, User.id == TaskAssignee.user_id)
        .where(
            TaskAssignee.task_id == task.id,
            TaskAssignee.status != "removed",
            User.is_active.is_(True),
        )
    ).all()

    recipient_ids.update(assigned_user_ids)

    # Active project manager.
    if project.manager_id is not None:
        manager_id = db.scalar(
            select(User.id).where(
                User.id == project.manager_id,
                User.is_active.is_(True),
            )
        )

        if manager_id is not None:
            recipient_ids.add(manager_id)

    # All active Admins.
    admin_ids = db.scalars(
        select(User.id)
        .join(Role, Role.id == User.role_id)
        .where(
            Role.name == "Admin",
            User.is_active.is_(True),
        )
    ).all()

    recipient_ids.update(admin_ids)

    return recipient_ids


def _get_reminder_details(
    reminder_type: str,
    task: Task,
) -> tuple[str, str, str]:
    """Return notification title, message and notification type."""

    if reminder_type == "upcoming":
        return (
            "Upcoming task deadline",
            (
                f'Task "#{task.id}: {task.title}" is due tomorrow '
                f"({task.due_date:%d %b %Y})."
            ),
            "info",
        )

    if reminder_type == "due_today":
        return (
            "Task deadline today",
            (
                f'Task "#{task.id}: {task.title}" is due today '
                f"({task.due_date:%d %b %Y})."
            ),
            "warning",
        )

    if reminder_type == "overdue":
        return (
            "Task overdue",
            (
                f'Task "#{task.id}: {task.title}" was due on '
                f"{task.due_date:%d %b %Y} and is now overdue."
            ),
            "warning",
        )

    raise ValueError(f"Unsupported reminder type: {reminder_type}")


def process_task_deadline_notifications(
    db: Session,
    today: date | None = None,
    task_ids: set[int] | None = None,
) -> dict[str, int]:
    """
    Process task deadline notifications.

    Reminder types:
    - upcoming: one day before the deadline
    - due_today: on the deadline
    - overdue: after the deadline

    Recipients:
    - Active task assignees
    - Active project manager
    - All active Admins

    Duplicate prevention:
    PostgreSQL ON CONFLICT DO NOTHING and the unique constraint
    prevent duplicate reminder deliveries.

    Transaction handling:
    The reminder record and notification are committed together.

    task_ids:
    - None: process all eligible tasks (production behavior).
    - A set of IDs: process only the specified tasks (testing).
    - An empty set: process no tasks.
    """

    today = today or date.today()
    tomorrow = today + timedelta(days=1)

    result = {
        "tasks_processed": 0,
        "notifications_created": 0,
        "duplicates_skipped": 0,
    }

    # Build the eligible task query.
    task_statement = (
        select(Task, Project)
        .join(Project, Project.id == Task.project_id)
        .where(
            Task.due_date.is_not(None),
            Task.due_date <= tomorrow,
            Task.status.notin_(("completed", "cancelled")),
        )
        .order_by(Task.id.asc())
    )

    # Restrict processing when specific task IDs are provided.
    if task_ids is not None:
        if not task_ids:
            return result

        task_statement = task_statement.where(
            Task.id.in_(task_ids)
        )

    task_rows = db.execute(task_statement).all()

    for task, project in task_rows:
        result["tasks_processed"] += 1

        # Determine the reminder category.
        if task.due_date == tomorrow:
            reminder_type = "upcoming"
        elif task.due_date == today:
            reminder_type = "due_today"
        else:
            reminder_type = "overdue"

        recipient_ids = _get_task_recipients(
            db=db,
            task=task,
            project=project,
        )

        if not recipient_ids:
            continue

        title, message, notification_type = _get_reminder_details(
            reminder_type=reminder_type,
            task=task,
        )

        for user_id in sorted(recipient_ids):
            try:
                # Atomically claim this reminder delivery.
                statement = (
                    insert(TaskDeadlineReminder)
                    .values(
                        task_id=task.id,
                        user_id=user_id,
                        reminder_type=reminder_type,
                        due_date=task.due_date,
                    )
                    .on_conflict_do_nothing(
                        constraint="uq_task_deadline_reminder_delivery"
                    )
                    .returning(TaskDeadlineReminder.id)
                )

                reminder_id = db.scalar(statement)

                # This reminder was already delivered.
                if reminder_id is None:
                    result["duplicates_skipped"] += 1
                    continue

                # Create the in-app notification.
                db.add(
                    Notification(
                        user_id=user_id,
                        title=title,
                        message=message,
                        action_url=f"/tasks?task_id={task.id}",
                        type=notification_type,
                    )
                )

                # Commit reminder and notification together.
                db.commit()

                result["notifications_created"] += 1

            except Exception:
                db.rollback()
                raise

    return result
