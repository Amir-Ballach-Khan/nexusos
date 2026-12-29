
from sqlalchemy import select

from app.models import (
    Project,
    Task,
    TaskAssignee,
    TaskDependency,
    User,
)


INTELLIGENCE_URL = "/api/v1/intelligence/graph"


def create_project(
    db_session,
    name,
    manager_id=None,
    department_id=None,
):
    project = Project(
        name=name,
        status="active",
        manager_id=manager_id,
        department_id=department_id,
    )
    db_session.add(project)
    db_session.flush()
    return project


def create_task(db_session, project, creator_id, title):
    task = Task(
        title=title,
        status="todo",
        priority="medium",
        project_id=project.id,
        created_by=creator_id,
    )
    db_session.add(task)
    db_session.flush()
    return task


def assign_task(db_session, task, user, status="assigned"):
    assignment = TaskAssignee(
        task_id=task.id,
        user_id=user.id,
        status=status,
        progress=0,
    )
    db_session.add(assignment)
    db_session.flush()
    return assignment


def node_ids(data, node_type=None):
    nodes = data["nodes"]

    if node_type is not None:
        nodes = [
            node for node in nodes
            if node["type"] == node_type
        ]

    return {node["id"] for node in nodes}


def edge_types(data):
    return {edge["type"] for edge in data["edges"]}


def assert_graph_integrity(data):
    ids = node_ids(data)

    assert len(ids) == len(data["nodes"])

    for edge in data["edges"]:
        assert edge["source"] in ids
        assert edge["target"] in ids


def test_intelligence_graph_requires_authentication(client):
    response = client.get(INTELLIGENCE_URL)

    assert response.status_code == 401


def test_admin_receives_organization_wide_graph(
    admin_client,
    db_session,
    admin_user,
    manager_user,
    test_user,
    department,
    other_department,
):
    project_one = create_project(
        db_session,
        "Intelligence Admin Project",
        manager_user.id,
        department.id,
    )

    project_two = create_project(
        db_session,
        "Intelligence Admin HR Project",
        manager_user.id,
        other_department.id,
    )

    task_one = create_task(
        db_session,
        project_one,
        admin_user.id,
        "Admin Graph Task One",
    )

    task_two = create_task(
        db_session,
        project_two,
        admin_user.id,
        "Admin Graph Task Two",
    )

    assign_task(db_session, task_one, test_user)
    assign_task(db_session, task_two, manager_user)

    db_session.add(
        TaskDependency(
            task_id=task_two.id,
            depends_on_task_id=task_one.id,
            created_by=admin_user.id,
        )
    )
    db_session.flush()

    response = admin_client.get(INTELLIGENCE_URL)

    assert response.status_code == 200

    data = response.json()

    assert data["scope"] == "admin"

    assert f"project:{project_one.id}" in node_ids(
        data, "project"
    )
    assert f"project:{project_two.id}" in node_ids(
        data, "project"
    )

    assert f"task:{task_one.id}" in node_ids(data, "task")
    assert f"task:{task_two.id}" in node_ids(data, "task")

    assert "task_dependency" in edge_types(data)
    assert "task_assignee" in edge_types(data)

    assert_graph_integrity(data)

    for node in data["nodes"]:
        if node["type"] == "employee":
            assert "email" not in node["data"]
            assert "hashed_password" not in node["data"]


def test_manager_only_receives_own_project_graph(
    manager_client,
    db_session,
    manager_user,
    admin_user,
    test_user,
    department,
):
    own_project = create_project(
        db_session,
        "Manager Intelligence Project",
        manager_user.id,
        department.id,
    )

    other_project = create_project(
        db_session,
        "Other Manager Intelligence Project",
        admin_user.id,
        department.id,
    )

    own_task = create_task(
        db_session,
        own_project,
        manager_user.id,
        "Manager Visible Task",
    )

    other_task = create_task(
        db_session,
        other_project,
        admin_user.id,
        "Manager Hidden Task",
    )

    assign_task(db_session, own_task, test_user)

    response = manager_client.get(INTELLIGENCE_URL)

    assert response.status_code == 200

    data = response.json()

    assert data["scope"] == "manager"

    assert f"project:{own_project.id}" in node_ids(
        data, "project"
    )
    assert f"project:{other_project.id}" not in node_ids(
        data, "project"
    )

    assert f"task:{own_task.id}" in node_ids(data, "task")
    assert f"task:{other_task.id}" not in node_ids(data, "task")

    assert f"user:{manager_user.id}" in node_ids(
        data, "employee"
    )
    assert f"user:{test_user.id}" in node_ids(
        data, "employee"
    )

    assert_graph_integrity(data)


