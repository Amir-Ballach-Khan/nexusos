
from datetime import date, timedelta

from app.models import Project, Task
from app.services.task_service import get_tasks


def test_overdue_filter_excludes_completed_cancelled_and_future(
    db_session,
    manager_user,
    department,
):
    project = Project(
        name="Overdue Test Project",
        status="active",
        department_id=department.id,
        manager_id=manager_user.id,
    )
    db_session.add(project)
    db_session.flush()

    yesterday = date.today() - timedelta(days=1)
    tomorrow = date.today() + timedelta(days=1)

    tasks = [
        Task(
            title="Overdue Todo",
            status="todo",
            priority="high",
            project_id=project.id,
            created_by=manager_user.id,
            due_date=yesterday,
        ),
        Task(
            title="Overdue In Progress",
            status="in_progress",
            priority="medium",
            project_id=project.id,
            created_by=manager_user.id,
            due_date=yesterday,
        ),
        Task(
            title="Completed Past Due",
            status="completed",
            priority="medium",
            project_id=project.id,
            created_by=manager_user.id,
            due_date=yesterday,
        ),
        Task(
            title="Cancelled Past Due",
            status="cancelled",
            priority="low",
            project_id=project.id,
            created_by=manager_user.id,
            due_date=yesterday,
        ),
        Task(
            title="Due Today",
            status="todo",
            priority="medium",
            project_id=project.id,
            created_by=manager_user.id,
            due_date=date.today(),
        ),
        Task(
            title="Future Task",
            status="todo",
            priority="medium",
            project_id=project.id,
            created_by=manager_user.id,
            due_date=tomorrow,
        ),
        Task(
            title="No Deadline",
            status="todo",
            priority="low",
            project_id=project.id,
            created_by=manager_user.id,
            due_date=None,
        ),
    ]

    db_session.add_all(tasks)
    db_session.flush()

    overdue_tasks = get_tasks(
        db=db_session,
        current_user=manager_user,
        project_id=project.id,
        overdue_only=True,
    )

    overdue_titles = {task.title for task in overdue_tasks}

    assert overdue_titles == {
        "Overdue Todo",
        "Overdue In Progress",
    }
