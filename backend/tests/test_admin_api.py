
import pytest

from app.models import (
    AuditLog,
    Permission,
    Role,
    RolePermission,
    User,
)


def grant_admin_permissions(db, admin_user):
    """Grant the Admin role all permissions required by Admin API."""

    permission_definitions = [
        ("users.view", "View users"),
        ("users.create", "Create users"),
        ("users.update", "Update users"),
        ("users.deactivate", "Activate or deactivate users"),
        ("roles.view", "View roles"),
        ("roles.manage_permissions", "Manage role permissions"),
        ("departments.view", "View departments"),
        ("departments.manage", "Manage departments"),
    ]

    for key, name in permission_definitions:
        permission = (
            db.query(Permission)
            .filter(Permission.key == key)
            .first()
        )

        if permission is None:
            permission = Permission(
                key=key,
                name=name,
                description=name,
            )
            db.add(permission)
            db.flush()

        assignment = (
            db.query(RolePermission)
            .filter(
                RolePermission.role_id == admin_user.role_id,
                RolePermission.permission_id == permission.id,
            )
            .first()
        )

        if assignment is None:
            db.add(
                RolePermission(
                    role_id=admin_user.role_id,
                    permission_id=permission.id,
                )
            )

    db.flush()


def grant_permission(db, role, key):
    permission = (
        db.query(Permission)
        .filter(Permission.key == key)
        .first()
    )

    if permission is None:
        permission = Permission(
            key=key,
            name=key.replace(".", " ").title(),
        )
        db.add(permission)
        db.flush()

    assignment = (
        db.query(RolePermission)
        .filter(
            RolePermission.role_id == role.id,
            RolePermission.permission_id == permission.id,
        )
        .first()
    )

    if assignment is None:
        db.add(
            RolePermission(
                role_id=role.id,
                permission_id=permission.id,
            )
        )

    db.flush()
    return permission


# ============================================================
# USER DIRECTORY
# ============================================================

