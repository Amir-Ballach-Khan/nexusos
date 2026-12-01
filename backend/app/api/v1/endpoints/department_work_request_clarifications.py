
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database import get_db
from app.models import (
    DepartmentWorkRequest,
    DepartmentWorkRequestClarification,
    User,
)
from app.schemas.department_work_request import (
    DepartmentWorkRequestClarificationCreate,
    DepartmentWorkRequestClarificationResponse,
)
from app.services.department_work_request_clarification_service import (
    request_clarification,
    respond_to_clarification,
    ClarificationNotFoundError,
    ClarificationPermissionError,
    ClarificationValidationError,
)


router = APIRouter(
    prefix="/department-work-requests",
    tags=["Department Work Request Clarifications"],
)


@router.post(
    "/{request_id}/clarifications",
    response_model=DepartmentWorkRequestClarificationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_clarification(
    request_id: int,
    data: DepartmentWorkRequestClarificationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return request_clarification(
            db,
            request_id,
            data.message,
            current_user,
        )

    except ClarificationNotFoundError as exc:
        raise HTTPException(404, detail=str(exc)) from exc

    except ClarificationPermissionError as exc:
        raise HTTPException(403, detail=str(exc)) from exc

    except ClarificationValidationError as exc:
        raise HTTPException(400, detail=str(exc)) from exc


@router.post(
    "/{request_id}/clarifications/respond",
    response_model=DepartmentWorkRequestClarificationResponse,
    status_code=status.HTTP_201_CREATED,
)
def respond_clarification(
    request_id: int,
    data: DepartmentWorkRequestClarificationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return respond_to_clarification(
            db,
            request_id,
            data.message,
            current_user,
        )

    except ClarificationNotFoundError as exc:
        raise HTTPException(404, detail=str(exc)) from exc

    except ClarificationPermissionError as exc:
        raise HTTPException(403, detail=str(exc)) from exc

    except ClarificationValidationError as exc:
        raise HTTPException(400, detail=str(exc)) from exc


@router.get(
    "/{request_id}/clarifications",
    response_model=list[DepartmentWorkRequestClarificationResponse],
)
def get_clarification_history(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    work_request = db.get(DepartmentWorkRequest, request_id)

    if work_request is None:
        raise HTTPException(404, detail="Work request not found.")

    if current_user.role.name == "Admin":
        pass

    elif current_user.role.name == "Manager":
        is_requester = current_user.id == work_request.requested_by
        is_target_manager = (
            current_user.department_id == work_request.target_department_id
        )

        if not is_requester and not is_target_manager:
            raise HTTPException(
                403,
                detail="You cannot access this clarification history.",
            )

    else:
        raise HTTPException(
            403,
            detail="You cannot access this clarification history.",
        )

    return list(
        db.scalars(
            select(DepartmentWorkRequestClarification)
            .where(
                DepartmentWorkRequestClarification.request_id == request_id
            )
            .order_by(DepartmentWorkRequestClarification.created_at)
        ).all()
    )
