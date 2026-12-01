
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    AuditLog,
    DepartmentWorkRequest,
    DepartmentWorkRequestClarification,
    Notification,
    Role,
    User,
)


class ClarificationNotFoundError(Exception):
    pass


class ClarificationPermissionError(Exception):
    pass


class ClarificationValidationError(Exception):
    pass


def request_clarification(
    db: Session,
    request_id: int,
    message: str,
    current_user: User,
) -> DepartmentWorkRequestClarification:

    work_request = db.get(DepartmentWorkRequest, request_id)

    if work_request is None:
        raise ClarificationNotFoundError("Work request not found.")

    if current_user.role.name != "Manager":
        raise ClarificationPermissionError(
            "Only managers can request clarification."
        )

    if current_user.department_id != work_request.target_department_id:
        raise ClarificationPermissionError(
            "Only a manager from the target department can request clarification."
        )

    if work_request.status != "pending":
        raise ClarificationValidationError(
            "Clarification can only be requested for pending requests."
        )

    if not message.strip():
        raise ClarificationValidationError(
            "Clarification message cannot be empty."
        )

    clarification = DepartmentWorkRequestClarification(
        request_id=work_request.id,
        sender_id=current_user.id,
        message=message.strip(),
        message_type="question",
    )

    db.add(clarification)

    work_request.status = "information_requested"

    requester = db.get(User, work_request.requested_by)

    db.flush()
    db.add(
        AuditLog(
           user_id=current_user.id,
           action="department_work_request.clarification_requested",
           entity_type="department_work_request",
           entity_id=str(work_request.id),
           details={
              "clarification_id": clarification.id,
              "message_type": "question",
               "target_department_id": work_request.target_department_id,
            },
        )
    )

    db.add(
        Notification(
            user_id=requester.id,
            title="Clarification requested",
            message=(
                f"The receiving department requested clarification "
                f"for work request #{work_request.id}."
            ),
            type="warning",
        )
    )

    db.commit()
    db.refresh(clarification)

    return clarification


def respond_to_clarification(
    db: Session,
    request_id: int,
    message: str,
    current_user: User,
) -> DepartmentWorkRequestClarification:

    work_request = db.get(DepartmentWorkRequest, request_id)

    if work_request is None:
        raise ClarificationNotFoundError("Work request not found.")

    if current_user.role.name != "Manager":
        raise ClarificationPermissionError(
            "Only managers can respond to clarification."
        )

    if current_user.id != work_request.requested_by:
        raise ClarificationPermissionError(
            "Only the original requesting manager can respond."
        )

    if work_request.status != "information_requested":
        raise ClarificationValidationError(
            "The request is not awaiting clarification."
        )

    if not message.strip():
        raise ClarificationValidationError(
            "Clarification response cannot be empty."
        )

    clarification = DepartmentWorkRequestClarification(
        request_id=work_request.id,
        sender_id=current_user.id,
        message=message.strip(),
        message_type="response",
    )

    db.add(clarification)

    work_request.status = "pending"

    db.flush()

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="department_work_request.clarification_responded",
            entity_type="department_work_request",
            entity_id=str(work_request.id),
            details={
               "clarification_id": clarification.id,
              "message_type": "response",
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
                title="Clarification response received",
                message=(
                    f"The requesting manager responded to "
                    f"work request #{work_request.id}."
                ),
                type="info",
            )
        )

    db.commit()
    db.refresh(clarification)

    return clarification
