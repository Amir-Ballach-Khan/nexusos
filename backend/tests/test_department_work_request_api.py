
import pytest


def test_it_manager_can_create_hr_support_request(
    client,
    db_session,
    it_manager,
    hr_manager,
    department,
    other_department,
):
    from app.core.security import create_access_token
    from app.models import (
        Project,
        Task,
        Notification,
        DepartmentWorkRequest,
        AuditLog,
    )

    project = Project(
        name="NexusOS Internal Project",
        description="Integration test project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Build employee management module",
        description="Implement employee management",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    token = create_access_token(subject=str(it_manager.id))

    response = client.post(
        "/api/v1/department-work-requests/",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "task_id": task.id,
            "target_department_id": other_department.id,
            "required_skills": "HR coordination and employee onboarding",
            "priority": "high",
            "requested_deadline": "2026-12-15",
            "request_notes": "We need HR support for employee onboarding.",
        },
    )

    assert response.status_code == 201

    response_data = response.json()

    assert response_data["task_id"] == task.id
    assert response_data["requested_by"] == it_manager.id
    assert response_data["target_department_id"] == other_department.id
    assert response_data["status"] == "pending"
    assert response_data["priority"] == "high"

    work_request = db_session.query(DepartmentWorkRequest).filter_by(
        id=response_data["id"]
    ).first()

    assert work_request is not None

    notification = db_session.query(Notification).filter_by(
        user_id=hr_manager.id,
        title="New department work request",
    ).first()

    assert notification is not None

    audit_log = db_session.query(AuditLog).filter_by(
        action="department_work_request.created",
        entity_id=str(work_request.id),
    ).first()

    assert audit_log is not None


def test_employee_cannot_create_department_work_request(
    client,
    db_session,
    test_user,
    other_department,
):
    from app.core.security import create_access_token

    token = create_access_token(subject=str(test_user.id))

    response = client.post(
        "/api/v1/department-work-requests/",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "task_id": 1,
            "target_department_id": other_department.id,
            "required_skills": "HR coordination",
            "priority": "medium",
            "request_notes": "Test unauthorized request.",
        },
    )

    assert response.status_code == 403


def test_clarification_api_workflow(
    client,
    db_session,
    it_manager,
    hr_manager,
    department,
    other_department,
):
    from app.core.security import create_access_token
    from app.models import (
        Project,
        Task,
        DepartmentWorkRequest,
        DepartmentWorkRequestClarification,
    )

    project = Project(
        name="API Clarification Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Employee onboarding",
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

    hr_token = create_access_token(subject=str(hr_manager.id))
    it_token = create_access_token(subject=str(it_manager.id))

    # HR Manager requests clarification.
    question_response = client.post(
        f"/api/v1/department-work-requests/{work_request.id}/clarifications",
        headers={"Authorization": f"Bearer {hr_token}"},
        json={
            "message": "How many employees require onboarding?"
        },
    )

    assert question_response.status_code == 201
    assert question_response.json()["message_type"] == "question"

    assert work_request.status == "information_requested"

    # IT Manager responds.
    answer_response = client.post(
        f"/api/v1/department-work-requests/{work_request.id}/clarifications/respond",
        headers={"Authorization": f"Bearer {it_token}"},
        json={
            "message": "Five employees require onboarding."
        },
    )

    assert answer_response.status_code == 201
    assert answer_response.json()["message_type"] == "response"

    assert work_request.status == "pending"

    # Both participants can retrieve the conversation.
    history_response = client.get(
        f"/api/v1/department-work-requests/{work_request.id}/clarifications",
        headers={"Authorization": f"Bearer {it_token}"},
    )

    assert history_response.status_code == 200
    assert len(history_response.json()) == 2

    # Verify that both messages exist in the database.
    history = (
        db_session.query(DepartmentWorkRequestClarification)
        .filter_by(request_id=work_request.id)
        .all()
    )

    assert len(history) == 2


def test_employee_cannot_access_clarification_api(
    client,
    db_session,
    it_manager,
    test_user,
    department,
    other_department,
):
    from app.core.security import create_access_token
    from app.models import Project, Task, DepartmentWorkRequest

    project = Project(
        name="Clarification Security Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Security test task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Security test request",
        status="information_requested",
    )
    db_session.add(work_request)
    db_session.flush()

    employee_token = create_access_token(
        subject=str(test_user.id)
    )

    headers = {
        "Authorization": f"Bearer {employee_token}"
    }

    # Employee cannot request clarification.
    question_response = client.post(
        f"/api/v1/department-work-requests/{work_request.id}/clarifications",
        headers=headers,
        json={"message": "Please provide more details."},
    )

    assert question_response.status_code == 403

    # Employee cannot respond to clarification.
    answer_response = client.post(
        f"/api/v1/department-work-requests/{work_request.id}/clarifications/respond",
        headers=headers,
        json={"message": "Here are the requested details."},
    )

    assert answer_response.status_code == 403

    # Employee cannot view clarification history.
    history_response = client.get(
        f"/api/v1/department-work-requests/{work_request.id}/clarifications",
        headers=headers,
    )

    assert history_response.status_code == 403

def test_hr_manager_can_accept_support_request_through_api(
    client,
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from app.core.security import create_access_token
    from app.models import Project, Task, DepartmentWorkRequest

    project = Project(
        name="API Review Test Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="API Review Test Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="HR support needed.",
        status="pending",
    )
    db_session.add(work_request)
    db_session.flush()

    token = create_access_token(
        subject=str(hr_manager.id)
    )

    response = client.post(
        f"/api/v1/department-work-requests/{work_request.id}/review",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "decision": "accepted",
            "review_comments": "HR accepts the request.",
        },
    )

    assert response.status_code == 200
    assert response.json()["status"] == "accepted"
    assert response.json()["reviewed_by"] == hr_manager.id

def test_requesting_manager_cannot_review_own_request(
    client,
    db_session,
    department,
    other_department,
    it_manager,
):
    from app.core.security import create_access_token
    from app.models import Project, Task, DepartmentWorkRequest

    project = Project(
        name="API Authorization Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Authorization Test Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="HR support needed.",
        status="pending",
    )
    db_session.add(work_request)
    db_session.flush()

    token = create_access_token(
        subject=str(it_manager.id)
    )

    response = client.post(
        f"/api/v1/department-work-requests/{work_request.id}/review",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "decision": "accepted",
            "review_comments": "Unauthorized attempt.",
        },
    )

    assert response.status_code == 403

    db_session.refresh(work_request)
    assert work_request.status == "pending"

def test_unauthenticated_user_cannot_review_request(
    client,
    db_session,
    department,
    other_department,
    it_manager,
):
    from app.models import Project, Task, DepartmentWorkRequest

    project = Project(
        name="Unauthenticated Review Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Unauthenticated Review Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Support requested.",
        status="pending",
    )
    db_session.add(work_request)
    db_session.flush()

    response = client.post(
        f"/api/v1/department-work-requests/{work_request.id}/review",
        json={
            "decision": "accepted",
            "review_comments": "Unauthorized attempt.",
        },
    )

    assert response.status_code == 401

    db_session.refresh(work_request)
    assert work_request.status == "pending"

