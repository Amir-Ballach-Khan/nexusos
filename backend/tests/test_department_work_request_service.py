import pytest
from sqlalchemy import select

from app.models import (
    AuditLog,
    DepartmentWorkRequest,
    Notification,
    Project,
    Task,
    User,
)
from app.schemas.department_work_request import DepartmentWorkRequestCreate
from app.services.department_work_request_service import (
    create_department_work_request,
    WorkRequestPermissionError,
    WorkRequestValidationError,
)


def build_request_context(
    db_session,
    department,
    other_department,
    manager_user,
    project_manager_id=None,
):
    manager_user.department_id = department.id
    db_session.flush()

    target_manager = User(
        full_name="HR Manager",
        email="hr.manager@example.com",
        hashed_password="test-hash",
        is_active=True,
        role_id=manager_user.role_id,
        department_id=other_department.id,
    )
    db_session.add(target_manager)
    db_session.flush()

    project = Project(
        name="Internal Operations Project",
        description="Test project",
        status="active",
        department_id=department.id,
        manager_id=(
            project_manager_id
            if project_manager_id is not None
            else manager_user.id
        ),
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Prepare operations report",
        description="Prepare a report requiring HR support",
        project_id=project.id,
        created_by=manager_user.id,
        priority="medium",
    )
    db_session.add(task)
    db_session.flush()

    return {
        "manager": manager_user,
        "target_manager": target_manager,
        "project": project,
        "task": task,
    }


def test_manager_can_create_cross_department_request(
    db_session,
    department,
    other_department,
    manager_user,
):
    context = build_request_context(
        db_session,
        department,
        other_department,
        manager_user,
    )

    data = DepartmentWorkRequestCreate(
        task_id=context["task"].id,
        target_department_id=other_department.id,
        required_skills="Recruitment and HR reporting",
        priority="high",
        request_notes="Please provide HR support.",
    )

    result = create_department_work_request(
        db_session,
        data,
        manager_user,
    )

    assert result.id is not None
    assert result.status == "pending"
    assert result.requested_by == manager_user.id
    assert result.target_department_id == other_department.id
    assert result.priority == "high"

    notification = db_session.scalar(
        select(Notification).where(
            Notification.user_id == context["target_manager"].id
        )
    )
    assert notification is not None
    assert notification.title == "New department work request"

    audit = db_session.scalar(
        select(AuditLog).where(
            AuditLog.entity_type == "department_work_request",
            AuditLog.entity_id == str(result.id),
        )
    )
    assert audit is not None
    assert audit.action == "department_work_request.created"


def test_employee_cannot_create_work_request(
    db_session,
    test_user,
):
    data = DepartmentWorkRequestCreate(
        task_id=999,
        target_department_id=999,
    )

    with pytest.raises(WorkRequestPermissionError):
        create_department_work_request(
            db_session,
            data,
            test_user,
        )


def test_manager_cannot_request_support_for_unmanaged_project(
    db_session,
    department,
    other_department,
    manager_user,
):
    context = build_request_context(
        db_session,
        department,
        other_department,
        manager_user,
    )

    data = DepartmentWorkRequestCreate(
        task_id=context["task"].id,
        target_department_id=other_department.id,
    )

    # Transfer project ownership to another manager.
    # The original manager must no longer be allowed to request support.
    context["project"].manager_id = context["target_manager"].id
    db_session.flush()

    with pytest.raises(WorkRequestPermissionError):
        create_department_work_request(
            db_session,
            data,
            manager_user,
        )


def test_manager_cannot_request_support_from_same_department(
    db_session,
    department,
    other_department,
    manager_user,
):
    context = build_request_context(
        db_session,
        department,
        other_department,
        manager_user,
    )

    data = DepartmentWorkRequestCreate(
        task_id=context["task"].id,
        target_department_id=department.id,
    )

    with pytest.raises(WorkRequestValidationError):
        create_department_work_request(
            db_session,
            data,
            manager_user,
        )


def test_manager_cannot_request_support_for_nonexistent_task(
    db_session,
    department,
    other_department,
    manager_user,
):
    manager_user.department_id = department.id
    db_session.flush()

    data = DepartmentWorkRequestCreate(
        task_id=999999,
        target_department_id=other_department.id,
    )

    from app.services.department_work_request_service import (
        WorkRequestNotFoundError,
    )

    with pytest.raises(WorkRequestNotFoundError):
        create_department_work_request(
            db_session,
            data,
            manager_user,
        )
