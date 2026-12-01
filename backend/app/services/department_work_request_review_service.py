from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models import (
    AuditLog,
    DepartmentWorkRequest,
    Notification,
    User,
)


class WorkRequestReviewNotFoundError(Exception):
    pass


class WorkRequestReviewPermissionError(Exception):
    pass


class WorkRequestReviewValidationError(Exception):
    pass


def review_department_work_request(
    db: Session,
    request_id: int,
    review_data,
    current_user: User,
):
    work_request = db.get(
        DepartmentWorkRequest,
        request_id,
    )

    if work_request is None:
        raise WorkRequestReviewNotFoundError(
            "Department work request not found."
        )

    if current_user.role.name != "Manager":
        raise WorkRequestReviewPermissionError(
            "Only Managers can review work requests."
        )

    if current_user.department_id != work_request.target_department_id:
        raise WorkRequestReviewPermissionError(
            "You cannot review requests for another department."
        )

    if work_request.status != "pending":
        raise WorkRequestReviewValidationError(
            "Only pending requests can be reviewed."
        )

    if review_data.decision not in ("accepted", "rejected"):
        raise WorkRequestReviewValidationError(
            "Invalid review decision."
        )

    work_request.status = review_data.decision
    work_request.reviewed_by = current_user.id
    work_request.review_comments = review_data.review_comments
    work_request.reviewed_at = datetime.now(timezone.utc)

    db.add(
        AuditLog(
            user_id=current_user.id,
            action=f"department_work_request.{review_data.decision}",
            entity_type="department_work_request",
            entity_id=str(work_request.id),
            details={
                "decision": review_data.decision,
                "requester_id": work_request.requested_by,
                "target_department_id": work_request.target_department_id,
            },
        )
    )

    requester = db.get(User, work_request.requested_by)

    db.add(
        Notification(
            user_id=requester.id,
            title=f"Department support request {review_data.decision}",
            message=(
                f"Your department support request #{work_request.id} "
                f"has been {review_data.decision}."
            ),
            type="success" if review_data.decision == "accepted" else "warning",
        )
    )

    db.commit()
    db.refresh(work_request)

    return work_request