
import pytest

from app.models import Project, Task, TaskAssignee
from app.services.task_service import (
    TaskPermissionError,
    get_task_assignees,
)


@pytest.fixture
def assignment_task(db_session, manager_user, department):
    project = Project(
        name="Task Assignment Test Project",
        description="Project for assignment roster tests",
        status="active",
        department_id=department.id,
        manager_id=manager_user.id,
    )

    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Assignment Roster Test Task",
        description="Test active assignment roster",
        status="todo",
        priority="high",
        project_id=project.id,
        created_by=manager_user.id,
    )

    db_session.add(task)
    db_session.flush()

    return task


def test_manager_can_view_active_assignment_roster(
    db_session,
    assignment_task,
    manager_user,
    test_user,
):
    assignment = TaskAssignee(
        task_id=assignment_task.id,
        user_id=test_user.id,
        status="in_progress",
        progress=45,
    )

    db_session.add(assignment)
    db_session.flush()

    result = get_task_assignees(
        db=db_session,
        task_id=assignment_task.id,
        current_user=manager_user,
    )

    assert len(result) == 1

    item = result[0]

    assert item["id"] == assignment.id
    assert item["task_id"] == assignment_task.id
    assert item["user_id"] == test_user.id
    assert item["employee_name"] == test_user.full_name
    assert item["employee_email"] == test_user.email
    assert item["status"] == "in_progress"
    assert item["progress"] == 45
    assert item["assigned_at"] is not None
    assert item["ended_at"] is None


def test_roster_excludes_removed_assignments(
    db_session,
    assignment_task,
    manager_user,
    test_user,
):
    active_assignment = TaskAssignee(
        task_id=assignment_task.id,
        user_id=test_user.id,
        status="in_progress",
        progress=45,
    )

    removed_assignment = TaskAssignee(
        task_id=assignment_task.id,
        user_id=test_user.id,
        status="removed",
        progress=20,
    )

    db_session.add_all([
        active_assignment,
        removed_assignment,
    ])
    db_session.flush()

    result = get_task_assignees(
        db=db_session,
        task_id=assignment_task.id,
        current_user=manager_user,
    )

    assert len(result) == 1
    assert result[0]["id"] == active_assignment.id
    assert result[0]["status"] == "in_progress"


def test_admin_can_view_assignment_roster(
    db_session,
    assignment_task,
    admin_user,
    test_user,
):
    db_session.add(
        TaskAssignee(
            task_id=assignment_task.id,
            user_id=test_user.id,
            status="assigned",
            progress=0,
        )
    )
    db_session.flush()

    result = get_task_assignees(
        db=db_session,
        task_id=assignment_task.id,
        current_user=admin_user,
    )

    assert len(result) == 1
    assert result[0]["employee_name"] == test_user.full_name


def test_admin_can_get_assignment_roster_api(
    admin_client,
    db_session,
    assignment_task,
    test_user,
):
    active_assignment = TaskAssignee(
        task_id=assignment_task.id,
        user_id=test_user.id,
        status="in_progress",
        progress=65,
    )

    removed_assignment = TaskAssignee(
        task_id=assignment_task.id,
        user_id=test_user.id,
        status="removed",
        progress=20,
    )

    db_session.add_all([
        active_assignment,
        removed_assignment,
    ])
    db_session.flush()

    response = admin_client.get(
        f"/api/v1/tasks/{assignment_task.id}/assignments"
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 1
    assert data[0]["id"] == active_assignment.id
    assert data[0]["employee_name"] == test_user.full_name
    assert data[0]["employee_email"] == test_user.email
    assert data[0]["status"] == "in_progress"
    assert data[0]["progress"] == 65


def test_manager_can_get_assignment_roster_api(
    manager_client,
    db_session,
    assignment_task,
    test_user,
):
    db_session.add(
        TaskAssignee(
            task_id=assignment_task.id,
            user_id=test_user.id,
            status="assigned",
            progress=0,
        )
    )
    db_session.flush()

    response = manager_client.get(
        f"/api/v1/tasks/{assignment_task.id}/assignments"
    )

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_employee_cannot_get_assignment_roster_api(
    employee_client,
    db_session,
    assignment_task,
    test_user,
):
    # Assign the employee so they have access to the task itself.
    db_session.add(
        TaskAssignee(
            task_id=assignment_task.id,
            user_id=test_user.id,
            status="assigned",
            progress=0,
        )
    )
    db_session.flush()

    response = employee_client.get(
        f"/api/v1/tasks/{assignment_task.id}/assignments"
    )

    assert response.status_code == 403
