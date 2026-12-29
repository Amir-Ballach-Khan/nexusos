
from app.models import Department, User


def test_organization_directory_requires_authentication(client):
    response = client.get("/api/v1/organization")

    assert response.status_code == 401


def test_employee_can_access_organization_directory(
    employee_client,
    test_user,
):
    response = employee_client.get("/api/v1/organization")

    assert response.status_code == 200

    data = response.json()

    assert "total_people" in data
    assert "total_departments" in data
    assert "people" in data
    assert "departments" in data

    assert any(
        person["id"] == test_user.id
        for person in data["people"]
    )


def test_organization_directory_excludes_inactive_users(
    employee_client,
    db_session,
    test_user,
):
    inactive_user = User(
        full_name="Inactive Employee",
        email="inactive.employee@example.com",
        hashed_password=test_user.hashed_password,
        is_active=False,
        role_id=test_user.role_id,
        department_id=test_user.department_id,
    )

    db_session.add(inactive_user)
    db_session.flush()

    response = employee_client.get("/api/v1/organization")

    assert response.status_code == 200

    data = response.json()

    assert all(
        person["id"] != inactive_user.id
        for person in data["people"]
    )

    assert data["total_people"] == len(data["people"])


def test_organization_directory_includes_empty_departments(
    employee_client,
    db_session,
    department,
):
    empty_department = Department(
        name="Empty Department",
        description="Department without active members",
    )

    db_session.add(empty_department)
    db_session.flush()

    response = employee_client.get("/api/v1/organization")

    assert response.status_code == 200

    data = response.json()

    empty_department_data = next(
        (
            item
            for item in data["departments"]
            if item["id"] == empty_department.id
        ),
        None,
    )

    assert empty_department_data is not None
    assert empty_department_data["member_count"] == 0


def test_organization_directory_returns_accurate_department_counts(
    employee_client,
    test_user,
    other_department_employee,
):
    response = employee_client.get("/api/v1/organization")

    assert response.status_code == 200

    data = response.json()

    assert data["total_people"] == len(data["people"])
    assert data["total_departments"] == len(data["departments"])

    department_counts = {
        department["id"]: department["member_count"]
        for department in data["departments"]
    }

    assert department_counts[test_user.department_id] >= 1
    assert department_counts[
        other_department_employee.department_id
    ] >= 1

    assert sum(department_counts.values()) <= data["total_people"]


def test_organization_directory_does_not_expose_email_or_password(
    employee_client,
):
    response = employee_client.get("/api/v1/organization")

    assert response.status_code == 200

    data = response.json()

    for person in data["people"]:
        assert "email" not in person
        assert "password" not in person
        assert "hashed_password" not in person
