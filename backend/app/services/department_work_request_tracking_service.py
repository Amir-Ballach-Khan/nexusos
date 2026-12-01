
from sqlalchemy.orm import Session

from app.models.department_work_request import DepartmentWorkRequest
from app.models.department_work_request_assignee import (
    DepartmentWorkRequestAssignee,
)
from app.models.user import User


class WorkRequestTrackingNotFoundError(Exception):
    pass


class WorkRequestTrackingPermissionError(Exception):
    pass


def get_department_work_request_progress_summary(
    db: Session,
    request_id: int,
    current_user: User,
):
    work_request = db.get(DepartmentWorkRequest, request_id)

    if work_request is None:
        raise WorkRequestTrackingNotFoundError(
            "Department work request not found."
        )

    role_name = current_user.role.name

    # Admin can view any request summary.
    if role_name == "Admin":
        pass

    # Managers can view summaries only if they are
    # the requester or belong to the target department.
    elif role_name == "Manager":
        is_requester = work_request.requested_by == current_user.id
        is_target_manager = (
            work_request.target_department_id
            == current_user.department_id
        )

        if not is_requester and not is_target_manager:
            raise WorkRequestTrackingPermissionError(
                "You are not authorized to view this request."
            )

    else:
        raise WorkRequestTrackingPermissionError(
            "You are not authorized to view this request."
        )

    assignments = (
        db.query(DepartmentWorkRequestAssignee)
        .filter(
            DepartmentWorkRequestAssignee.request_id == request_id,
            DepartmentWorkRequestAssignee.status != "removed",
        )
        .all()
    )

    total_assignees = len(assignments)

    completed_assignees = sum(
        1 for assignment in assignments
        if assignment.status == "completed"
    )

    average_progress = (
        round(
            sum(assignment.progress for assignment in assignments)
            / total_assignees,
            2,
        )
        if total_assignees > 0
        else 0
    )

    return {
        "request_id": work_request.id,
        "request_status": work_request.status,
        "total_assignees": total_assignees,
        "completed_assignees": completed_assignees,
        "average_progress": average_progress,
    }


def get_department_work_request_assignments(
    db: Session,
    request_id: int,
    current_user: User,
):
    work_request = db.get(DepartmentWorkRequest, request_id)

    if work_request is None:
        raise WorkRequestTrackingNotFoundError(
            "Department work request not found."
        )

    role_name = current_user.role.name

    # Admin can view assignments across all departments.
    if role_name == "Admin":
        pass

    # Only Managers belonging to the receiving department
    # can view individual employee assignments.
    elif role_name == "Manager":
        if (
            current_user.department_id
            != work_request.target_department_id
        ):
            raise WorkRequestTrackingPermissionError(
                "Only the receiving department Manager can view assignments."
            )

    else:
        raise WorkRequestTrackingPermissionError(
            "You are not authorized to view individual assignments."
        )

    results = (
        db.query(
            DepartmentWorkRequestAssignee,
            User.full_name,
        )
        .join(
            User,
            User.id == DepartmentWorkRequestAssignee.employee_id,
        )
        .filter(
            DepartmentWorkRequestAssignee.request_id == request_id,
            DepartmentWorkRequestAssignee.status != "removed",
        )
        .order_by(User.full_name)
        .all()
    )

    return [
        {
            "id": assignment.id,
            "request_id": assignment.request_id,
            "employee_id": assignment.employee_id,
            "employee_name": employee_name,
            "status": assignment.status,
            "progress": assignment.progress,
            "assigned_at": assignment.assigned_at,
            "updated_at": assignment.updated_at,
        }
        for assignment, employee_name in results
    ]


def get_my_department_work_assignments(
    db: Session,
    current_user: User,
):
    if current_user.role.name != "Employee":
        raise WorkRequestTrackingPermissionError(
            "Only employees can access their personal assignments."
        )

    results = (
        db.query(
            DepartmentWorkRequestAssignee,
            DepartmentWorkRequest,
        )
        .join(
            DepartmentWorkRequest,
            DepartmentWorkRequest.id
            == DepartmentWorkRequestAssignee.request_id,
        )
        .filter(
            DepartmentWorkRequestAssignee.employee_id
            == current_user.id,
            DepartmentWorkRequestAssignee.status != "removed",
        )
        .order_by(
            DepartmentWorkRequestAssignee.assigned_at.desc()
        )
        .all()
    )

    return [
        {
            "assignment_id": assignment.id,
            "request_id": work_request.id,
            "request_status": work_request.status,
            "required_skills": work_request.required_skills,
            "priority": work_request.priority,
            "requested_deadline": work_request.requested_deadline,
            "request_notes": work_request.request_notes,
            "assignment_status": assignment.status,
            "progress": assignment.progress,
            "assigned_at": assignment.assigned_at,
            "updated_at": assignment.updated_at,
        }
        for assignment, work_request in results
    ]
