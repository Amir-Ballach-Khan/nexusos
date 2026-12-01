from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database import get_db
from app.models import User
from app.schemas.department_work_request import (
    DepartmentWorkRequestAssigneeResponse,
    DepartmentWorkRequestProgressUpdate,
)
from app.services.department_work_request_progress_service import (
    update_department_work_request_progress,
    WorkRequestProgressNotFoundError,
    WorkRequestProgressPermissionError,
    WorkRequestProgressValidationError,
)


router = APIRouter(
    prefix="/department-work-requests",
    tags=["Department Work Request Progress"],
)


@router.patch(
    "/assignments/{assignment_id}/progress",
    response_model=DepartmentWorkRequestAssigneeResponse,
)
def update_assignment_progress(
    assignment_id: int,
    progress_data: DepartmentWorkRequestProgressUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return update_department_work_request_progress(
            db=db,
            assignment_id=assignment_id,
            progress=progress_data.progress,
            current_user=current_user,
        )

    except WorkRequestProgressNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    except WorkRequestProgressPermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))

    except WorkRequestProgressValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc))