
from datetime import date, timedelta

from sqlalchemy import select

from app.models import (
    Notification,
    Project,
    Role,
    Task,
    TaskAssignee,
    TaskDeadlineReminder,
    User,
)
from app.services.task_deadline_notification_service import (
    process_task_deadline_notifications,
)


def _expected_recipients(db_session, test_user, manager_user):
    admin_ids = set(
        db_session.scalars(
            select(User.id)
            .join(Role, Role.id == User.role_id)
            .where(
                Role.name == "Admin",
                User.is_active.is_(True),
            )
        ).all()
    )

    return admin_ids | {test_user.id, manager_user.id}


def _create_task(
    db_session,
    test_user,
    manager_user,
    due_date,
    status="todo",
):
    project = Project(
        name=f"Deadline Test Project {due_date} {status}",
        description="Test project",
        manager_id=manager_user.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title=f"Deadline Test Task {due_date} {status}",
        description="Deadline notification test",
        project_id=project.id,
        created_by=test_user.id,
        due_date=due_date,
        status=status,
    )
    db_session.add(task)
    db_session.flush()

    if status not in ("completed", "cancelled"):
        db_session.add(
            TaskAssignee(
                task_id=task.id,
                user_id=test_user.id,
                status="assigned",
            )
        )

    db_session.flush()
    return task


def _reminders_for_tasks(db_session, task_ids):
    return db_session.scalars(
        select(TaskDeadlineReminder).where(
            TaskDeadlineReminder.task_id.in_(task_ids)
        )
    ).all()


def _notifications_for_task(db_session, task):
    expected_url = f"/tasks?task_id={task.id}"

    return db_session.scalars(
        select(Notification).where(
            Notification.action_url == expected_url
        )
    ).all()


def _assert_task_deep_links(
    db_session,
    task,
    expected_recipients,
):
    notifications = _notifications_for_task(db_session, task)

    actual_recipients = {
        notification.user_id
        for notification in notifications
    }

    assert len(notifications) == len(expected_recipients)
    assert actual_recipients == expected_recipients

    for notification in notifications:
        assert notification.action_url == (
            f"/tasks?task_id={task.id}"
        )


def test_deadline_notifications_include_all_required_recipients(
    db_session,
    test_user,
    manager_user,
):
    today = date(2026, 12, 17)

    task = _create_task(
        db_session,
        test_user,
        manager_user,
        today + timedelta(days=1),
    )

    expected = _expected_recipients(
        db_session,
        test_user,
        manager_user,
    )

    result = process_task_deadline_notifications(
        db_session,
        today=today,
        task_ids={task.id},
    )

    reminders = _reminders_for_tasks(db_session, {task.id})
    actual = {reminder.user_id for reminder in reminders}

    assert result["tasks_processed"] == 1
    assert result["notifications_created"] == len(expected)
    assert actual == expected
    assert all(
        reminder.reminder_type == "upcoming"
        for reminder in reminders
    )

    _assert_task_deep_links(
        db_session,
        task,
        expected,
    )


def test_deadline_notifications_prevent_duplicates(
    db_session,
    test_user,
    manager_user,
):
    today = date(2026, 12, 17)

    task = _create_task(
        db_session,
        test_user,
        manager_user,
        today,
    )

    expected = _expected_recipients(
        db_session,
        test_user,
        manager_user,
    )

    first_result = process_task_deadline_notifications(
        db_session,
        today=today,
        task_ids={task.id},
    )

    second_result = process_task_deadline_notifications(
        db_session,
        today=today,
        task_ids={task.id},
    )

    reminders = _reminders_for_tasks(db_session, {task.id})

    assert first_result["notifications_created"] == len(expected)
    assert second_result["notifications_created"] == 0
    assert second_result["duplicates_skipped"] == len(expected)
    assert len(reminders) == len(expected)

    _assert_task_deep_links(
        db_session,
        task,
        expected,
    )


def test_due_today_and_overdue_reminder_types(
    db_session,
    test_user,
    manager_user,
):
    today = date(2026, 12, 17)

    due_today_task = _create_task(
        db_session,
        test_user,
        manager_user,
        today,
    )

    overdue_task = _create_task(
        db_session,
        test_user,
        manager_user,
        today - timedelta(days=1),
    )

    task_ids = {
        due_today_task.id,
        overdue_task.id,
    }

    expected = _expected_recipients(
        db_session,
        test_user,
        manager_user,
    )

    result = process_task_deadline_notifications(
        db_session,
        today=today,
        task_ids=task_ids,
    )

    reminders = _reminders_for_tasks(db_session, task_ids)

    reminder_types = {
        (reminder.task_id, reminder.reminder_type)
        for reminder in reminders
    }

    assert result["tasks_processed"] == 2

    assert (
        due_today_task.id,
        "due_today",
    ) in reminder_types

    assert (
        overdue_task.id,
        "overdue",
    ) in reminder_types

    _assert_task_deep_links(
        db_session,
        due_today_task,
        expected,
    )

    _assert_task_deep_links(
        db_session,
        overdue_task,
        expected,
    )


def test_completed_and_cancelled_tasks_are_excluded(
    db_session,
    test_user,
    manager_user,
):
    today = date(2026, 12, 17)

    completed_task = _create_task(
        db_session,
        test_user,
        manager_user,
        today - timedelta(days=1),
        status="completed",
    )

    cancelled_task = _create_task(
        db_session,
        test_user,
        manager_user,
        today - timedelta(days=1),
        status="cancelled",
    )

    task_ids = {
        completed_task.id,
        cancelled_task.id,
    }

    result = process_task_deadline_notifications(
        db_session,
        today=today,
        task_ids=task_ids,
    )

    reminders = _reminders_for_tasks(db_session, task_ids)

    assert result["tasks_processed"] == 0
    assert result["notifications_created"] == 0
    assert reminders == []

    assert _notifications_for_task(
        db_session,
        completed_task,
    ) == []

    assert _notifications_for_task(
        db_session,
        cancelled_task,
    ) == []
