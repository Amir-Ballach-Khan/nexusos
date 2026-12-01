from app.models import (
    DepartmentWorkRequestAssignee,
    Project,
    Task,
    DepartmentWorkRequest,
)
from app.services.department_work_request_progress_service import (
    update_department_work_request_progress,
    WorkRequestProgressPermissionError,
    WorkRequestProgressValidationError,
)


def test_employee_can_update_own_assignment_progress(
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from app.models import Role, User

    employee_role = db_session.query(Role).filter(
        Role.name == "Employee"
    ).first()

    if employee_role is None:
        employee_role = Role(
            name="Employee",
            description="Standard employee role",
        )
        db_session.add(employee_role)
        db_session.flush()

    employee = User(
        full_name="Progress Test Employee",
        email="progress.test.employee@example.com",
        hashed_password="test-password",
        role_id=employee_role.id,
        department_id=other_department.id,
        is_active=True,
    )
    db_session.add(employee)
    db_session.flush()

    project = Project(
        name="Progress Test Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Progress Test Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Progress tracking test.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    assignment = DepartmentWorkRequestAssignee(
        request_id=work_request.id,
        employee_id=employee.id,
        assigned_by=hr_manager.id,
        status="assigned",
        progress=0,
    )
    db_session.add(assignment)
    db_session.flush()

    result = update_department_work_request_progress(
        db=db_session,
        assignment_id=assignment.id,
        progress=50,
        current_user=employee,
    )

    assert result.progress == 50
    assert result.status == "in_progress"

    result = update_department_work_request_progress(
        db=db_session,
        assignment_id=assignment.id,
        progress=100,
        current_user=employee,
    )

    assert result.progress == 100
    assert result.status == "completed"

    with pytest.raises(WorkRequestProgressValidationError):
        update_department_work_request_progress(
            db=db_session,
            assignment_id=assignment.id,
            progress=50,
            current_user=employee,
        )

    assert assignment.progress == 100
    assert assignment.status == "completed"

import pytest

from app.services.department_work_request_progress_service import (
    WorkRequestProgressPermissionError,
)


def test_employee_cannot_update_another_employees_assignment(
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from app.models import Role, User

    employee_role = db_session.query(Role).filter(
        Role.name == "Employee"
    ).first()

    if employee_role is None:
        employee_role = Role(
            name="Employee",
            description="Standard employee role",
        )
        db_session.add(employee_role)
        db_session.flush()

    employee_one = User(
        full_name="Assignment Owner",
        email="assignment.owner@example.com",
        hashed_password="test-password",
        role_id=employee_role.id,
        department_id=other_department.id,
        is_active=True,
    )

    employee_two = User(
        full_name="Unauthorized Employee",
        email="unauthorized.progress@example.com",
        hashed_password="test-password",
        role_id=employee_role.id,
        department_id=other_department.id,
        is_active=True,
    )

    db_session.add_all([employee_one, employee_two])
    db_session.flush()

    project = Project(
        name="Progress Authorization Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Progress Authorization Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Progress authorization test.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    assignment = DepartmentWorkRequestAssignee(
        request_id=work_request.id,
        employee_id=employee_one.id,
        assigned_by=hr_manager.id,
        status="assigned",
        progress=0,
    )
    db_session.add(assignment)
    db_session.flush()

    with pytest.raises(WorkRequestProgressPermissionError):
        update_department_work_request_progress(
            db=db_session,
            assignment_id=assignment.id,
            progress=75,
            current_user=employee_two,
        )

    assert assignment.progress == 0
    assert assignment.status == "assigned"

def test_removed_assignment_cannot_be_updated(
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from app.models import Role, User

    employee_role = db_session.query(Role).filter(
        Role.name == "Employee"
    ).first()

    if employee_role is None:
        employee_role = Role(
            name="Employee",
            description="Standard employee role",
        )
        db_session.add(employee_role)
        db_session.flush()

    employee = User(
        full_name="Removed Assignment Employee",
        email="removed.assignment@example.com",
        hashed_password="test-password",
        role_id=employee_role.id,
        department_id=other_department.id,
        is_active=True,
    )
    db_session.add(employee)
    db_session.flush()

    project = Project(
        name="Removed Assignment Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Removed Assignment Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Removed assignment test.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    assignment = DepartmentWorkRequestAssignee(
        request_id=work_request.id,
        employee_id=employee.id,
        assigned_by=hr_manager.id,
        status="removed",
        progress=0,
    )
    db_session.add(assignment)
    db_session.flush()

    with pytest.raises(WorkRequestProgressValidationError):
        update_department_work_request_progress(
            db=db_session,
            assignment_id=assignment.id,
            progress=50,
            current_user=employee,
        )

    assert assignment.progress == 0
    assert assignment.status == "removed"


def test_request_is_fulfilled_only_after_all_employees_complete(
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from app.models import Role, User, Notification, AuditLog

    employee_role = db_session.query(Role).filter(
        Role.name == "Employee"
    ).first()

    if employee_role is None:
        employee_role = Role(
            name="Employee",
            description="Standard employee role",
        )
        db_session.add(employee_role)
        db_session.flush()

    employee_one = User(
        full_name="Fulfilment Employee One",
        email="fulfilment.one@example.com",
        hashed_password="test-password",
        role_id=employee_role.id,
        department_id=other_department.id,
        is_active=True,
    )

    employee_two = User(
        full_name="Fulfilment Employee Two",
        email="fulfilment.two@example.com",
        hashed_password="test-password",
        role_id=employee_role.id,
        department_id=other_department.id,
        is_active=True,
    )

    db_session.add_all([employee_one, employee_two])
    db_session.flush()

    project = Project(
        name="Fulfilment Test Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Fulfilment Test Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Test automatic fulfilment.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    assignment_one = DepartmentWorkRequestAssignee(
        request_id=work_request.id,
        employee_id=employee_one.id,
        assigned_by=hr_manager.id,
        status="assigned",
        progress=0,
    )

    assignment_two = DepartmentWorkRequestAssignee(
        request_id=work_request.id,
        employee_id=employee_two.id,
        assigned_by=hr_manager.id,
        status="assigned",
        progress=0,
    )

    db_session.add_all([assignment_one, assignment_two])
    db_session.flush()

    # First employee completes their assignment.
    update_department_work_request_progress(
        db=db_session,
        assignment_id=assignment_one.id,
        progress=100,
        current_user=employee_one,
    )

    db_session.refresh(work_request)

    assert work_request.status == "accepted"

    # Second employee completes their assignment.
    update_department_work_request_progress(
        db=db_session,
        assignment_id=assignment_two.id,
        progress=100,
        current_user=employee_two,
    )

    db_session.refresh(work_request)

    assert work_request.status == "fulfilled"

    fulfilment_audit = db_session.query(AuditLog).filter(
        AuditLog.action == "department_work_request.fulfilled",
        AuditLog.entity_id == str(work_request.id),
    ).first()

    assert fulfilment_audit is not None

    fulfilment_notification = db_session.query(Notification).filter(
        Notification.user_id == it_manager.id,
        Notification.title == "Department support request fulfilled",
    ).first()

    assert fulfilment_notification is not None
