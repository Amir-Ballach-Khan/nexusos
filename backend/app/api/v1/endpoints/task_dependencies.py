
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database import get_db
from app.models import User

from app.schemas.task_dependency import (
    TaskDependencyCreate,
    TaskDependencyResponse,
    TaskDependencyItem,
    TaskBlockerResponse,
)

from app.services.task_dependency_service import (
    TaskDependencyNotFoundError,
    TaskDependencyPermissionError,
    TaskDependencyValidationError,
    add_task_dependency,
    remove_task_dependency,
    get_task_dependencies,
    get_task_blocker_status,
)


router = APIRouter(
    prefix="/tasks",
    tags=["Task Dependencies"],
)


def handle_dependency_exception(exc: Exception):
    if isinstance(exc, TaskDependencyNotFoundError):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        )

    if isinstance(exc, TaskDependencyPermissionError):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        )

    if isinstance(exc, TaskDependencyValidationError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )

    raise exc


@router.get(
    "/{task_id}/dependencies",
    response_model=list[TaskDependencyItem],
)
def list_task_dependencies(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_task_dependencies(
            db=db,
            task_id=task_id,
            current_user=current_user,
        )
    except (
        TaskDependencyNotFoundError,
        TaskDependencyPermissionError,
        TaskDependencyValidationError,
    ) as exc:
        handle_dependency_exception(exc)


@router.post(
    "/{task_id}/dependencies",
    response_model=TaskDependencyResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_task_dependency(
    task_id: int,
    dependency_data: TaskDependencyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return add_task_dependency(
            db=db,
            task_id=task_id,
            prerequisite_id=dependency_data.depends_on_task_id,
            current_user=current_user,
        )
    except (
        TaskDependencyNotFoundError,
        TaskDependencyPermissionError,
        TaskDependencyValidationError,
    ) as exc:
        handle_dependency_exception(exc)


@router.delete(
    "/{task_id}/dependencies/{prerequisite_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_task_dependency(
    task_id: int,
    prerequisite_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        remove_task_dependency(
            db=db,
            task_id=task_id,
            prerequisite_id=prerequisite_id,
            current_user=current_user,
        )
    except (
        TaskDependencyNotFoundError,
        TaskDependencyPermissionError,
        TaskDependencyValidationError,
    ) as exc:
        handle_dependency_exception(exc)


@router.get(
    "/{task_id}/blockers",
    response_model=TaskBlockerResponse,
)
def get_task_blockers(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_task_blocker_status(
            db=db,
            task_id=task_id,
            current_user=current_user,
        )
    except (
        TaskDependencyNotFoundError,
        TaskDependencyPermissionError,
        TaskDependencyValidationError,
    ) as exc:
        handle_dependency_exception(exc)