def test_hr_manager_can_allocate_employees_through_api(
    client,
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from sqlalchemy import select

    from app.core.security import create_access_token
    from app.models import (
        DepartmentWorkRequest,
        DepartmentWorkRequestAssignee,
        Project,
        Role,
        Task,
        User,
    )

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
        full_name="API Allocation Employee",
        email="api.allocation.employee@example.com",
        hashed_password="test-password",
        role_id=employee_role.id,
        department_id=other_department.id,
        is_active=True,
    )
    db_session.add(employee)
    db_session.flush()

    project = Project(
        name="API Allocation Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="API Allocation Task",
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

    token = create_access_token(
        subject=str(hr_manager.id)
    )

    response = client.post(
        f"/api/v1/department-work-requests/{work_request.id}/allocate",
        headers={"Authorization": f"Bearer {token}"},
        json={"employee_ids": [employee.id]},
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["employee_id"] == employee.id
    assert response.json()[0]["status"] == "assigned"

    assignment = db_session.scalar(
        select(DepartmentWorkRequestAssignee).where(
            DepartmentWorkRequestAssignee.request_id == work_request.id,
            DepartmentWorkRequestAssignee.employee_id == employee.id,
        )
    )

    assert assignment is not None
    assert assignment.assigned_by == hr_manager.id

def test_requesting_manager_cannot_allocate_employees(
    client,
    db_session,
    department,
    other_department,
    it_manager,
):
    from sqlalchemy import select

    from app.core.security import create_access_token
    from app.models import (
        DepartmentWorkRequest,
        Project,
        Role,
        Task,
        User,
    )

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
        full_name="Unauthorized Allocation Employee",
        email="unauthorized.allocation@example.com",
        hashed_password="test-password",
        role_id=employee_role.id,
        department_id=other_department.id,
        is_active=True,
    )
    db_session.add(employee)
    db_session.flush()

    project = Project(
        name="Unauthorized Allocation Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Unauthorized Allocation Task",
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

    token = create_access_token(
        subject=str(it_manager.id)
    )

    response = client.post(
        f"/api/v1/department-work-requests/{work_request.id}/allocate",
        headers={"Authorization": f"Bearer {token}"},
        json={"employee_ids": [employee.id]},
    )

    assert response.status_code == 403

def test_employee_cannot_allocate_department_work_request(
    client,
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
    test_user,
):
    from app.core.security import create_access_token
    from app.models import Project, Task, DepartmentWorkRequest

    project = Project(
        name="Employee Allocation Security Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Employee Allocation Security Task",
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

    token = create_access_token(
        subject=str(test_user.id)
    )

    response = client.post(
        f"/api/v1/department-work-requests/{work_request.id}/allocate",
        headers={"Authorization": f"Bearer {token}"},
        json={"employee_ids": [hr_manager.id]},
    )

    assert response.status_code == 403

def test_employee_can_update_own_assignment_progress_through_api(
    client,
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from sqlalchemy import select

    from app.core.security import create_access_token
    from app.models import (
        DepartmentWorkRequest,
        DepartmentWorkRequestAssignee,
        Project,
        Role,
        Task,
        User,
    )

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
        full_name="API Progress Employee",
        email="api.progress.employee@example.com",
        hashed_password="test-password",
        role_id=employee_role.id,
        department_id=other_department.id,
        is_active=True,
    )
    db_session.add(employee)
    db_session.flush()

    project = Project(
        name="API Progress Test Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="API Progress Test Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Progress API test.",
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

    token = create_access_token(
        subject=str(employee.id)
    )

    response = client.patch(
        f"/api/v1/department-work-requests/assignments/{assignment.id}/progress",
        headers={"Authorization": f"Bearer {token}"},
        json={"progress": 60},
    )

    assert response.status_code == 200
    assert response.json()["progress"] == 60
    assert response.json()["status"] == "in_progress"

    db_session.refresh(assignment)
    assert assignment.progress == 60

def test_employee_cannot_update_another_employees_progress_through_api(
    client,
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from sqlalchemy import select

    from app.core.security import create_access_token
    from app.models import (
        DepartmentWorkRequest,
        DepartmentWorkRequestAssignee,
        Project,
        Role,
        Task,
        User,
    )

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
        full_name="Assignment Owner API",
        email="assignment.owner.api@example.com",
        hashed_password="test-password",
        role_id=employee_role.id,
        department_id=other_department.id,
        is_active=True,
    )

    employee_two = User(
        full_name="Unauthorized API Employee",
        email="unauthorized.api.progress@example.com",
        hashed_password="test-password",
        role_id=employee_role.id,
        department_id=other_department.id,
        is_active=True,
    )

    db_session.add_all([employee_one, employee_two])
    db_session.flush()

    project = Project(
        name="API Progress Ownership Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="API Progress Ownership Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="API ownership test.",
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

    token = create_access_token(
        subject=str(employee_two.id)
    )

    response = client.patch(
        f"/api/v1/department-work-requests/assignments/{assignment.id}/progress",
        headers={"Authorization": f"Bearer {token}"},
        json={"progress": 80},
    )

    assert response.status_code == 403

    db_session.refresh(assignment)
    assert assignment.progress == 0
    assert assignment.status == "assigned"

def test_progress_api_rejects_values_outside_range(
    client,
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from app.core.security import create_access_token
    from app.models import (
        DepartmentWorkRequest,
        DepartmentWorkRequestAssignee,
        Project,
        Role,
        Task,
        User,
    )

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
        full_name="Progress Validation Employee",
        email="progress.validation@example.com",
        hashed_password="test-password",
        role_id=employee_role.id,
        department_id=other_department.id,
        is_active=True,
    )
    db_session.add(employee)
    db_session.flush()

    project = Project(
        name="Progress Validation Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Progress Validation Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Progress validation test.",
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

    token = create_access_token(
        subject=str(employee.id)
    )

    response = client.patch(
        f"/api/v1/department-work-requests/assignments/{assignment.id}/progress",
        headers={"Authorization": f"Bearer {token}"},
        json={"progress": 150},
    )

    assert response.status_code == 422

    db_session.refresh(assignment)
    assert assignment.progress == 0


def test_requesting_manager_can_view_aggregate_progress_through_api(
    client,
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
    other_department_employee,
):
    from app.core.security import create_access_token
    from app.models import (
        Project,
        Task,
        DepartmentWorkRequest,
        DepartmentWorkRequestAssignee,
    )

    project = Project(
        name="API Tracking Test Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="API Tracking Test Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Tracking API test.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    assignment = DepartmentWorkRequestAssignee(
        request_id=work_request.id,
        employee_id=other_department_employee.id,
        assigned_by=hr_manager.id,
        status="in_progress",
        progress=65,
    )
    db_session.add(assignment)
    db_session.flush()

    token = create_access_token(
        subject=str(it_manager.id)
    )

    response = client.get(
        f"/api/v1/department-work-requests/{work_request.id}/progress",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["request_id"] == work_request.id
    assert data["request_status"] == "accepted"
    assert data["total_assignees"] == 1
    assert data["completed_assignees"] == 0
    assert data["average_progress"] == 65

    # Employee-level information must not be exposed.
    assert "employee_id" not in data
    assert "employee_name" not in data
    assert "assigned_by" not in data


def test_receiving_manager_can_view_aggregate_progress_through_api(
    client,
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from app.core.security import create_access_token
    from app.models import (
        Project,
        Task,
        DepartmentWorkRequest,
    )

    project = Project(
        name="Receiving Manager Tracking Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Receiving Manager Tracking Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Receiving manager tracking test.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    token = create_access_token(
        subject=str(hr_manager.id)
    )

    response = client.get(
        f"/api/v1/department-work-requests/{work_request.id}/progress",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["request_id"] == work_request.id
    assert data["request_status"] == "accepted"
    assert data["total_assignees"] == 0
    assert data["completed_assignees"] == 0
    assert data["average_progress"] == 0


def test_unrelated_manager_cannot_view_progress_through_api(
    client,
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from app.core.security import create_access_token
    from app.models import (
        Department,
        User,
        Project,
        Task,
        DepartmentWorkRequest,
    )

    finance_department = Department(
        name="Finance API Tracking",
        description="Tracking authorization test",
    )
    db_session.add(finance_department)
    db_session.flush()

    unrelated_manager = User(
        full_name="Finance Tracking Manager",
        email="finance.tracking.api@example.com",
        hashed_password="test-password",
        role_id=hr_manager.role_id,
        department_id=finance_department.id,
        is_active=True,
    )
    db_session.add(unrelated_manager)
    db_session.flush()

    project = Project(
        name="Unrelated Manager Tracking Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Unrelated Manager Tracking Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Authorization test.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    token = create_access_token(
        subject=str(unrelated_manager.id)
    )

    response = client.get(
        f"/api/v1/department-work-requests/{work_request.id}/progress",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_employee_cannot_view_request_progress_through_api(
    client,
    db_session,
    department,
    other_department,
    it_manager,
    test_user,
):
    from app.core.security import create_access_token
    from app.models import (
        Project,
        Task,
        DepartmentWorkRequest,
    )

    project = Project(
        name="Employee Tracking Security Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Employee Tracking Security Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Employee access security test.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    token = create_access_token(
        subject=str(test_user.id)
    )

    response = client.get(
        f"/api/v1/department-work-requests/{work_request.id}/progress",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_unauthenticated_user_cannot_view_request_progress(
    client,
    db_session,
    department,
    other_department,
    it_manager,
):
    from app.models import (
        Project,
        Task,
        DepartmentWorkRequest,
    )

    project = Project(
        name="Unauthenticated Tracking Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Unauthenticated Tracking Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Authentication test.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    response = client.get(
        f"/api/v1/department-work-requests/{work_request.id}/progress"
    )

    assert response.status_code == 401


def test_receiving_manager_can_view_individual_assignments(
    client,
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
    other_department_employee,
):
    from app.core.security import create_access_token
    from app.models import (
        Project,
        Task,
        DepartmentWorkRequest,
        DepartmentWorkRequestAssignee,
    )

    project = Project(
        name="Assignment Visibility Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Assignment Visibility Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Assignment visibility test.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    assignment = DepartmentWorkRequestAssignee(
        request_id=work_request.id,
        employee_id=other_department_employee.id,
        assigned_by=hr_manager.id,
        status="in_progress",
        progress=70,
    )
    db_session.add(assignment)
    db_session.flush()

    token = create_access_token(
        subject=str(hr_manager.id)
    )

    response = client.get(
        f"/api/v1/department-work-requests/{work_request.id}/assignments",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 1
    assert data[0]["id"] == assignment.id
    assert data[0]["employee_id"] == other_department_employee.id
    assert data[0]["employee_name"] == other_department_employee.full_name
    assert data[0]["status"] == "in_progress"
    assert data[0]["progress"] == 70


def test_requesting_manager_cannot_view_individual_assignments(
    client,
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from app.core.security import create_access_token
    from app.models import (
        Project,
        Task,
        DepartmentWorkRequest,
    )

    project = Project(
        name="Assignment Privacy Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Assignment Privacy Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Assignment privacy test.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    token = create_access_token(
        subject=str(it_manager.id)
    )

    response = client.get(
        f"/api/v1/department-work-requests/{work_request.id}/assignments",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_unrelated_manager_cannot_view_individual_assignments(
    client,
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from app.core.security import create_access_token
    from app.models import (
        Department,
        User,
        Project,
        Task,
        DepartmentWorkRequest,
    )

    finance_department = Department(
        name="Finance Assignment Security",
        description="Assignment access test",
    )
    db_session.add(finance_department)
    db_session.flush()

    unrelated_manager = User(
        full_name="Finance Assignment Manager",
        email="finance.assignment.security@example.com",
        hashed_password="test-password",
        role_id=hr_manager.role_id,
        department_id=finance_department.id,
        is_active=True,
    )
    db_session.add(unrelated_manager)
    db_session.flush()

    project = Project(
        name="Unrelated Assignment Security Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Unrelated Assignment Security Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Unrelated Manager security test.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    token = create_access_token(
        subject=str(unrelated_manager.id)
    )

    response = client.get(
        f"/api/v1/department-work-requests/{work_request.id}/assignments",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_employee_cannot_view_department_assignments(
    client,
    db_session,
    department,
    other_department,
    it_manager,
    test_user,
):
    from app.core.security import create_access_token
    from app.models import (
        Project,
        Task,
        DepartmentWorkRequest,
    )

    project = Project(
        name="Employee Assignment Security Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Employee Assignment Security Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Employee assignment security test.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    token = create_access_token(
        subject=str(test_user.id)
    )

    response = client.get(
        f"/api/v1/department-work-requests/{work_request.id}/assignments",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_unauthenticated_user_cannot_view_individual_assignments(
    client,
    db_session,
    department,
    other_department,
    it_manager,
):
    from app.models import (
        Project,
        Task,
        DepartmentWorkRequest,
    )

    project = Project(
        name="Unauthenticated Assignment Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Unauthenticated Assignment Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Authentication test.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    response = client.get(
        f"/api/v1/department-work-requests/{work_request.id}/assignments"
    )

    assert response.status_code == 401


def test_employee_can_view_own_department_work_assignments(
    client,
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
    other_department_employee,
):
    from app.core.security import create_access_token
    from app.models import (
        Project,
        Task,
        DepartmentWorkRequest,
        DepartmentWorkRequestAssignee,
    )

    project = Project(
        name="Employee Personal Dashboard Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Employee Personal Dashboard Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        required_skills="Employee onboarding",
        priority="high",
        request_notes="Support required for onboarding.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    assignment = DepartmentWorkRequestAssignee(
        request_id=work_request.id,
        employee_id=other_department_employee.id,
        assigned_by=hr_manager.id,
        status="in_progress",
        progress=45,
    )
    db_session.add(assignment)
    db_session.flush()

    token = create_access_token(
        subject=str(other_department_employee.id)
    )

    response = client.get(
        "/api/v1/department-work-requests/my-assignments",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 1

    assert data[0]["assignment_id"] == assignment.id
    assert data[0]["request_id"] == work_request.id
    assert data[0]["request_status"] == "accepted"
    assert data[0]["required_skills"] == "Employee onboarding"
    assert data[0]["priority"] == "high"
    assert data[0]["assignment_status"] == "in_progress"
    assert data[0]["progress"] == 45

    # Private project and task information must not be exposed.
    assert "task_id" not in data[0]
    assert "project_id" not in data[0]
    assert "project_name" not in data[0]
    assert "employee_id" not in data[0]


def test_employee_can_only_view_own_assignments(
    client,
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
    other_department_employee,
):
    from app.core.security import create_access_token
    from app.models import (
        User,
        Project,
        Task,
        DepartmentWorkRequest,
        DepartmentWorkRequestAssignee,
    )

    second_employee = User(
        full_name="Second Dashboard Employee",
        email="second.dashboard.employee@example.com",
        hashed_password="test-password",
        role_id=other_department_employee.role_id,
        department_id=other_department.id,
        is_active=True,
    )
    db_session.add(second_employee)
    db_session.flush()

    project = Project(
        name="Employee Isolation Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Employee Isolation Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Employee isolation test.",
        status="accepted",
    )
    db_session.add(work_request)
    db_session.flush()

    first_assignment = DepartmentWorkRequestAssignee(
        request_id=work_request.id,
        employee_id=other_department_employee.id,
        assigned_by=hr_manager.id,
        status="in_progress",
        progress=40,
    )

    second_assignment = DepartmentWorkRequestAssignee(
        request_id=work_request.id,
        employee_id=second_employee.id,
        assigned_by=hr_manager.id,
        status="assigned",
        progress=0,
    )

    db_session.add_all([
        first_assignment,
        second_assignment,
    ])
    db_session.flush()

    token = create_access_token(
        subject=str(other_department_employee.id)
    )

    response = client.get(
        "/api/v1/department-work-requests/my-assignments",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 1
    assert data[0]["assignment_id"] == first_assignment.id
    assert data[0]["progress"] == 40

    returned_assignment_ids = {
        item["assignment_id"] for item in data
    }

    assert second_assignment.id not in returned_assignment_ids


def test_manager_cannot_access_employee_personal_assignments(
    client,
    it_manager,
):
    from app.core.security import create_access_token

    token = create_access_token(
        subject=str(it_manager.id)
    )

    response = client.get(
        "/api/v1/department-work-requests/my-assignments",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_unauthenticated_user_cannot_access_personal_assignments(
    client,
):
    response = client.get(
        "/api/v1/department-work-requests/my-assignments"
    )

    assert response.status_code == 401


def test_requesting_manager_can_cancel_request_through_api(
    client,
    db_session,
    department,
    other_department,
    it_manager,
    hr_manager,
):
    from app.core.security import create_access_token
    from app.models import Project, Task, DepartmentWorkRequest

    project = Project(
        name="API Cancellation Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="API Cancellation Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="API cancellation test.",
        status="pending",
    )
    db_session.add(work_request)
    db_session.flush()

    token = create_access_token(
        subject=str(it_manager.id)
    )

    response = client.post(
        f"/api/v1/department-work-requests/{work_request.id}/cancel",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "cancelled"

    db_session.refresh(work_request)
    assert work_request.status == "cancelled"

    from app.models import AuditLog, Notification

    audit_log = db_session.query(AuditLog).filter_by(
        action="department_work_request.cancelled",
        entity_id=str(work_request.id),
    ).first()

    assert audit_log is not None

    notification = db_session.query(Notification).filter_by(
        user_id=hr_manager.id,
        title="Department work request cancelled",
    ).first()

    assert notification is not None

def test_receiving_manager_cannot_cancel_request(client, db_session, it_manager, hr_manager, department, other_department):
    from app.core.security import create_access_token
    from app.models import Project, Task, DepartmentWorkRequest

    project = Project(
        name="Cancellation Permission Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Permission Test Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        status="pending",
        request_notes="Testing cancellation permissions.",
    )
    db_session.add(work_request)
    db_session.commit()
    db_session.refresh(work_request)

    token = create_access_token(subject=str(hr_manager.id))

    response = client.post(
        f"/api/v1/department-work-requests/{work_request.id}/cancel",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403

    db_session.refresh(work_request)
    assert work_request.status == "pending"

def test_employee_cannot_cancel_request(
    client,
    db_session,
    it_manager,
    test_user,
    department,
    other_department,
):
    from app.core.security import create_access_token
    from app.models import Project, Task, DepartmentWorkRequest

    project = Project(
        name="Employee Cancellation Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Employee Permission Test",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        status="pending",
        request_notes="Testing employee permissions.",
    )
    db_session.add(work_request)
    db_session.commit()
    db_session.refresh(work_request)

    token = create_access_token(subject=str(test_user.id))

    response = client.post(
        f"/api/v1/department-work-requests/{work_request.id}/cancel",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403

    db_session.refresh(work_request)
    assert work_request.status == "pending"

def test_unauthenticated_user_cannot_cancel_request(
    client,
    db_session,
    it_manager,
    department,
    other_department,
):
    from app.models import Project, Task, DepartmentWorkRequest

    project = Project(
        name="Unauthenticated Cancellation Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Unauthenticated Permission Test",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        status="pending",
        request_notes="Testing unauthenticated access.",
    )
    db_session.add(work_request)
    db_session.commit()
    db_session.refresh(work_request)

    response = client.post(
        f"/api/v1/department-work-requests/{work_request.id}/cancel",
    )

    assert response.status_code == 401

    db_session.refresh(work_request)
    assert work_request.status == "pending"

def test_accepted_request_cannot_be_cancelled(
    client,
    db_session,
    it_manager,
    department,
    other_department,
):
    from app.core.security import create_access_token
    from app.models import Project, Task, DepartmentWorkRequest

    project = Project(
        name="Accepted Cancellation Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Accepted Request Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        status="accepted",
        request_notes="Testing accepted request cancellation.",
    )
    db_session.add(work_request)
    db_session.commit()
    db_session.refresh(work_request)

    token = create_access_token(subject=str(it_manager.id))

    response = client.post(
        f"/api/v1/department-work-requests/{work_request.id}/cancel",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 400

    db_session.refresh(work_request)
    assert work_request.status == "accepted"