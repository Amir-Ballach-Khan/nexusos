
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.core.security import hash_password
from app.models import (
    AuditLog,
    Department,
    Permission,
    Role,
    RolePermission,
    User,
)
from app.schemas.user_management import (
    UserCreate,
    UserUpdate,
)


class UserManagementNotFoundError(Exception):
    pass


class UserManagementValidationError(Exception):
    pass


class UserManagementPermissionError(Exception):
    pass


def _get_user_query():
    return (
        select(User)
        .options(
            selectinload(User.role),
            selectinload(User.department),
        )
    )


def _get_user_or_raise(db: Session, user_id: int) -> User:
    user = db.scalar(
        _get_user_query().where(User.id == user_id)
    )

    if user is None:
        raise UserManagementNotFoundError("User not found.")

    return user


def _validate_role_and_department(
    db: Session,
    role_id: int,
    department_id: int | None,
) -> Role:
    role = db.get(Role, role_id)

    if role is None:
        raise UserManagementNotFoundError("Selected role not found.")

    if department_id is not None:
        department = db.get(Department, department_id)

        if department is None:
            raise UserManagementNotFoundError(
                "Selected department not found."
            )

    if role.name in ("Manager", "Employee") and department_id is None:
        raise UserManagementValidationError(
            f"{role.name} accounts must belong to a department."
        )

    return role


def _active_admin_count(
    db: Session,
    exclude_user_id: int | None = None,
) -> int:
    statement = (
        select(func.count(User.id))
        .join(Role, User.role_id == Role.id)
        .where(
            Role.name == "Admin",
            User.is_active.is_(True),
        )
    )

    if exclude_user_id is not None:
        statement = statement.where(User.id != exclude_user_id)

    return db.scalar(statement) or 0


def _write_audit(
    db: Session,
    actor: User,
    action: str,
    entity_id: int,
    details: dict,
) -> None:
    db.add(
        AuditLog(
            user_id=actor.id,
            action=action,
            entity_type="user",
            entity_id=str(entity_id),
            details=details,
        )
    )


def _user_snapshot(user: User) -> dict:
    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "is_active": user.is_active,
        "role_id": user.role_id,
        "role_name": user.role.name,
        "department_id": user.department_id,
    }


def create_user(
    db: Session,
    user_data: UserCreate,
    current_user: User,
) -> User:
    email = str(user_data.email).strip().lower()

    existing_user = db.scalar(
        select(User).where(
            func.lower(User.email) == email
        )
    )

    if existing_user:
        raise UserManagementValidationError(
            "An account with this email already exists."
        )

    role = _validate_role_and_department(
        db,
        user_data.role_id,
        user_data.department_id,
    )

    user = User(
        full_name=user_data.full_name.strip(),
        email=email,
        hashed_password=hash_password(user_data.password),
        role_id=role.id,
        department_id=user_data.department_id,
        is_active=user_data.is_active,
    )

    try:
        db.add(user)
        db.flush()

        _write_audit(
            db,
            current_user,
            "user.created",
            user.id,
            {
                "email": email,
                "role": role.name,
                "department_id": user.department_id,
                "is_active": user.is_active,
            },
        )

        db.commit()
        db.refresh(user)

    except IntegrityError:
        db.rollback()
        raise UserManagementValidationError(
            "User creation conflicts with existing database records."
        )

    return _get_user_or_raise(db, user.id)


def list_users(
    db: Session,
    search: str | None = None,
    role_id: int | None = None,
    department_id: int | None = None,
    is_active: bool | None = None,
    skip: int = 0,
    limit: int = 20,
) -> tuple[list[User], int]:

    statement = select(User).join(Role)

    if search:
        term = f"%{search.strip()}%"
        statement = statement.where(
            (User.full_name.ilike(term))
            | (User.email.ilike(term))
        )

    if role_id is not None:
        statement = statement.where(User.role_id == role_id)

    if department_id is not None:
        statement = statement.where(
            User.department_id == department_id
        )

    if is_active is not None:
        statement = statement.where(
            User.is_active.is_(is_active)
        )

    total_statement = select(func.count()).select_from(
        statement.subquery()
    )

    total = db.scalar(total_statement) or 0

    users = db.scalars(
        statement
        .options(
            selectinload(User.role),
            selectinload(User.department),
        )
        .order_by(User.full_name.asc(), User.id.asc())
        .offset(skip)
        .limit(limit)
    ).unique().all()

    return list(users), total


def get_user(
    db: Session,
    user_id: int,
) -> User:
    return _get_user_or_raise(db, user_id)


