
import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.core.dependencies import (
    get_current_user,
    require_permissions,
    require_roles,
)
from app.database import get_db
from app.models import Permission, Role, RolePermission, User


# ============================================================
# TEST APPLICATION
# ============================================================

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

    @test_app.get("/permission/users-view")
    def users_view_endpoint(
        user: User = Depends(
            require_permissions("users.view")
        ),
    ):
        return {"message": "Users view permission granted"}

    @test_app.get("/permission/users-manage")
    def users_manage_endpoint(
        user: User = Depends(
            require_permissions(
                "users.view",
                "users.create",
            )
        ),
    ):
        return {"message": "Users management permissions granted"}

    def override_get_current_user():
        return test_app.state.current_user

    def override_get_db():
        yield db_session

    test_app.dependency_overrides[get_current_user] = (
        override_get_current_user
    )

    test_app.dependency_overrides[get_db] = override_get_db

    return TestClient(test_app), db_session


# ============================================================
# DATABASE HELPERS
# ============================================================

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


def get_or_create_permission(db, permission_key):
    permission = (
        db.query(Permission)
        .filter(Permission.key == permission_key)
        .first()
    )

    if permission is None:
        permission = Permission(
            key=permission_key,
            name=permission_key.replace(".", " ").title(),
            description=f"Test permission: {permission_key}",
        )

        db.add(permission)
        db.flush()

    return permission


def grant_permission(db, role, permission_key):
    permission = get_or_create_permission(
        db,
        permission_key,
    )

    existing_assignment = (
        db.query(RolePermission)
        .filter(
            RolePermission.role_id == role.id,
            RolePermission.permission_id == permission.id,
        )
        .first()
    )

    if existing_assignment is None:
        assignment = RolePermission(
            role_id=role.id,
            permission_id=permission.id,
        )

        db.add(assignment)
        db.flush()

    return permission


# ============================================================
# ROLE-BASED ACCESS CONTROL TESTS
# ============================================================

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


# ============================================================
# PERMISSION-BASED ACCESS CONTROL TESTS
# ============================================================

def test_user_with_permission_can_access_endpoint(rbac_client):
    client, db = rbac_client

    user = create_test_user(
        db,
        "Admin",
        "permission.admin@example.com",
    )

    grant_permission(
        db,
        user.role,
        "users.view",
    )

    client.app.state.current_user = user

    response = client.get("/permission/users-view")

    assert response.status_code == 200
    assert response.json() == {
        "message": "Users view permission granted"
    }


def test_user_without_permission_is_denied(rbac_client):
    client, db = rbac_client

    user = create_test_user(
        db,
        "Employee",
        "permission.employee@example.com",
    )

    client.app.state.current_user = user

    response = client.get("/permission/users-view")

    assert response.status_code == 403
    assert response.json()["detail"] == (
        "You do not have the required permissions."
    )


def test_user_must_have_all_required_permissions(rbac_client):
    client, db = rbac_client

    user = create_test_user(
        db,
        "Manager",
        "permission.manager@example.com",
    )

    # Grant only one of the two required permissions.
    grant_permission(
        db,
        user.role,
        "users.view",
    )

    client.app.state.current_user = user

    response = client.get("/permission/users-manage")

    assert response.status_code == 403


def test_user_with_all_required_permissions_is_allowed(rbac_client):
    client, db = rbac_client

    user = create_test_user(
        db,
        "Admin",
        "permission.full.admin@example.com",
    )

    grant_permission(
        db,
        user.role,
        "users.view",
    )

    grant_permission(
        db,
        user.role,
        "users.create",
    )

    client.app.state.current_user = user

    response = client.get("/permission/users-manage")

    assert response.status_code == 200
    assert response.json() == {
        "message": "Users management permissions granted"
    }
