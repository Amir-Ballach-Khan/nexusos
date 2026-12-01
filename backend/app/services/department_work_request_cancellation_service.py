
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    AuditLog,
    DepartmentWorkRequest,
    Notification,
    Role,
    User,
)


class WorkRequestCancellationNotFoundError(Exception):
    pass


class WorkRequestCancellationPermissionError(Exception):
    pass


class WorkRequestCancellationValidationError(Exception):
    pass


def cancel_department_work_request(
    db: Session,
    request_id: int,
    current_user: User,
) -> DepartmentWorkRequest:

    work_request = db.get(
        DepartmentWorkRequest,
        request_id,
    )

    if work_request is None:
        raise WorkRequestCancellationNotFoundError(
            "Department work request not found."
        )

    if current_user.role.name != "Manager":
        raise WorkRequestCancellationPermissionError(
            "Only Managers can cancel department work requests."
        )

    if current_user.id != work_request.requested_by:
        raise WorkRequestCancellationPermissionError(
            "Only the original requesting Manager can cancel this request."
        )

    if work_request.status not in ("pending", "information_requested"):
        raise WorkRequestCancellationValidationError(
            "Only pending or information-requested requests can be cancelled."
        )

    previous_status = work_request.status
    work_request.status = "cancelled"

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="department_work_request.cancelled",
            entity_type="department_work_request",
            entity_id=str(work_request.id),
            details={
                "previous_status": previous_status,
                "requester_id": work_request.requested_by,
                "target_department_id": work_request.target_department_id,
            },
        )
    )

    target_managers = list(
        db.scalars(
            select(User)
            .join(Role, User.role_id == Role.id)
            .where(
                User.department_id == work_request.target_department_id,
                User.is_active.is_(True),
                Role.name == "Manager",
            )
        ).all()
    )

    for manager in target_managers:
        db.add(
            Notification(
                user_id=manager.id,
                title="Department work request cancelled",
                message=(
                    f"Department support request #{work_request.id} "
                    "has been cancelled by the requesting Manager."
                ),
                type="warning",
            )
        )

    db.commit()
    db.refresh(work_request)

    return work_request
