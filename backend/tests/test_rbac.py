
import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.core.dependencies import require_roles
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
        user: User = Depends(require_roles("Admin", "Manager", "Employee")),
    ):
        return {"message": "Employee access granted"}

    from app.database import get_db
    from app.core.dependencies import get_current_user

    def override_get_current_user():
        return test_app.state.current_user

    test_app.dependency_overrides[get_current_user] = override_get_current_user

    return TestClient(test_app), db_session


def test_admin_can_access_admin_endpoint(rbac_client):
    client, db = rbac_client

    role = Role(name="Admin")
    db.add(role)
    db.flush()

    user = User(
        full_name="Test Admin",
        email="admin@example.com",
        hashed_password="test-hash",
        is_active=True,
        role_id=role.id,
    )

    db.add(user)
    db.flush()

    client.app.state.current_user = user

    response = client.get("/admin")

    assert response.status_code == 200


def test_employee_cannot_access_admin_endpoint(rbac_client):
    client, db = rbac_client

    role = Role(name="Employee")
    db.add(role)
    db.flush()

    user = User(
        full_name="Test Employee",
        email="employee@example.com",
        hashed_password="test-hash",
        is_active=True,
        role_id=role.id,
    )

    db.add(user)
    db.flush()

    client.app.state.current_user = user

    response = client.get("/admin")

    assert response.status_code == 403


def test_employee_can_access_employee_endpoint(rbac_client):
    client, db = rbac_client

    role = Role(name="Employee")
    db.add(role)
    db.flush()

    user = User(
        full_name="Test Employee",
        email="employee2@example.com",
        hashed_password="test-hash",
        is_active=True,
        role_id=role.id,
    )

    db.add(user)
    db.flush()

    client.app.state.current_user = user

    response = client.get("/employee")

    assert response.status_code == 200
