from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    AuditLog,
    Department,
    DepartmentWorkRequest,
    Notification,
    Project,
    Role,
    Task,
    User,
)
from app.schemas.department_work_request import DepartmentWorkRequestCreate


class WorkRequestNotFoundError(Exception):
    pass


class WorkRequestPermissionError(Exception):
    pass


class WorkRequestValidationError(Exception):
    pass


def create_department_work_request(
    db: Session,
    request_data: DepartmentWorkRequestCreate,
    current_user: User,
) -> DepartmentWorkRequest:
    """Create a cross-department support request for a managed project."""

    if current_user.role.name != "Manager":
        raise WorkRequestPermissionError(
            "Only managers can create department work requests."
        )

    task = db.get(Task, request_data.task_id)

    if task is None:
        raise WorkRequestNotFoundError("Task not found.")

    project = db.get(Project, task.project_id)

    if project is None:
        raise WorkRequestNotFoundError("Task project not found.")

    if project.manager_id != current_user.id:
        raise WorkRequestPermissionError(
            "You can only request support for projects you manage."
        )

    if project.department_id is None:
        raise WorkRequestValidationError(
            "The project must belong to a department."
        )

    target_department = db.get(
        Department,
        request_data.target_department_id,
    )

    if target_department is None:
        raise WorkRequestNotFoundError("Target department not found.")

    if target_department.id == project.department_id:
        raise WorkRequestValidationError(
            "The target department must differ from the project's department."
        )

    target_managers = list(
        db.scalars(
            select(User)
            .join(Role, User.role_id == Role.id)
            .where(
                User.department_id == target_department.id,
                User.is_active.is_(True),
                Role.name == "Manager",
            )
        ).all()
    )

    if not target_managers:
        raise WorkRequestValidationError(
            "The target department has no active managers to review this request."
        )

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=current_user.id,
        target_department_id=target_department.id,
        required_skills=request_data.required_skills,
        priority=request_data.priority,
        requested_deadline=request_data.requested_deadline,
        request_notes=request_data.request_notes,
        status="pending",
    )

    db.add(work_request)
    db.flush()

    for manager in target_managers:
        db.add(
            Notification(
                user_id=manager.id,
                title="New department work request",
                message=(
                    f"A new support request (#{work_request.id}) "
                    "requires your department's review."
                ),
                type="info",
            )
        )

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="department_work_request.created",
            entity_type="department_work_request",
            entity_id=str(work_request.id),
            details={
                "task_id": task.id,
                "project_id": project.id,
                "source_department_id": project.department_id,
                "target_department_id": target_department.id,
                "priority": request_data.priority,
                "requested_deadline": (
                    request_data.requested_deadline.isoformat()
                    if request_data.requested_deadline
                    else None
                ),
                "notified_manager_ids": [
                    manager.id for manager in target_managers
                ],
            },
        )
    )

    db.commit()
    db.refresh(work_request)

    return work_request
