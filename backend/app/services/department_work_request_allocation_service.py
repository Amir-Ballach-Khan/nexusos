from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import (
    AuditLog,
    DepartmentWorkRequest,
    DepartmentWorkRequestAssignee,
    Notification,
    Role,
    User,
)


class WorkRequestAllocationNotFoundError(Exception):
    pass


class WorkRequestAllocationPermissionError(Exception):
    pass


class WorkRequestAllocationValidationError(Exception):
    pass

def allocate_department_work_request(
    db: Session,
    request_id: int,
    employee_ids: list[int],
    current_user: User,
):
    work_request = db.get(
        DepartmentWorkRequest,
        request_id,
    )

    if work_request is None:
        raise WorkRequestAllocationNotFoundError(
            "Department work request not found."
        )

    if current_user.role.name != "Manager":
        raise WorkRequestAllocationPermissionError(
            "Only Managers can allocate employees."
        )

    if current_user.department_id != work_request.target_department_id:
        raise WorkRequestAllocationPermissionError(
            "You can only allocate employees from your department."
        )

    if work_request.status != "accepted":
        raise WorkRequestAllocationValidationError(
            "Employees can only be allocated to accepted requests."
        )

    if not employee_ids:
        raise WorkRequestAllocationValidationError(
            "At least one employee must be selected."
        )

    if len(employee_ids) != len(set(employee_ids)):
        raise WorkRequestAllocationValidationError(
            "Duplicate employee IDs were provided."
        )

    employees = list(
        db.scalars(
            select(User)
            .join(Role, User.role_id == Role.id)
            .where(
                User.id.in_(employee_ids),
                User.department_id == work_request.target_department_id,
                User.is_active.is_(True),
                Role.name == "Employee",
            )
        ).all()
    )

    if len(employees) != len(employee_ids):
        raise WorkRequestAllocationValidationError(
            "One or more employees are invalid, inactive, or belong to another department."
        )

    existing_ids = set(
        db.scalars(
            select(DepartmentWorkRequestAssignee.employee_id).where(
                DepartmentWorkRequestAssignee.request_id == request_id,
                DepartmentWorkRequestAssignee.employee_id.in_(employee_ids),
            )
        ).all()
    )

    if existing_ids:
        raise WorkRequestAllocationValidationError(
            "One or more employees are already assigned to this request."
        )

    allocations = []

    for employee in employees:
        allocation = DepartmentWorkRequestAssignee(
            request_id=request_id,
            employee_id=employee.id,
            assigned_by=current_user.id,
        )

        db.add(allocation)
        allocations.append(allocation)

        db.add(
            Notification(
                user_id=employee.id,
                title="New department support assignment",
                message=(
                    f"You have been assigned to department support "
                    f"request #{request_id}."
                ),
                type="info",
            )
        )

    db.flush()

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="department_work_request.employees_allocated",
            entity_type="department_work_request",
            entity_id=str(request_id),
            details={
                "employee_ids": [employee.id for employee in employees],
                "allocated_count": len(allocations),
            },
        )
    )

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise WorkRequestAllocationValidationError(
            "An employee assignment already exists or violates a database constraint."
        )

    for allocation in allocations:
        db.refresh(allocation)

    return allocations