
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from sqlalchemy import select, or_
from sqlalchemy import select, distinct
from app.models import Task, TaskAssignee
from app.models import Department, Project, User
from app.schemas.project import ProjectCreate, ProjectUpdate


class ProjectConflictError(Exception):
    """Raised when a project operation conflicts with database constraints."""


def commit_project_changes(db: Session) -> None:
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()

        raise ProjectConflictError(
            "Project operation conflicts with existing database records."
        ) from exc


def get_project_for_update(
    db: Session,
    project_id: int,
) -> Project | None:
    return db.get(Project, project_id)


def get_project(
    db: Session,
    project_id: int,
    current_user: User,
) -> Project | None:

    project = db.get(Project, project_id)

    if project is None:
        return None

    if current_user.role.name == "Manager":
        if project.manager_id != current_user.id:
            return None

    elif current_user.role.name == "Employee":
        if (
            current_user.department_id is None
            or project.department_id != current_user.department_id
        ):
            return None

    return project




def get_projects(
    db: Session,
    current_user: User,
    skip: int = 0,
    limit: int = 20,
) -> list[Project]:

    statement = select(Project)

    if current_user.role.name == "Manager":
        statement = statement.where(
            Project.manager_id == current_user.id
        )

    elif current_user.role.name == "Employee":
        if current_user.department_id is None:
            return []

        statement = statement.where(
            Project.department_id == current_user.department_id
        )

    statement = (
        statement
        .order_by(Project.id.desc())
        .offset(skip)
        .limit(limit)
    )

    return list(db.scalars(statement).all())


def create_project(
    db: Session,
    project_data: ProjectCreate,
) -> Project:
    # Validate referenced department
    if project_data.department_id is not None:
        department = db.get(Department, project_data.department_id)

        if department is None:
            raise ValueError("Department does not exist.")

    # Validate referenced manager
    if project_data.manager_id is not None:
        manager = db.get(User, project_data.manager_id)

        if manager is None:
            raise ValueError("Project manager does not exist.")

        if not manager.is_active:
            raise ValueError("Project manager is inactive.")

    project = Project(**project_data.model_dump())

    db.add(project)
    commit_project_changes(db)
    db.refresh(project)

    return project



def update_project(
    db: Session,
    project_id: int,
    project_data: ProjectUpdate,
) -> Project | None:
    project = db.get(Project, project_id)

    if project is None:
        return None

    updates = project_data.model_dump(exclude_unset=True)

    # Validate combined project dates
    new_start_date = updates.get(
        "start_date",
        project.start_date,
    )
    new_due_date = updates.get(
        "due_date",
        project.due_date,
    )

    if (
        new_start_date is not None
        and new_due_date is not None
        and new_due_date < new_start_date
    ):
        raise ValueError(
            "Due date cannot be earlier than start date."
        )

    # Validate department reference
    if "department_id" in updates and updates["department_id"] is not None:
        if db.get(Department, updates["department_id"]) is None:
            raise ValueError("Department does not exist.")

    # Validate manager reference
    if "manager_id" in updates and updates["manager_id"] is not None:
        manager = db.get(User, updates["manager_id"])

        if manager is None:
            raise ValueError("Project manager does not exist.")

        if not manager.is_active:
            raise ValueError("Project manager is inactive.")

    # Apply validated updates
    for field, value in updates.items():
        setattr(project, field, value)

    db.commit()
    db.refresh(project)

    return project



def archive_project(
    db: Session,
    project_id: int,
) -> Project | None:
    project = db.get(Project, project_id)

    if project is None:
        return None

    project.status = "archived"

    db.commit()
    db.refresh(project)

    return project


def get_project_team(
    db: Session,
    project_id: int,
) -> list[User]:

    statement = (
        select(User)
        .join(TaskAssignee, TaskAssignee.user_id == User.id)
        .join(Task, Task.id == TaskAssignee.task_id)
        .where(
            Task.project_id == project_id,
            TaskAssignee.status != "removed",
            User.is_active.is_(True),
        )
        .distinct()
        .order_by(User.full_name)
    )

    return list(db.scalars(statement).all())
