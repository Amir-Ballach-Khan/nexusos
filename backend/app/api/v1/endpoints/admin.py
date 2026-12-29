
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_permissions
from app.database import get_db
from app.models import User
from app.schemas.user_management import (
    DepartmentResponse,
    PermissionResponse,
    RolePermissionUpdate,
    RoleResponse,
    UserCreate,
    UserDirectoryResponse,
    UserResponse,
    UserStatusUpdate,
    UserUpdate,
)
from app.services import user_management_service as service


router = APIRouter(
    prefix="/admin",
    tags=["Administration"],
)


def serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "is_active": user.is_active,
        "role_id": user.role_id,
        "role_name": user.role.name,
        "department_id": user.department_id,
        "department_name": (
            user.department.name if user.department else None
        ),
    }


def handle_service_error(error: Exception) -> HTTPException:
    if isinstance(error, service.UserManagementNotFoundError):
        return HTTPException(status_code=404, detail=str(error))

    if isinstance(error, service.UserManagementPermissionError):
        return HTTPException(status_code=403, detail=str(error))

    if isinstance(error, service.UserManagementValidationError):
        return HTTPException(status_code=400, detail=str(error))

    return HTTPException(
        status_code=500,
        detail="An unexpected administration error occurred.",
    )


@router.get(
    "/users",
    response_model=UserDirectoryResponse,
)
def admin_list_users(
    search: str | None = Query(default=None, max_length=150),
    role_id: int | None = Query(default=None, gt=0),
    department_id: int | None = Query(default=None, gt=0),
    is_active: bool | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permissions("users.view")
    ),
):
    users, total = service.list_users(
        db=db,
        search=search,
        role_id=role_id,
        department_id=department_id,
        is_active=is_active,
        skip=skip,
        limit=limit,
    )

    return {
        "items": [serialize_user(user) for user in users],
        "total": total,
        "skip": skip,
        "limit": limit,
    }


@router.post(
    "/users",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_user(
    user_data: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permissions("users.create")
    ),
):
    try:
        user = service.create_user(db, user_data, current_user)
        return serialize_user(user)
    except Exception as error:
        raise handle_service_error(error) from error


@router.get(
    "/users/{user_id}",
    response_model=UserResponse,
)
def admin_get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permissions("users.view")
    ),
):
    try:
        return serialize_user(service.get_user(db, user_id))
    except Exception as error:
        raise handle_service_error(error) from error


@router.patch(
    "/users/{user_id}",
    response_model=UserResponse,
)
def admin_update_user(
    user_id: int,
    user_data: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permissions("users.update")
    ),
):
    try:
        user = service.update_user(
            db,
            user_id,
            user_data,
            current_user,
        )
        return serialize_user(user)
    except Exception as error:
        raise handle_service_error(error) from error


@router.patch(
    "/users/{user_id}/status",
    response_model=UserResponse,
)
def admin_update_user_status(
    user_id: int,
    status_data: UserStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permissions("users.deactivate")
    ),
):
    try:
        user = service.update_user_status(
            db,
            user_id,
            status_data.is_active,
            current_user,
        )
        return serialize_user(user)
    except Exception as error:
        raise handle_service_error(error) from error


@router.get(
    "/roles",
    response_model=list[RoleResponse],
)
def admin_list_roles(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permissions("roles.view")
    ),
):
    return service.list_roles(db)


@router.get(
    "/departments",
    response_model=list[DepartmentResponse],
)
def admin_list_departments(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permissions("departments.view")
    ),
):
    return service.list_departments(db)


@router.get(
    "/permissions",
    response_model=list[PermissionResponse],
)
def admin_list_permissions(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permissions("roles.manage_permissions")
    ),
):
    return service.list_permissions(db)


@router.get(
    "/roles/{role_id}/permissions",
    response_model=list[PermissionResponse],
)
def admin_get_role_permissions(
    role_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permissions("roles.view")
    ),
):
    try:
        return service.get_role_permissions(db, role_id)
    except Exception as error:
        raise handle_service_error(error) from error


@router.put(
    "/roles/{role_id}/permissions",
    response_model=list[PermissionResponse],
)
def admin_update_role_permissions(
    role_id: int,
    permission_data: RolePermissionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_permissions("roles.manage_permissions")
    ),
):
    try:
        return service.update_role_permissions(
            db,
            role_id,
            permission_data.permission_ids,
            current_user,
        )
    except Exception as error:
        raise handle_service_error(error) from error