def test_employee_only_receives_own_assigned_tasks(
    employee_client,
    db_session,
    test_user,
    manager_user,
    admin_user,
    department,
):
    project = create_project(
        db_session,
        "Employee Intelligence Project",
        manager_user.id,
        department.id,
    )

    own_task = create_task(
        db_session,
        project,
        manager_user.id,
        "Employee Assigned Task",
    )

    other_task = create_task(
        db_session,
        project,
        manager_user.id,
        "Employee Unassigned Task",
    )

    assign_task(db_session, own_task, test_user)
    assign_task(db_session, own_task, admin_user)

    response = employee_client.get(INTELLIGENCE_URL)

    assert response.status_code == 200

    data = response.json()

    assert data["scope"] == "employee"

    assert f"project:{project.id}" in node_ids(
        data, "project"
    )

    assert f"task:{own_task.id}" in node_ids(data, "task")
    assert f"task:{other_task.id}" not in node_ids(data, "task")

    assert node_ids(data, "employee") == {
        f"user:{test_user.id}"
    }

    assignment_edges = [
        edge for edge in data["edges"]
        if edge["type"] == "task_assignee"
    ]

    assert len(assignment_edges) == 1
    assert assignment_edges[0]["target"] == (
        f"user:{test_user.id}"
    )

    assert_graph_integrity(data)


def test_removed_assignments_are_not_visible(
    employee_client,
    db_session,
    test_user,
    manager_user,
    department,
):
    project = create_project(
        db_session,
        "Removed Assignment Project",
        manager_user.id,
        department.id,
    )

    task = create_task(
        db_session,
        project,
        manager_user.id,
        "Removed Assignment Task",
    )

    assign_task(
        db_session,
        task,
        test_user,
        status="removed",
    )

    response = employee_client.get(INTELLIGENCE_URL)

    assert response.status_code == 200

    data = response.json()

    assert f"task:{task.id}" not in node_ids(data, "task")


def test_employee_dependency_edges_require_both_tasks_visible(
    employee_client,
    db_session,
    test_user,
    manager_user,
    department,
):
    project = create_project(
        db_session,
        "Employee Dependency Project",
        manager_user.id,
        department.id,
    )

    own_task = create_task(
        db_session,
        project,
        manager_user.id,
        "Employee Visible Dependency Task",
    )

    hidden_task = create_task(
        db_session,
        project,
        manager_user.id,
        "Employee Hidden Dependency Task",
    )

    assign_task(db_session, own_task, test_user)

    db_session.add(
        TaskDependency(
            task_id=own_task.id,
            depends_on_task_id=hidden_task.id,
            created_by=manager_user.id,
        )
    )
    db_session.flush()

    response = employee_client.get(INTELLIGENCE_URL)

    assert response.status_code == 200

    data = response.json()

    dependency_edges = [
        edge for edge in data["edges"]
        if edge["type"] == "task_dependency"
    ]

    assert dependency_edges == []

    assert f"task:{own_task.id}" in node_ids(data, "task")
    assert f"task:{hidden_task.id}" not in node_ids(data, "task")

    assert_graph_integrity(data)


def test_employee_without_department_receives_empty_graph(
    client,
    db_session,
):
    from app.core.security import create_access_token
    from app.models import Role

    employee_role = db_session.scalar(
        select(Role).where(Role.name == "Employee")
    )

    assert employee_role is not None

    employee = User(
        full_name="Unassigned Graph Employee",
        email="unassigned.graph.employee@test.com",
        hashed_password="not-used-in-authentication-test",
        role_id=employee_role.id,
        department_id=None,
        is_active=True,
    )

    db_session.add(employee)
    db_session.commit()
    db_session.refresh(employee)

    token = create_access_token(
        subject=str(employee.id)
    )

    response = client.get(
        INTELLIGENCE_URL,
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["scope"] == "employee"
    assert data["metadata"]["projects"] == 0
    assert data["metadata"]["tasks"] == 0
    assert data["metadata"]["assignments"] == 0
    assert data["metadata"]["dependencies"] == 0

    assert_graph_integrity(data)
