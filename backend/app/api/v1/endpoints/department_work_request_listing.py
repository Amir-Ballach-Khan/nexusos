from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.dependencies import require_roles
from app.database import get_db
from app.models.user import User
from app.schemas.department_work_request import (
    DepartmentWorkRequestListItemResponse,
)
from app.services.department_work_request_list_service import (
    get_department_work_requests,
)


router = APIRouter(
    prefix="/department-work-requests",
    tags=["Department Work Requests"],
)


@router.get(
    "/",
    response_model=list[DepartmentWorkRequestListItemResponse],
)
def list_department_work_requests(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("Admin", "Manager")
    ),
):
    return get_department_work_requests(
        db=db,
        current_user=current_user,
        skip=skip,
        limit=limit,
    )