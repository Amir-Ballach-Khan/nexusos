
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database import get_db
from app.models import User

from app.schemas.task import (
    TaskCreate,
    TaskUpdate,
    TaskResponse,
    TaskAssigneeCreate,
    TaskAssigneeResponse,
    TaskProgressUpdate,
    TaskSubmissionCreate,
    TaskSubmissionResponse,
    TaskApprovalDecision,
    TaskApprovalResponse,
    TaskSubmissionDetailResponse,
    TaskAssigneeDetailResponse,
)

from app.services.task_service import (
    TaskNotFoundError,
    TaskPermissionError,
    TaskValidationError,
    create_task,
    get_tasks,
    get_task,
    update_task,
    assign_task_employees,
    update_task_progress,
    get_my_task_assignment,
    get_task_history,
    remove_task_assignee,
    get_task_assignees,
)

from app.services.task_submission_service import (
    TaskSubmissionNotFoundError,
    TaskSubmissionPermissionError,
    TaskSubmissionValidationError,
    submit_task_for_review,
    review_task_submission,
)

from app.services.task_submission_read_service import (
    get_task_submission_history,
    get_task_submission_detail,
    get_pending_task_reviews,
)


router = APIRouter(
    prefix="/tasks",
    tags=["Tasks"],
)


def handle_task_exception(exc: Exception):
    if isinstance(
        exc,
        (TaskNotFoundError, TaskSubmissionNotFoundError),
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        )

    if isinstance(
        exc,
        (TaskPermissionError, TaskSubmissionPermissionError),
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        )

    if isinstance(
        exc,
        (TaskValidationError, TaskSubmissionValidationError),
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )

    raise exc


# --------------------------------------------------
# TASK SUBMISSION READ ENDPOINTS
# --------------------------------------------------

