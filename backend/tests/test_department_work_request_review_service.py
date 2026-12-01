from sqlalchemy import select

from app.models import (
    AuditLog,
    DepartmentWorkRequest,
    Notification,
    Project,
    Task,
)
from app.schemas.department_work_request import (
    DepartmentWorkRequestReview,
)
from app.services.department_work_request_review_service import (
    review_department_work_request,
    WorkRequestReviewValidationError,
)


def test_hr_manager_can_accept_it_support_request(
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    project = Project(
        name="Cross Department Review Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Prepare technical documentation",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="We need HR department support.",
        status="pending",
    )
    db_session.add(work_request)
    db_session.flush()

    review_data = DepartmentWorkRequestReview(
        decision="accepted",
        review_comments="HR accepts this support request.",
    )

    result = review_department_work_request(
        db=db_session,
        request_id=work_request.id,
        review_data=review_data,
        current_user=hr_manager,
    )

    assert result.status == "accepted"
    assert result.reviewed_by == hr_manager.id
    assert result.review_comments == "HR accepts this support request."
    assert result.reviewed_at is not None

    notification = db_session.scalar(
        select(Notification).where(
            Notification.user_id == it_manager.id,
            Notification.title == "Department support request accepted",
        )
    )

    assert notification is not None

    audit_log = db_session.scalar(
        select(AuditLog).where(
            AuditLog.action == "department_work_request.accepted",
            AuditLog.entity_id == str(work_request.id),
        )
    )

    assert audit_log is not None

import pytest

from app.services.department_work_request_review_service import (
    WorkRequestReviewPermissionError,
)


def test_manager_from_wrong_department_cannot_review_request(
    db_session,
    department,
    other_department,
    it_manager,
):
    project = Project(
        name="Review Permission Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Review permission task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="HR support required.",
        status="pending",
    )
    db_session.add(work_request)
    db_session.flush()

    review_data = DepartmentWorkRequestReview(
        decision="accepted",
        review_comments="Unauthorized review attempt.",
    )

    with pytest.raises(WorkRequestReviewPermissionError):
        review_department_work_request(
            db=db_session,
            request_id=work_request.id,
            review_data=review_data,
            current_user=it_manager,
        )

    assert work_request.status == "pending"
    assert work_request.reviewed_by is None

def test_hr_manager_can_reject_it_support_request(
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    project = Project(
        name="Rejected Support Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Rejected support task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="HR support requested.",
        status="pending",
    )
    db_session.add(work_request)
    db_session.flush()

    review_data = DepartmentWorkRequestReview(
        decision="rejected",
        review_comments="Insufficient available resources.",
    )

    result = review_department_work_request(
        db=db_session,
        request_id=work_request.id,
        review_data=review_data,
        current_user=hr_manager,
    )

    assert result.status == "rejected"
    assert result.reviewed_by == hr_manager.id
    assert result.review_comments == "Insufficient available resources."

    notification = db_session.scalar(
        select(Notification).where(
            Notification.user_id == it_manager.id,
            Notification.title == "Department support request rejected",
        )
    )

    assert notification is not None
    assert notification.type == "warning"

def test_already_accepted_request_cannot_be_reviewed_again(
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    project = Project(
        name="Already Accepted Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Already accepted task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Support request.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    review_data = DepartmentWorkRequestReview(
        decision="rejected",
        review_comments="Attempting to reverse acceptance.",
    )

    with pytest.raises(WorkRequestReviewValidationError):
        review_department_work_request(
            db=db_session,
            request_id=work_request.id,
            review_data=review_data,
            current_user=hr_manager,
        )

    assert work_request.status == "accepted"