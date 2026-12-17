
import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.core.dependencies import get_current_user, require_roles
from app.models import Role, User


@pytest.fixture
def rbac_client(db_session):
    test_app = FastAPI()

    @test_app.get("/admin")
    def admin_endpoint(
        user: User = Depends(require_roles("Admin")),
    ):
        return {"message": "Admin access granted"}

    @test_app.get("/management")
    def manager_endpoint(
        user: User = Depends(require_roles("Admin", "Manager")),
    ):
        return {"message": "Management access granted"}

    @test_app.get("/employee")
    def employee_endpoint(
        user: User = Depends(
            require_roles("Admin", "Manager", "Employee")
        ),
    ):
        return {"message": "Employee access granted"}

    def override_get_current_user():
        return test_app.state.current_user

    test_app.dependency_overrides[get_current_user] = (
        override_get_current_user
    )

    return TestClient(test_app), db_session


def get_or_create_role(db, role_name):
    role = (
        db.query(Role)
        .filter(Role.name == role_name)
        .first()
    )

    if role is None:
        role = Role(name=role_name)
        db.add(role)
        db.flush()

    return role


def create_test_user(db, role_name, email):
    role = get_or_create_role(db, role_name)

    user = User(
        full_name=f"Test {role_name}",
        email=email,
        hashed_password="test-hash",
        is_active=True,
        role_id=role.id,
    )

    db.add(user)
    db.flush()

    return user


def test_admin_can_access_admin_endpoint(rbac_client):
    client, db = rbac_client

    user = create_test_user(
        db,
        "Admin",
        "admin@example.com",
    )

    client.app.state.current_user = user

    response = client.get("/admin")

    assert response.status_code == 200
    assert response.json()["message"] == "Admin access granted"


def test_employee_cannot_access_admin_endpoint(rbac_client):
    client, db = rbac_client

    user = create_test_user(
        db,
        "Employee",
        "employee@example.com",
    )

    client.app.state.current_user = user

    response = client.get("/admin")

    assert response.status_code == 403


def test_employee_can_access_employee_endpoint(rbac_client):
    client, db = rbac_client

    user = create_test_user(
        db,
        "Employee",
        "employee2@example.com",
    )

    client.app.state.current_user = user

    response = client.get("/employee")

    assert response.status_code == 200
    assert response.json()["message"] == "Employee access granted"