def update_user(
    db: Session,
    user_id: int,
    user_data: UserUpdate,
    current_user: User,
) -> User:

    user = _get_user_or_raise(db, user_id)
    before = _user_snapshot(user)

    updates = user_data.model_dump(exclude_unset=True)

    if not updates:
        raise UserManagementValidationError(
            "No update fields were provided."
        )

    new_role_id = updates.get("role_id", user.role_id)
    new_department_id = updates.get(
        "department_id",
        user.department_id,
    )

    new_role = _validate_role_and_department(
        db,
        new_role_id,
        new_department_id,
    )

    if "email" in updates:
        email = str(updates["email"]).strip().lower()

        existing = db.scalar(
            select(User).where(
                func.lower(User.email) == email,
                User.id != user.id,
            )
        )

        if existing:
            raise UserManagementValidationError(
                "Another account already uses this email."
            )

        updates["email"] = email

    # Protect the last active administrator.
    if (
        user.is_active
        and user.role.name == "Admin"
        and (
            new_role.name != "Admin"
            or updates.get("is_active") is False
        )
    ):
        if _active_admin_count(db, user.id) == 0:
            raise UserManagementValidationError(
                "The last active Admin cannot be demoted or deactivated."
            )

    try:
        for field, value in updates.items():
            setattr(user, field, value)

        db.flush()

        after = {
            **_user_snapshot(user),
            "role_name": new_role.name,
        }

        _write_audit(
            db,
            current_user,
            "user.updated",
            user.id,
            {
                "before": before,
                "after": after,
                "updated_fields": list(updates.keys()),
            },
        )

        db.commit()
        db.refresh(user)

    except IntegrityError:
        db.rollback()
        raise UserManagementValidationError(
            "User update conflicts with existing database records."
        )

    return _get_user_or_raise(db, user.id)



def update_user_status(
    db: Session,
    user_id: int,
    is_active: bool,
    current_user: User,
) -> User:

    user = _get_user_or_raise(db, user_id)

    if user.is_active == is_active:
        return user


        # Protect the last active administrator.
        # Prevent an administrator from deactivating their own account.
    if not is_active:
        # Protect the last active administrator.
        if user.role.name == "Admin":
            other_active_admins = _active_admin_count(db, user.id)

            if other_active_admins == 0:
                raise UserManagementValidationError(
                    "The last active Admin cannot be deactivated."
                )

        # Prevent self-deactivation when another Admin is available.
        if user.id == current_user.id:
            raise UserManagementValidationError(
                "You cannot deactivate your own account."
            )


    previous_status = user.is_active

    try:
        user.is_active = is_active
        db.flush()

        _write_audit(
            db,
            current_user,
            "user.activated" if is_active else "user.deactivated",
            user.id,
            {
                "previous_status": previous_status,
                "new_status": is_active,
            },
        )

        db.commit()
        db.refresh(user)

    except IntegrityError:
        db.rollback()
        raise UserManagementValidationError(
            "Account status update failed."
        )

    return _get_user_or_raise(db, user.id)



def list_roles(db: Session) -> list[Role]:
    return list(
        db.scalars(
            select(Role).order_by(Role.name)
        ).all()
    )


def list_departments(db: Session) -> list[Department]:
    return list(
        db.scalars(
            select(Department).order_by(Department.name)
        ).all()
    )


def list_permissions(db: Session) -> list[Permission]:
    return list(
        db.scalars(
            select(Permission).order_by(Permission.key)
        ).all()
    )


def get_role_permissions(
    db: Session,
    role_id: int,
) -> list[Permission]:

    role = db.get(Role, role_id)

    if role is None:
        raise UserManagementNotFoundError("Role not found.")

    return list(
        db.scalars(
            select(Permission)
            .join(
                RolePermission,
                RolePermission.permission_id == Permission.id,
            )
            .where(RolePermission.role_id == role_id)
            .order_by(Permission.key)
        ).all()
    )


def update_role_permissions(
    db: Session,
    role_id: int,
    permission_ids: list[int],
    current_user: User,
) -> list[Permission]:

    role = db.get(Role, role_id)

    if role is None:
        raise UserManagementNotFoundError("Role not found.")

    permissions = list(
        db.scalars(
            select(Permission).where(
                Permission.id.in_(permission_ids)
            )
        ).all()
    ) if permission_ids else []

    if len(permissions) != len(permission_ids):
        raise UserManagementValidationError(
            "One or more selected permissions do not exist."
        )


    # Protect the Admin role from administrative lockout.
    # Active Admin accounts must retain the complete baseline
    # administrative permission set.
    if role.name == "Admin" and _active_admin_count(db) > 0:
        required_admin_permissions = {
            "users.view",
            "users.create",
            "users.update",
            "users.deactivate",
            "roles.view",
            "roles.manage_permissions",
            "departments.view",
            "departments.manage",
        }

        selected_permission_keys = {
            permission.key for permission in permissions
        }

        missing_admin_permissions = (
            required_admin_permissions - selected_permission_keys
        )

        if missing_admin_permissions:
            missing = ", ".join(sorted(missing_admin_permissions))

            raise UserManagementValidationError(
                "The Admin role cannot lose its required "
                f"administrative permissions: {missing}"
            )


    try:
        db.query(RolePermission).filter(
            RolePermission.role_id == role_id
        ).delete(synchronize_session=False)

        for permission in permissions:
            db.add(
                RolePermission(
                    role_id=role_id,
                    permission_id=permission.id,
                )
            )

        _write_audit(
            db,
            current_user,
            "role.permissions_updated",
            role_id,
            {
                "role_name": role.name,
                "permission_ids": permission_ids,
                "permission_keys": [
                    permission.key for permission in permissions
                ],
            },
        )

        db.commit()

    except IntegrityError:
        db.rollback()
        raise UserManagementValidationError(
            "Role permission update failed."
        )

    return get_role_permissions(db, role_id)
