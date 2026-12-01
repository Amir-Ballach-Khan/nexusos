from app.services import project_service
from app.services.project_service import ProjectConflictError

def test_create_project(admin_client, db_session):
    payload = {
        "name": "Automated Test Project",
        "description": "Created through automated API testing.",
        "status": "active",
        "department_id": None,
        "manager_id": None,
        "start_date": "2026-12-01",
        "due_date": "2027-03-31",
    }

    response = admin_client.post(
        "/api/v1/projects/",
        json=payload,
    )

    assert response.status_code == 201

    data = response.json()

    assert data["name"] == "Automated Test Project"
    assert data["status"] == "active"
    assert data["id"] is not None

    # Verify persistence in the test database.
    from app.models import Project

    saved_project = db_session.get(Project, data["id"])

    assert saved_project is not None
    assert saved_project.name == "Automated Test Project"


def test_create_project_with_invalid_status(admin_client):
    payload = {
        "name": "Invalid Status Project",
        "description": "This project should not be created.",
        "status": "running",
        "department_id": None,
        "manager_id": None,
        "start_date": "2026-12-01",
        "due_date": "2027-03-31",
    }

    response = admin_client.post(
        "/api/v1/projects/",
        json=payload,
    )

    assert response.status_code == 422


def test_create_project_with_invalid_dates(admin_client):
    payload = {
        "name": "Invalid Date Project",
        "description": "Due date is earlier than start date.",
        "status": "active",
        "department_id": None,
        "manager_id": None,
        "start_date": "2027-03-31",
        "due_date": "2027-03-01",
    }

    response = admin_client.post(
        "/api/v1/projects/",
        json=payload,
    )

    assert response.status_code == 422

    assert (
        "Due date cannot be earlier than start date."
        in str(response.json())
    )


def test_update_project_with_invalid_partial_dates(admin_client):
    # Create a project with valid dates.
    create_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "Date Validation Test",
            "status": "active",
            "start_date": "2026-12-01",
            "due_date": "2027-03-31",
        },
    )

    assert create_response.status_code == 201

    project_id = create_response.json()["id"]

    # Attempt an invalid partial update.
    update_response = admin_client.patch(
        f"/api/v1/projects/{project_id}",
        json={
            "start_date": "2027-04-01",
        },
    )

    assert update_response.status_code == 400

    assert (
        update_response.json()["detail"]
        == "Due date cannot be earlier than start date."
    )

    # Verify that the original dates were preserved.
    get_response = admin_client.get(
        f"/api/v1/projects/{project_id}"
    )

    assert get_response.status_code == 200

    data = get_response.json()

    assert data["start_date"] == "2026-12-01"
    assert data["due_date"] == "2027-03-31"


def test_get_project(admin_client):
    create_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "Project Retrieval Test",
            "status": "active",
        },
    )

    assert create_response.status_code == 201

    project_id = create_response.json()["id"]

    response = admin_client.get(
        f"/api/v1/projects/{project_id}"
    )

    assert response.status_code == 200
    assert response.json()["id"] == project_id
    assert response.json()["name"] == "Project Retrieval Test"


def test_admin_can_view_projects_across_departments(
    admin_client,
    department,
    other_department,
):
    it_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "IT Department Project",
            "status": "active",
            "department_id": department.id,
        },
    )

    hr_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "HR Department Project",
            "status": "active",
            "department_id": other_department.id,
        },
    )

    assert it_response.status_code == 201
    assert hr_response.status_code == 201

    response = admin_client.get("/api/v1/projects/")

    assert response.status_code == 200

    project_names = {
        project["name"] for project in response.json()
    }

    assert "IT Department Project" in project_names
    assert "HR Department Project" in project_names


def test_manager_sees_only_assigned_projects(
    admin_client,
    manager_client,
    manager_user,
    department,
    other_department,
):
    assigned_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "Manager Assigned Project",
            "status": "active",
            "department_id": department.id,
            "manager_id": manager_user.id,
        },
    )

    other_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "Other Manager Project",
            "status": "active",
            "department_id": other_department.id,
        },
    )

    assert assigned_response.status_code == 201
    assert other_response.status_code == 201

    response = manager_client.get("/api/v1/projects/")

    assert response.status_code == 200

    project_names = {
        project["name"] for project in response.json()
    }

    assert "Manager Assigned Project" in project_names
    assert "Other Manager Project" not in project_names


