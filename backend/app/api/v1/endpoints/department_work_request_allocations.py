from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database import get_db
from app.models import User
from app.schemas.department_work_request import (
    DepartmentWorkRequestAssigneeResponse,
)
from app.services.department_work_request_allocation_service import (
    allocate_department_work_request,
    WorkRequestAllocationNotFoundError,
    WorkRequestAllocationPermissionError,
    WorkRequestAllocationValidationError,
)


router = APIRouter(
    prefix="/department-work-requests",
    tags=["Department Work Request Allocations"],
)


class DepartmentWorkRequestAllocationCreate(BaseModel):
    employee_ids: list[int] = Field(min_length=1)


@router.post(
    "/{request_id}/allocate",
    response_model=list[DepartmentWorkRequestAssigneeResponse],
)
def allocate_employees(
    request_id: int,
    allocation_data: DepartmentWorkRequestAllocationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return allocate_department_work_request(
            db=db,
            request_id=request_id,
            employee_ids=allocation_data.employee_ids,
            current_user=current_user,
        )

    except WorkRequestAllocationNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    except WorkRequestAllocationPermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))

    except WorkRequestAllocationValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc))