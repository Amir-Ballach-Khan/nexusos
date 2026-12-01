from sqlalchemy import select

from app.models import (
    AuditLog,
    DepartmentWorkRequest,
    DepartmentWorkRequestAssignee,
    Notification,
    Project,
    Task,
)
from app.services.department_work_request_allocation_service import (
    allocate_department_work_request,
)


def test_hr_manager_can_allocate_multiple_hr_employees(
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from app.models import Role, User

    employee_role = db_session.scalar(
      select(Role).where(Role.name == "Employee")
    )

    if employee_role is None:
         employee_role = Role(
          name="Employee",
          description="Standard employee role",
        )
    db_session.add(employee_role)
    db_session.flush()

    employee_one = User(
        full_name="HR Employee One",
        email="hr.employee.one@example.com",
        hashed_password="test-password",
        role_id=employee_role.id,
        department_id=other_department.id,
        is_active=True,
    )

    employee_two = User(
        full_name="HR Employee Two",
        email="hr.employee.two@example.com",
        hashed_password="test-password",
        role_id=employee_role.id,
        department_id=other_department.id,
        is_active=True,
    )

    db_session.add_all([employee_one, employee_two])
    db_session.flush()

    project = Project(
        name="Employee Allocation Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="HR Support Allocation Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="HR employees required.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    allocations = allocate_department_work_request(
        db=db_session,
        request_id=work_request.id,
        employee_ids=[employee_one.id, employee_two.id],
        current_user=hr_manager,
    )

    assert len(allocations) == 2

    allocated_employee_ids = {
        allocation.employee_id
        for allocation in allocations
    }

    assert allocated_employee_ids == {
        employee_one.id,
        employee_two.id,
    }

    for allocation in allocations:
        assert allocation.status == "assigned"
        assert allocation.progress == 0
        assert allocation.assigned_by == hr_manager.id

    notifications = db_session.scalars(
        select(Notification).where(
            Notification.user_id.in_(
                [employee_one.id, employee_two.id]
            ),
            Notification.title == "New department support assignment",
        )
    ).all()

    assert len(notifications) == 2

    audit_log = db_session.scalar(
        select(AuditLog).where(
            AuditLog.action
            == "department_work_request.employees_allocated",
            AuditLog.entity_id == str(work_request.id),
        )
    )

    assert audit_log is not None

import pytest

from app.services.department_work_request_allocation_service import (
    WorkRequestAllocationValidationError,
)


def test_manager_cannot_allocate_employee_from_another_department(
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from app.models import Role, User

    employee_role = db_session.scalar(
        select(Role).where(Role.name == "Employee")
    )

    if employee_role is None:
        employee_role = Role(
            name="Employee",
            description="Standard employee role",
        )
        db_session.add(employee_role)
        db_session.flush()

    it_employee = User(
        full_name="IT Employee",
        email="it.allocation.test@example.com",
        hashed_password="test-password",
        role_id=employee_role.id,
        department_id=department.id,
        is_active=True,
    )

    db_session.add(it_employee)
    db_session.flush()

    project = Project(
        name="Department Isolation Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Department Isolation Task",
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
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    with pytest.raises(WorkRequestAllocationValidationError):
        allocate_department_work_request(
            db=db_session,
            request_id=work_request.id,
            employee_ids=[it_employee.id],
            current_user=hr_manager,
        )

    assignment = db_session.scalar(
        select(DepartmentWorkRequestAssignee).where(
            DepartmentWorkRequestAssignee.request_id == work_request.id,
            DepartmentWorkRequestAssignee.employee_id == it_employee.id,
        )
    )

    assert assignment is None

def test_employee_cannot_be_assigned_twice_to_same_request(
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from app.models import Role, User

    employee_role = db_session.scalar(
        select(Role).where(Role.name == "Employee")
    )

    if employee_role is None:
        employee_role = Role(
            name="Employee",
            description="Standard employee role",
        )
        db_session.add(employee_role)
        db_session.flush()

    employee = User(
        full_name="Duplicate Assignment Employee",
        email="duplicate.assignment@example.com",
        hashed_password="test-password",
        role_id=employee_role.id,
        department_id=other_department.id,
        is_active=True,
    )
    db_session.add(employee)
    db_session.flush()

    project = Project(
        name="Duplicate Assignment Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Duplicate Assignment Task",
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
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    first_allocation = allocate_department_work_request(
        db=db_session,
        request_id=work_request.id,
        employee_ids=[employee.id],
        current_user=hr_manager,
    )

    assert len(first_allocation) == 1

    with pytest.raises(WorkRequestAllocationValidationError):
        allocate_department_work_request(
            db=db_session,
            request_id=work_request.id,
            employee_ids=[employee.id],
            current_user=hr_manager,
        )

    assignments = db_session.scalars(
        select(DepartmentWorkRequestAssignee).where(
            DepartmentWorkRequestAssignee.request_id == work_request.id,
            DepartmentWorkRequestAssignee.employee_id == employee.id,
        )
    ).all()

    assert len(assignments) == 1

def test_inactive_employee_cannot_be_allocated(
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from app.models import Role, User

    employee_role = db_session.scalar(
        select(Role).where(Role.name == "Employee")
    )

    if employee_role is None:
        employee_role = Role(
            name="Employee",
            description="Standard employee role",
        )
        db_session.add(employee_role)
        db_session.flush()

    inactive_employee = User(
        full_name="Inactive HR Employee",
        email="inactive.hr.employee@example.com",
        hashed_password="test-password",
        role_id=employee_role.id,
        department_id=other_department.id,
        is_active=False,
    )

    db_session.add(inactive_employee)
    db_session.flush()

    project = Project(
        name="Inactive Employee Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Inactive Employee Task",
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
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    with pytest.raises(WorkRequestAllocationValidationError):
        allocate_department_work_request(
            db=db_session,
            request_id=work_request.id,
            employee_ids=[inactive_employee.id],
            current_user=hr_manager,
        )

    assignment = db_session.scalar(
        select(DepartmentWorkRequestAssignee).where(
            DepartmentWorkRequestAssignee.request_id == work_request.id,
            DepartmentWorkRequestAssignee.employee_id == inactive_employee.id,
        )
    )

    assert assignment is None