def test_employee_sees_all_department_projects(
    admin_client,
    employee_client,
    department,
    other_department,
):
    first_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "IT Project Alpha",
            "status": "active",
            "department_id": department.id,
        },
    )

    second_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "IT Project Beta",
            "status": "planned",
            "department_id": department.id,
        },
    )

    third_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "HR Confidential Project",
            "status": "active",
            "department_id": other_department.id,
        },
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 201
    assert third_response.status_code == 201

    response = employee_client.get("/api/v1/projects/")

    assert response.status_code == 200

    project_names = {
        project["name"] for project in response.json()
    }

    assert "IT Project Alpha" in project_names
    assert "IT Project Beta" in project_names
    assert "HR Confidential Project" not in project_names


def test_employee_cannot_retrieve_other_department_project(
    admin_client,
    employee_client,
    other_department,
):
    create_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "Restricted HR Project",
            "status": "active",
            "department_id": other_department.id,
        },
    )

    assert create_response.status_code == 201

    project_id = create_response.json()["id"]

    response = employee_client.get(
        f"/api/v1/projects/{project_id}"
    )

    assert response.status_code == 404


def test_unauthenticated_user_cannot_list_projects(client):
    response = client.get("/api/v1/projects/")

    assert response.status_code == 401


def test_get_nonexistent_project(admin_client):
    response = admin_client.get("/api/v1/projects/999999")

    assert response.status_code == 404
    assert response.json()["detail"] == "Project not found."


def test_update_project(admin_client):
    create_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "Original Project Name",
            "status": "active",
        },
    )

    assert create_response.status_code == 201

    project_id = create_response.json()["id"]

    update_response = admin_client.patch(
        f"/api/v1/projects/{project_id}",
        json={
            "name": "Updated Project Name",
            "description": "Updated through automated testing.",
        },
    )

    assert update_response.status_code == 200

    data = update_response.json()

    assert data["name"] == "Updated Project Name"
    assert data["description"] == "Updated through automated testing."
    assert data["status"] == "active"


def test_manager_can_update_assigned_project(
    admin_client,
    manager_client,
    manager_user,
):
    create_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "Manager Assigned Project",
            "status": "active",
            "manager_id": manager_user.id,
        },
    )

    assert create_response.status_code == 201

    project_id = create_response.json()["id"]

    update_response = manager_client.patch(
        f"/api/v1/projects/{project_id}",
        json={
            "name": "Manager Updated Project",
        },
    )

    assert update_response.status_code == 200
    assert update_response.json()["name"] == "Manager Updated Project"


def test_manager_cannot_update_unassigned_project(
    admin_client,
    manager_client,
):
    create_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "Another Manager's Project",
            "status": "active",
        },
    )

    assert create_response.status_code == 201

    project_id = create_response.json()["id"]

    update_response = manager_client.patch(
        f"/api/v1/projects/{project_id}",
        json={
            "name": "Unauthorized Update",
        },
    )

    assert update_response.status_code == 403


def test_employee_cannot_update_project(
    admin_client,
    employee_client,
):
    create_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "Employee Restricted Project",
            "status": "active",
        },
    )

    assert create_response.status_code == 201

    project_id = create_response.json()["id"]

    update_response = employee_client.patch(
        f"/api/v1/projects/{project_id}",
        json={
            "name": "Unauthorized Employee Update",
        },
    )

    assert update_response.status_code == 403


def test_manager_cannot_change_project_ownership(
    admin_client,
    manager_client,
    manager_user,
):
    create_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "Ownership Protection Test",
            "status": "active",
            "manager_id": manager_user.id,
        },
    )

    assert create_response.status_code == 201

    project_id = create_response.json()["id"]

    update_response = manager_client.patch(
        f"/api/v1/projects/{project_id}",
        json={
            "manager_id": None,
        },
    )

    assert update_response.status_code == 403


def test_update_nonexistent_project(admin_client):
    response = admin_client.patch(
        "/api/v1/projects/999999",
        json={
            "name": "Does Not Exist",
        },
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Project not found."


def test_archive_project(admin_client):
    create_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "Project Archive Test",
            "status": "active",
        },
    )

    assert create_response.status_code == 201

    project_id = create_response.json()["id"]

    archive_response = admin_client.post(
        f"/api/v1/projects/{project_id}/archive"
    )

    assert archive_response.status_code == 200
    assert archive_response.json()["status"] == "archived"

    # Verify the record still exists.
    get_response = admin_client.get(
        f"/api/v1/projects/{project_id}"
    )

    assert get_response.status_code == 200
    assert get_response.json()["status"] == "archived"