@router.get(
    "/review-queue",
    response_model=list[TaskSubmissionDetailResponse],
)
def list_pending_task_reviews(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_pending_task_reviews(
            db=db,
            current_user=current_user,
        )
    except (
        TaskSubmissionNotFoundError,
        TaskSubmissionPermissionError,
    ) as exc:
        handle_task_exception(exc)


@router.get(
    "/submissions/{submission_id}",
    response_model=TaskSubmissionDetailResponse,
)
def get_submission_details(
    submission_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_task_submission_detail(
            db=db,
            submission_id=submission_id,
            current_user=current_user,
        )
    except (
        TaskSubmissionNotFoundError,
        TaskSubmissionPermissionError,
    ) as exc:
        handle_task_exception(exc)


@router.get(
    "/{task_id}/submissions",
    response_model=list[TaskSubmissionDetailResponse],
)
def list_task_submissions(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_task_submission_history(
            db=db,
            task_id=task_id,
            current_user=current_user,
        )
    except (
        TaskSubmissionNotFoundError,
        TaskSubmissionPermissionError,
    ) as exc:
        handle_task_exception(exc)


# --------------------------------------------------
# TASK HISTORY
# --------------------------------------------------

@router.get(
    "/{task_id}/history",
    response_model=list[dict],
)
def list_task_history(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_task_history(
            db=db,
            task_id=task_id,
            current_user=current_user,
        )
    except (
        TaskNotFoundError,
        TaskPermissionError,
    ) as exc:
        handle_task_exception(exc)


# --------------------------------------------------
# TASK ASSIGNMENT READ ENDPOINT
# --------------------------------------------------

@router.get(
    "/{task_id}/my-assignment",
    response_model=TaskAssigneeResponse,
)
def get_my_assignment(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_my_task_assignment(
            db=db,
            task_id=task_id,
            current_user=current_user,
        )
    except (
        TaskNotFoundError,
        TaskPermissionError,
        TaskValidationError,
    ) as exc:
        handle_task_exception(exc)


# --------------------------------------------------
# TASK LIST AND CRUD ENDPOINTS
# --------------------------------------------------

@router.get("/", response_model=list[TaskResponse])
def list_tasks(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    project_id: int | None = Query(default=None, ge=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    overdue_only: bool = Query(default=False),
):
    try:
        return get_tasks(
            db=db,
            current_user=current_user,
            skip=skip,
            limit=limit,
            project_id=project_id,
            overdue_only=overdue_only,
        )
    except (TaskPermissionError, TaskValidationError) as exc:
        handle_task_exception(exc)


@router.post(
    "/",
    response_model=TaskResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_new_task(
    task_data: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return create_task(
            db=db,
            task_data=task_data,
            current_user=current_user,
        )
    except (
        TaskPermissionError,
        TaskValidationError,
    ) as exc:
        handle_task_exception(exc)


@router.get(
    "/{task_id}",
    response_model=TaskResponse,
)
def get_task_details(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_task(
            db=db,
            task_id=task_id,
            current_user=current_user,
        )
    except (
        TaskNotFoundError,
        TaskPermissionError,
    ) as exc:
        handle_task_exception(exc)


@router.patch(
    "/{task_id}",
    response_model=TaskResponse,
)
def update_existing_task(
    task_id: int,
    task_data: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return update_task(
            db=db,
            task_id=task_id,
            task_data=task_data,
            current_user=current_user,
        )
    except (
        TaskNotFoundError,
        TaskPermissionError,
        TaskValidationError,
    ) as exc:
        handle_task_exception(exc)


# --------------------------------------------------
# TASK ASSIGNMENT ENDPOINTS
# --------------------------------------------------
@router.get(
    "/{task_id}/assignments",
    response_model=list[TaskAssigneeDetailResponse],
)
def list_task_assignments(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_task_assignees(
            db=db,
            task_id=task_id,
            current_user=current_user,
        )
    except (
        TaskNotFoundError,
        TaskPermissionError,
        TaskValidationError,
    ) as exc:
        handle_task_exception(exc)

@router.post(
    "/{task_id}/assign",
    response_model=list[TaskAssigneeResponse],
    status_code=status.HTTP_201_CREATED,
)
def assign_task(
    task_id: int,
    assignment_data: TaskAssigneeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return assign_task_employees(
            db=db,
            task_id=task_id,
            employee_ids=assignment_data.employee_ids,
            current_user=current_user,
        )
    except (
        TaskNotFoundError,
        TaskPermissionError,
        TaskValidationError,
    ) as exc:
        handle_task_exception(exc)


@router.delete(
    "/{task_id}/assignments/{assignment_id}",
    response_model=TaskAssigneeResponse,
)
def remove_task_assignment(
    task_id: int,
    assignment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return remove_task_assignee(
            db=db,
            task_id=task_id,
            assignment_id=assignment_id,
            current_user=current_user,
        )
    except (
        TaskNotFoundError,
        TaskPermissionError,
        TaskValidationError,
    ) as exc:
        handle_task_exception(exc)


@router.patch(
    "/{task_id}/progress",
    response_model=TaskAssigneeResponse,
)
def update_employee_task_progress(
    task_id: int,
    progress_data: TaskProgressUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return update_task_progress(
            db=db,
            task_id=task_id,
            progress=progress_data.progress,
            current_user=current_user,
        )
    except (
        TaskNotFoundError,
        TaskPermissionError,
        TaskValidationError,
    ) as exc:
        handle_task_exception(exc)


# --------------------------------------------------
# TASK SUBMISSION ENDPOINT
# --------------------------------------------------

@router.post(
    "/{task_id}/submissions",
    response_model=TaskSubmissionResponse,
    status_code=status.HTTP_201_CREATED,
)
def submit_task(
    task_id: int,
    submission_data: TaskSubmissionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return submit_task_for_review(
            db=db,
            task_id=task_id,
            submission_data=submission_data,
            current_user=current_user,
        )
    except (
        TaskSubmissionNotFoundError,
        TaskSubmissionPermissionError,
        TaskSubmissionValidationError,
    ) as exc:
        handle_task_exception(exc)


# --------------------------------------------------
# TASK REVIEW ENDPOINT
# --------------------------------------------------

@router.post(
    "/submissions/{submission_id}/review",
    response_model=TaskApprovalResponse,
    status_code=status.HTTP_201_CREATED,
)
def review_task(
    submission_id: int,
    review_data: TaskApprovalDecision,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return review_task_submission(
            db=db,
            submission_id=submission_id,
            review_data=review_data,
            current_user=current_user,
        )
    except (
        TaskSubmissionNotFoundError,
        TaskSubmissionPermissionError,
        TaskSubmissionValidationError,
    ) as exc:
        handle_task_exception(exc)
