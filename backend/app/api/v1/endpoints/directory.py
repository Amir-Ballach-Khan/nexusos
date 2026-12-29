
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.dependencies import get_current_user
from app.database import get_db
from app.models import Department, Project, Role, User


router = APIRouter(tags=["Directory"])


@router.get("/departments")
def list_departments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    departments = db.scalars(
        select(Department).order_by(Department.name)
    ).all()

    return [
        {
            "id": department.id,
            "name": department.name,
            "description": department.description,
        }
        for department in departments
    ]


@router.get("/organization")
def get_organization_directory(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Return the authenticated user's organization directory.

    Includes active users and all departments, including departments
    that currently have no active members.
    """

    people = db.scalars(
        select(User)
        .options(
            selectinload(User.role),
            selectinload(User.department),
        )
        .where(User.is_active.is_(True))
        .order_by(User.full_name, User.id)
    ).all()

    department_member_counts = dict(
        db.execute(
            select(
                User.department_id,
                func.count(User.id),
            )
            .where(
                User.is_active.is_(True),
                User.department_id.is_not(None),
            )
            .group_by(User.department_id)
        ).all()
    )

    departments = db.scalars(
        select(Department).order_by(Department.name)
    ).all()

    return {
        "total_people": len(people),
        "total_departments": len(departments),
        "people": [
            {
                "id": person.id,
                "full_name": person.full_name,
                "role_name": person.role.name,
                "department_id": person.department_id,
                "department_name": (
                    person.department.name
                    if person.department
                    else None
                ),
            }
            for person in people
        ],
        "departments": [
            {
                "id": department.id,
                "name": department.name,
                "description": department.description,
                "member_count": department_member_counts.get(
                    department.id, 0
                ),
            }
            for department in departments
        ],
    }


@router.get("/users/project-managers")
def list_project_managers(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    managers = db.scalars(
        select(User)
        .join(User.role)
        .options(selectinload(User.department))
        .where(
            Role.name == "Manager",
            User.is_active.is_(True),
        )
        .order_by(User.full_name)
    ).all()

    return [
        {
            "id": manager.id,
            "full_name": manager.full_name,
            "department_id": manager.department_id,
            "department_name": (
                manager.department.name
                if manager.department
                else None
            ),
        }
        for manager in managers
    ]


@router.get("/users/eligible-task-assignees")
def list_eligible_task_assignees(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role.name not in ("Admin", "Manager"):
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to view eligible employees.",
        )

    project = db.scalar(
        select(Project)
        .options(selectinload(Project.department))
        .where(Project.id == project_id)
    )

    if project is None:
        raise HTTPException(
            status_code=404,
            detail="Project not found.",
        )

    if (
        current_user.role.name == "Manager"
        and project.manager_id != current_user.id
    ):
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to manage this project.",
        )

    if project.status == "archived":
        raise HTTPException(
            status_code=400,
            detail="Cannot assign employees to an archived project.",
        )

    if project.department_id is None:
        raise HTTPException(
            status_code=400,
            detail="This project does not have an assigned department.",
        )

    employees = db.scalars(
        select(User)
        .join(User.role)
        .options(selectinload(User.department))
        .where(
            Role.name == "Employee",
            User.is_active.is_(True),
            User.department_id == project.department_id,
        )
        .order_by(User.full_name)
    ).all()

    return [
        {
            "id": employee.id,
            "full_name": employee.full_name,
            "email": employee.email,
            "department_id": employee.department_id,
            "department_name": (
                employee.department.name
                if employee.department
                else None
            ),
        }
        for employee in employees
    ]
