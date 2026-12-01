from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database import get_db
from app.models import User
from app.schemas.department_work_request import (
    DepartmentWorkRequestReview,
    DepartmentWorkRequestResponse,
)
from app.services.department_work_request_review_service import (
    review_department_work_request,
    WorkRequestReviewNotFoundError,
    WorkRequestReviewPermissionError,
    WorkRequestReviewValidationError,
)


router = APIRouter(
    prefix="/department-work-requests",
    tags=["Department Work Request Reviews"],
)


@router.post(
    "/{request_id}/review",
    response_model=DepartmentWorkRequestResponse,
)
def review_work_request(
    request_id: int,
    review_data: DepartmentWorkRequestReview,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return review_department_work_request(
            db=db,
            request_id=request_id,
            review_data=review_data,
            current_user=current_user,
        )

    except WorkRequestReviewNotFoundError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        )

    except WorkRequestReviewPermissionError as exc:
        raise HTTPException(
            status_code=403,
            detail=str(exc),
        )

    except WorkRequestReviewValidationError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )