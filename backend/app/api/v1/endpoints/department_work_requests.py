from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.dependencies import require_roles
from app.database import get_db
from app.models import User
from app.schemas.department_work_request import (
    DepartmentWorkRequestCreate,
    DepartmentWorkRequestResponse,
)
from app.services.department_work_request_service import (
    create_department_work_request,
    WorkRequestNotFoundError,
    WorkRequestPermissionError,
    WorkRequestValidationError,
)

from app.services.department_work_request_cancellation_service import (
    cancel_department_work_request,
    WorkRequestCancellationNotFoundError,
    WorkRequestCancellationPermissionError,
    WorkRequestCancellationValidationError,
)


router = APIRouter(
    prefix="/department-work-requests",
    tags=["Department Work Requests"],
)


@router.post(
    "/",
    response_model=DepartmentWorkRequestResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_work_request(
    request_data: DepartmentWorkRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Manager")),
):
    try:
        return create_department_work_request(
            db,
            request_data,
            current_user,
        )

    except WorkRequestPermissionError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc

    except WorkRequestNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    except WorkRequestValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc


@router.post(
    "/{request_id}/cancel",
    response_model=DepartmentWorkRequestResponse,
    status_code=status.HTTP_200_OK,
)
def cancel_work_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Manager")),
):
    try:
        return cancel_department_work_request(
            db=db,
            request_id=request_id,
            current_user=current_user,
        )

    except WorkRequestCancellationNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    except WorkRequestCancellationPermissionError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc

    except WorkRequestCancellationValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
