
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.core.dependencies import get_current_user, require_roles
from app.schemas.project_team import ProjectTeamMemberResponse
from app.core.dependencies import require_roles
from app.database import get_db
from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate,
    ProjectResponse,
)
from app.services import project_service
from app.services.project_service import ProjectConflictError


router = APIRouter(prefix="/projects", tags=["Projects"])


@router.post(
    "/",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_project(
    project_data: ProjectCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin")),
):
    try:
        return project_service.create_project(db, project_data)

    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )

    except ProjectConflictError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        )



@router.get(
    "/",
    response_model=list[ProjectResponse],
)
def list_projects(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin", "Manager", "Employee")),
):
    return project_service.get_projects(
        db,
        current_user,
        skip,
        limit,
    )




@router.get(
    "/{project_id}",
    response_model=ProjectResponse,
)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin", "Manager", "Employee")),
):
    project = project_service.get_project(
        db,
        project_id,
        current_user,
    )

    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )

    return project


@router.get(
    "/{project_id}/team",
    response_model=list[ProjectTeamMemberResponse],
)
def get_project_team(
    project_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("Admin", "Manager", "Employee")
    ),
):
    project = project_service.get_project(
        db,
        project_id,
        current_user,
    )

    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )

    members = project_service.get_project_team(
        db,
        project_id,
    )

    return [
        {
            "id": member.id,
            "full_name": member.full_name,
            "department_name": (
                member.department.name
                if member.department
                else None
            ),
        }
        for member in members
    ]


@router.patch("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: int,
    project_data: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin", "Manager")),
):
    # Managers cannot reassign project ownership.
    if current_user.role.name == "Manager":
        if "manager_id" in project_data.model_fields_set:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Managers cannot change project ownership.",
            )

    project = project_service.get_project_for_update(
       db,
       project_id,
    )

    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )

    # Managers can only update projects assigned to them.
    if (
        current_user.role.name == "Manager"
        and project.manager_id != current_user.id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only update projects assigned to you.",
        )

    try:
        project = project_service.update_project(
            db,
            project_id,
            project_data,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )
    except ProjectConflictError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        )

    return project




@router.post("/{project_id}/archive", response_model=ProjectResponse)
def archive_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin")),
):
    try:
        project = project_service.archive_project(db, project_id)
    except ProjectConflictError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        )

    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )

    return project
