
import pytest
from sqlalchemy import select

from app.models import (
    AuditLog,
    DepartmentWorkRequest,
    Notification,
    Project,
    Task,
)

from app.services.department_work_request_cancellation_service import (
    cancel_department_work_request,
    WorkRequestCancellationNotFoundError,
    WorkRequestCancellationPermissionError,
    WorkRequestCancellationValidationError,
)


def test_requesting_manager_can_cancel_pending_request(
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    project = Project(
        name="Cancellation Test Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Cancellation Test Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Test cancellation.",
        status="pending",
    )
    db_session.add(work_request)
    db_session.flush()

    result = cancel_department_work_request(
        db=db_session,
        request_id=work_request.id,
        current_user=it_manager,
    )

    assert result.status == "cancelled"

    audit_log = db_session.scalar(
        select(AuditLog).where(
            AuditLog.action == "department_work_request.cancelled",
            AuditLog.entity_id == str(work_request.id),
        )
    )

    assert audit_log is not None
    assert audit_log.details["previous_status"] == "pending"

    notification = db_session.scalar(
        select(Notification).where(
            Notification.user_id == hr_manager.id,
            Notification.title == "Department work request cancelled",
        )
    )

    assert notification is not None
    assert notification.type == "warning"


def test_receiving_manager_cannot_cancel_request(
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    project = Project(
        name="Unauthorized Cancellation Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Unauthorized Cancellation Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Authorization test.",
        status="pending",
    )
    db_session.add(work_request)
    db_session.flush()

    with pytest.raises(WorkRequestCancellationPermissionError):
        cancel_department_work_request(
            db=db_session,
            request_id=work_request.id,
            current_user=hr_manager,
        )

    assert work_request.status == "pending"


def test_accepted_request_cannot_be_cancelled(
    db_session,
    department,
    other_department,
    it_manager,
):
    project = Project(
        name="Accepted Cancellation Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Accepted Cancellation Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Accepted request test.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    with pytest.raises(WorkRequestCancellationValidationError):
        cancel_department_work_request(
            db=db_session,
            request_id=work_request.id,
            current_user=it_manager,
        )

    assert work_request.status == "accepted"


def test_requesting_manager_can_cancel_request_awaiting_clarification(
    db_session,
    department,
    other_department,
    it_manager,
):
    project = Project(
        name="Clarification Cancellation Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Clarification Cancellation Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Clarification cancellation test.",
        status="information_requested",
    )
    db_session.add(work_request)
    db_session.flush()

    result = cancel_department_work_request(
        db=db_session,
        request_id=work_request.id,
        current_user=it_manager,
    )

    assert result.status == "cancelled"

    audit_log = db_session.scalar(
        select(AuditLog).where(
            AuditLog.action == "department_work_request.cancelled",
            AuditLog.entity_id == str(work_request.id),
        )
    )

    assert audit_log is not None
    assert audit_log.details["previous_status"] == "information_requested"