def test_archive_nonexistent_project(admin_client):
    response = admin_client.post(
        "/api/v1/projects/999999/archive"
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Project not found."

def test_create_project_returns_409_on_conflict(admin_client, monkeypatch):
    def raise_conflict(*args, **kwargs):
        raise ProjectConflictError("Project operation conflicts with existing database records.")

    monkeypatch.setattr(project_service, "create_project", raise_conflict)

    response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "Conflict Test Project",
            "description": "Testing conflict handling",
            "status": "planned",
        },
    )

    assert response.status_code == 409
    assert "conflicts" in response.json()["detail"]


def test_manager_cannot_create_project(manager_client):
    response = manager_client.post(
        "/api/v1/projects/",
        json={
            "name": "Manager Restricted Project",
            "status": "planned",
        },
    )

    assert response.status_code == 403


def test_employee_cannot_create_project(employee_client):
    response = employee_client.post(
        "/api/v1/projects/",
        json={
            "name": "Employee Restricted Project",
            "status": "planned",
        },
    )

    assert response.status_code == 403

def test_manager_cannot_archive_project(admin_client, manager_client):
    create_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "Manager Archive Restriction Test",
            "status": "active",
        },
    )

    assert create_response.status_code == 201

    project_id = create_response.json()["id"]

    response = manager_client.post(
        f"/api/v1/projects/{project_id}/archive"
    )

    assert response.status_code == 403


def test_employee_cannot_archive_project(admin_client, employee_client):
    create_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "Employee Archive Restriction Test",
            "status": "active",
        },
    )

    assert create_response.status_code == 201

    project_id = create_response.json()["id"]

    response = employee_client.post(
        f"/api/v1/projects/{project_id}/archive"
    )

    assert response.status_code == 403


def test_employee_can_view_project_team(
    admin_client,
    employee_client,
    department,
    test_user,
    admin_user,
    manager_user,
    db_session,
):
    from app.models import Task, TaskAssignee

    create_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "Team Visibility Project",
            "status": "active",
            "department_id": department.id,
        },
    )

    assert create_response.status_code == 201
    project_id = create_response.json()["id"]

    task_one = Task(
        title="PRIVATE TASK ONE",
        description="Private task description",
        project_id=project_id,
        created_by=admin_user.id,
    )

    task_two = Task(
        title="PRIVATE TASK TWO",
        description="Another private task description",
        project_id=project_id,
        created_by=admin_user.id,
    )

    db_session.add_all([task_one, task_two])
    db_session.flush()

    db_session.add_all([
        TaskAssignee(
            task_id=task_one.id,
            user_id=test_user.id,
            status="in_progress",
            progress=35,
        ),
        TaskAssignee(
            task_id=task_one.id,
            user_id=manager_user.id,
            status="assigned",
            progress=80,
        ),
        TaskAssignee(
            task_id=task_two.id,
            user_id=test_user.id,
            status="completed",
            progress=100,
        ),
    ])

    db_session.flush()

    response = employee_client.get(
        f"/api/v1/projects/{project_id}/team"
    )

    assert response.status_code == 200

    members = response.json()
    member_ids = [member["id"] for member in members]

    assert len(members) == 2
    assert len(member_ids) == len(set(member_ids))
    assert test_user.id in member_ids
    assert manager_user.id in member_ids

    for member in members:
        assert set(member.keys()) == {
            "id",
            "full_name",
            "department_name",
        }

    response_text = response.text

    assert "PRIVATE TASK ONE" not in response_text
    assert "PRIVATE TASK TWO" not in response_text
    assert "private task description" not in response_text.lower()

def test_employee_cannot_view_other_department_project_team(
    admin_client,
    employee_client,
    other_department,
    other_department_employee,
    admin_user,
    db_session,
):
    from app.models import Task, TaskAssignee

    create_response = admin_client.post(
        "/api/v1/projects/",
        json={
            "name": "Confidential HR Team Project",
            "status": "active",
            "department_id": other_department.id,
        },
    )

    assert create_response.status_code == 201
    project_id = create_response.json()["id"]

    task = Task(
        title="HR Confidential Task",
        description="Private HR task",
        project_id=project_id,
        created_by=admin_user.id,
    )
    db_session.add(task)
    db_session.flush()

    assignment = TaskAssignee(
        task_id=task.id,
        user_id=other_department_employee.id,
        status="assigned",
        progress=0,
    )
    db_session.add(assignment)
    db_session.flush()

    response = employee_client.get(
        f"/api/v1/projects/{project_id}/team"
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Project not found."
