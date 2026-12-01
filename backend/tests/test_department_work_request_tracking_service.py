

import pytest

from app.services.department_work_request_tracking_service import (
    get_department_work_request_progress_summary,
    WorkRequestTrackingPermissionError,
)


def test_requesting_manager_can_view_aggregate_progress(
    db_session,
    it_manager,
    hr_manager,
):
    from app.models.department_work_request_assignee import (
        DepartmentWorkRequestAssignee,
    )
    from app.models.department_work_request import DepartmentWorkRequest
    from app.models.task import Task
    from app.models.project import Project

    project = Project(
        name="Tracking Test Project",
        status="active",
        department_id=it_manager.department_id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Tracking Test Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=hr_manager.department_id,
        status="accepted",
        request_notes="Support required",
    )
    db_session.add(work_request)
    db_session.flush()

    assignments = [
        DepartmentWorkRequestAssignee(
            request_id=work_request.id,
            employee_id=hr_manager.id,
            assigned_by=hr_manager.id,
            status="in_progress",
            progress=50,
        ),
    ]

    db_session.add_all(assignments)
    db_session.commit()

    summary = get_department_work_request_progress_summary(
        db_session,
        work_request.id,
        it_manager,
    )

    assert summary["request_id"] == work_request.id
    assert summary["request_status"] == "accepted"
    assert summary["total_assignees"] == 1
    assert summary["completed_assignees"] == 0
    assert summary["average_progress"] == 50

    # Aggregate response must not expose employee identities.
    assert "employee_id" not in summary
    assert "employee_name" not in summary


def test_receiving_manager_can_view_aggregate_progress(
    db_session,
    it_manager,
    hr_manager,
):
    from app.models.department_work_request import DepartmentWorkRequest
    from app.models.task import Task
    from app.models.project import Project

    project = Project(
        name="Receiving Manager Test Project",
        status="active",
        department_id=it_manager.department_id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Receiving Manager Test Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=hr_manager.department_id,
        status="accepted",
        request_notes="Support required",
    )
    db_session.add(work_request)
    db_session.commit()

    summary = get_department_work_request_progress_summary(
        db_session,
        work_request.id,
        hr_manager,
    )

    assert summary["request_id"] == work_request.id
    assert summary["total_assignees"] == 0
    assert summary["average_progress"] == 0


def test_unrelated_manager_cannot_view_aggregate_progress(
    db_session,
    it_manager,
    hr_manager,
):
    from app.models.department import Department
    from app.models.user import User
    from app.models.department_work_request import DepartmentWorkRequest
    from app.models.task import Task
    from app.models.project import Project

    other_department = Department(
        name="Finance Tracking Test",
        description="Test department",
    )
    db_session.add(other_department)
    db_session.flush()

    other_manager = User(
        full_name="Finance Manager",
        email="finance.tracking@example.com",
        hashed_password="test-password",
        role_id=hr_manager.role_id,
        department_id=other_department.id,
        is_active=True,
    )
    db_session.add(other_manager)
    db_session.flush()

    project = Project(
        name="Permission Test Project",
        status="active",
        department_id=it_manager.department_id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Permission Test Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=hr_manager.department_id,
        status="accepted",
        request_notes="Support required",
    )
    db_session.add(work_request)
    db_session.commit()

    with pytest.raises(WorkRequestTrackingPermissionError):
        get_department_work_request_progress_summary(
            db_session,
            work_request.id,
            other_manager,
        )