def test_admin_can_list_users(
    admin_client,
    admin_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    response = admin_client.get("/api/v1/admin/users")

    assert response.status_code == 200

    data = response.json()

    assert "items" in data
    assert "total" in data
    assert data["total"] >= 1


def test_manager_cannot_access_admin_user_directory(
    manager_client,
):
    response = manager_client.get("/api/v1/admin/users")

    assert response.status_code == 403


def test_admin_can_search_users(
    admin_client,
    admin_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    response = admin_client.get(
        "/api/v1/admin/users",
        params={"search": admin_user.email},
    )

    assert response.status_code == 200
    assert response.json()["total"] >= 1


# ============================================================
# USER CREATION
# ============================================================

def test_admin_can_create_user(
    admin_client,
    admin_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    role = (
        db_session.query(Role)
        .filter(Role.name == "Admin")
        .first()
    )

    response = admin_client.post(
        "/api/v1/admin/users",
        json={
            "full_name": "New Admin User",
            "email": "new.admin@example.com",
            "password": "Secure-Test-Password-2026!",
            "role_id": role.id,
            "department_id": None,
            "is_active": True,
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["full_name"] == "New Admin User"
    assert data["email"] == "new.admin@example.com"
    assert data["role_name"] == "Admin"
    assert data["is_active"] is True

    created_user = (
        db_session.query(User)
        .filter(User.email == "new.admin@example.com")
        .first()
    )

    assert created_user is not None
    assert created_user.hashed_password != (
        "Secure-Test-Password-2026!"
    )

    audit = (
        db_session.query(AuditLog)
        .filter(
            AuditLog.action == "user.created",
            AuditLog.entity_id == str(created_user.id),
        )
        .first()
    )

    assert audit is not None


def test_admin_cannot_create_duplicate_email(
    admin_client,
    admin_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    role = admin_user.role

    response = admin_client.post(
        "/api/v1/admin/users",
        json={
            "full_name": "Duplicate Admin",
            "email": admin_user.email,
            "password": "Secure-Test-Password-2026!",
            "role_id": role.id,
            "department_id": None,
            "is_active": True,
        },
    )

    assert response.status_code == 400


def test_user_creation_rejects_short_password(
    admin_client,
    admin_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    response = admin_client.post(
        "/api/v1/admin/users",
        json={
            "full_name": "Short Password User",
            "email": "short.password@example.com",
            "password": "short",
            "role_id": admin_user.role_id,
            "department_id": None,
            "is_active": True,
        },
    )

    assert response.status_code == 422


# ============================================================
# USER DETAILS AND UPDATES
# ============================================================

def test_admin_can_get_user_details(
    admin_client,
    admin_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    response = admin_client.get(
        f"/api/v1/admin/users/{admin_user.id}"
    )

    assert response.status_code == 200
    assert response.json()["email"] == admin_user.email


def test_admin_get_user_returns_404_for_missing_user(
    admin_client,
    admin_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    response = admin_client.get(
        "/api/v1/admin/users/999999"
    )

    assert response.status_code == 404


def test_admin_can_update_user(
    admin_client,
    admin_user,
    test_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    response = admin_client.patch(
        f"/api/v1/admin/users/{test_user.id}",
        json={
            "full_name": "Updated Employee Name",
        },
    )

    assert response.status_code == 200
    assert response.json()["full_name"] == "Updated Employee Name"


# ============================================================
# USER STATUS
# ============================================================

def test_admin_can_deactivate_user(
    admin_client,
    admin_user,
    test_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    response = admin_client.patch(
        f"/api/v1/admin/users/{test_user.id}/status",
        json={"is_active": False},
    )

    assert response.status_code == 200
    assert response.json()["is_active"] is False


def test_admin_can_activate_deactivated_user(
    admin_client,
    admin_user,
    test_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    # Start with a deactivated user.
    test_user.is_active = False
    db_session.flush()

    response = admin_client.patch(
        f"/api/v1/admin/users/{test_user.id}/status",
        json={"is_active": True},
    )

    assert response.status_code == 200
    assert response.json()["is_active"] is True

    db_session.refresh(test_user)
    assert test_user.is_active is True


def test_admin_cannot_deactivate_last_active_admin(
    admin_client,
    admin_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    # Ensure this is the only active Admin in the test database.
    db_session.query(User).filter(
        User.role_id == admin_user.role_id,
        User.id != admin_user.id,
    ).update(
        {User.is_active: False},
        synchronize_session=False,
    )

    db_session.flush()

    response = admin_client.patch(
        f"/api/v1/admin/users/{admin_user.id}/status",
        json={"is_active": False},
    )

    assert response.status_code == 400
    assert "last active Admin" in response.json()["detail"]

    db_session.refresh(admin_user)
    assert admin_user.is_active is True


def test_admin_cannot_deactivate_own_account(
    admin_client,
    admin_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    # Create another active Admin so the current Admin
    # is not the last active administrator.
    second_admin = User(
        full_name="Second Test Admin",
        email="second.admin@example.com",
        hashed_password=admin_user.hashed_password,
        is_active=True,
        role_id=admin_user.role_id,
    )

    db_session.add(second_admin)
    db_session.flush()

    response = admin_client.patch(
        f"/api/v1/admin/users/{admin_user.id}/status",
        json={"is_active": False},
    )

    assert response.status_code == 400
    assert "own account" in response.json()["detail"]

    db_session.refresh(admin_user)
    assert admin_user.is_active is True


# ============================================================
# ROLES AND DEPARTMENTS
# ============================================================

def test_admin_can_list_roles(
    admin_client,
    admin_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    response = admin_client.get("/api/v1/admin/roles")

    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_admin_can_list_departments(
    admin_client,
    admin_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    response = admin_client.get("/api/v1/admin/departments")

    assert response.status_code == 200
    assert isinstance(response.json(), list)


# ============================================================
# ROLE PERMISSIONS
# ============================================================

def test_admin_can_list_permissions(
    admin_client,
    admin_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    response = admin_client.get("/api/v1/admin/permissions")

    assert response.status_code == 200
    assert isinstance(response.json(), list)
    assert len(response.json()) >= 1


def test_admin_can_get_role_permissions(
    admin_client,
    admin_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    response = admin_client.get(
        f"/api/v1/admin/roles/{admin_user.role_id}/permissions"
    )

    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_admin_can_update_non_admin_role_permissions(
    admin_client,
    admin_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    employee_role = (
        db_session.query(Role)
        .filter(Role.name == "Employee")
        .first()
    )

    assert employee_role is not None

    permission = (
        db_session.query(Permission)
        .filter(Permission.key == "users.view")
        .first()
    )

    response = admin_client.put(
        f"/api/v1/admin/roles/{employee_role.id}/permissions",
        json={
            "permission_ids": [permission.id],
        },
    )

    assert response.status_code == 200

    returned_ids = {
        item["id"] for item in response.json()
    }

    assert permission.id in returned_ids


def test_role_permission_update_rejects_duplicate_ids(
    admin_client,
    admin_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    permission = (
        db_session.query(Permission)
        .filter(Permission.key == "users.view")
        .first()
    )

    response = admin_client.put(
        f"/api/v1/admin/roles/{admin_user.role_id}/permissions",
        json={
            "permission_ids": [
                permission.id,
                permission.id,
            ],
        },
    )

    assert response.status_code == 422


def test_admin_cannot_remove_essential_admin_permissions(
    admin_client,
    admin_user,
    db_session,
):
    grant_admin_permissions(db_session, admin_user)

    response = admin_client.put(
        f"/api/v1/admin/roles/{admin_user.role_id}/permissions",
        json={
            "permission_ids": [],
        },
    )

    assert response.status_code == 400
    assert "cannot lose its required" in response.json()["detail"]

    # Verify the existing Admin permissions were not deleted.
    existing_permissions = (
        db_session.query(RolePermission)
        .filter(
            RolePermission.role_id == admin_user.role_id,
        )
        .count()
    )

    assert existing_permissions >= 8
