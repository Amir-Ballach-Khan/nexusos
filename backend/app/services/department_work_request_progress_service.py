from sqlalchemy.orm import Session

from app.models import (
    AuditLog,
    DepartmentWorkRequest,
    DepartmentWorkRequestAssignee,
    Notification,
    User,
)


class WorkRequestProgressNotFoundError(Exception):
    pass


class WorkRequestProgressPermissionError(Exception):
    pass


class WorkRequestProgressValidationError(Exception):
    pass

def update_department_work_request_progress(
    db: Session,
    assignment_id: int,
    progress: int,
    current_user: User,
):
    assignment = db.get(
        DepartmentWorkRequestAssignee,
        assignment_id,
    )

    if assignment is None:
        raise WorkRequestProgressNotFoundError(
            "Department work assignment not found."
        )

    if assignment.employee_id != current_user.id:
        raise WorkRequestProgressPermissionError(
            "You can only update your own assignments."
        )

    if assignment.status == "removed":
        raise WorkRequestProgressValidationError(
            "Removed assignments cannot be updated."
        )

    if assignment.status == "completed":
        raise WorkRequestProgressValidationError(
            "Completed assignments cannot be updated."
        )

    if not isinstance(progress, int) or isinstance(progress, bool):
        raise WorkRequestProgressValidationError(
            "Progress must be an integer."
        )

    if progress < 0 or progress > 100:
        raise WorkRequestProgressValidationError(
            "Progress must be between 0 and 100."
        )

    assignment.progress = progress

    if progress == 0:
        assignment.status = "assigned"
    elif progress == 100:
        assignment.status = "completed"
    else:
        assignment.status = "in_progress"

    # Check whether all active assignments are completed.
    work_request = db.get(
        DepartmentWorkRequest,
        assignment.request_id,
    )

    active_assignments = (
        db.query(DepartmentWorkRequestAssignee)
        .filter(
            DepartmentWorkRequestAssignee.request_id == work_request.id,
            DepartmentWorkRequestAssignee.status != "removed",
        )
        .all()
    )

    if (
        work_request.status == "accepted"
        and active_assignments
        and all(
            item.status == "completed"
            for item in active_assignments
        )
    ):
        work_request.status = "fulfilled"

    db.add(
        AuditLog(
                user_id=current_user.id,
                action="department_work_request.fulfilled",
                entity_type="department_work_request",
                entity_id=str(work_request.id),
                details={
                    "completed_by": current_user.id,
                    "total_assignments": len(active_assignments),
                },
        )
    )

    requester = db.get(User, work_request.requested_by)

    db.add(
        Notification(
                user_id=requester.id,
                title="Department support request fulfilled",
                message=(
                    f"Your department support request "
                    f"#{work_request.id} has been fulfilled."
                ),
                type="success",
        )
    )

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="department_work_request.progress_updated",
            entity_type="department_work_request_assignee",
            entity_id=str(assignment.id),
            details={
                "request_id": assignment.request_id,
                "employee_id": assignment.employee_id,
                "progress": progress,
                "status": assignment.status,
            },
        )
    )

    db.commit()
    db.refresh(assignment)

    return assignment
