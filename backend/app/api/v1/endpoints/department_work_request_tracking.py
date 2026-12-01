
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database import get_db
from app.models.user import User
from app.schemas.department_work_request import (
    DepartmentWorkRequestProgressSummary,
    DepartmentWorkRequestAssignmentDetailResponse,
    MyDepartmentWorkAssignmentResponse,
)
from app.services.department_work_request_tracking_service import (
    get_department_work_request_progress_summary,
    WorkRequestTrackingNotFoundError,
    WorkRequestTrackingPermissionError,
    get_department_work_request_assignments,
    get_my_department_work_assignments,
)

router = APIRouter()


@router.get(
    "/{request_id}/progress",
    response_model=DepartmentWorkRequestProgressSummary,
)
def get_work_request_progress(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_department_work_request_progress_summary(
            db=db,
            request_id=request_id,
            current_user=current_user,
        )

    except WorkRequestTrackingNotFoundError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        )

    except WorkRequestTrackingPermissionError as exc:
        raise HTTPException(
            status_code=403,
            detail=str(exc),
        )


@router.get(
    "/{request_id}/assignments",
    response_model=list[DepartmentWorkRequestAssignmentDetailResponse],
)
def get_work_request_assignments(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_department_work_request_assignments(
            db=db,
            request_id=request_id,
            current_user=current_user,
        )

    except WorkRequestTrackingNotFoundError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        )

    except WorkRequestTrackingPermissionError as exc:
        raise HTTPException(
            status_code=403,
            detail=str(exc),
        )


@router.get(
    "/my-assignments",
    response_model=list[MyDepartmentWorkAssignmentResponse],
)
def get_my_assignments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_my_department_work_assignments(
            db=db,
            current_user=current_user,
        )

    except WorkRequestTrackingPermissionError as exc:
        raise HTTPException(
            status_code=403,
            detail=str(exc),
        )
