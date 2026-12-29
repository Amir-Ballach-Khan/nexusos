
from datetime import date, datetime, timezone

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import (
    AuditLog,
    Notification,
    Project,
    Role,
    Task,
    TaskAssignee,
    TaskHistory,
    User,
)
from app.schemas.task import TaskCreate, TaskUpdate
from app.services.task_dependency_rules import (
    get_unresolved_dependencies,
    get_blocker_message,
)

class TaskNotFoundError(Exception):
    pass


class TaskPermissionError(Exception):
    pass


class TaskValidationError(Exception):
    pass


def _json_value(value):
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    return value


def _task_snapshot(task: Task) -> dict:
    return {
        "title": task.title,
        "description": task.description,
        "status": task.status,
        "priority": task.priority,
        "project_id": task.project_id,
        "due_date": _json_value(task.due_date),
    }


def _get_active_assignment(
    db: Session,
    task_id: int,
    user_id: int,
) -> TaskAssignee | None:
    return db.scalar(
        select(TaskAssignee).where(
            TaskAssignee.task_id == task_id,
            TaskAssignee.user_id == user_id,
            TaskAssignee.status != "removed",
        )
    )


def _get_visible_project(
    db: Session,
    project_id: int,
    current_user: User,
) -> Project:
    project = db.get(Project, project_id)

    if project is None:
        raise TaskValidationError("Project not found.")

    role = current_user.role.name

    if role == "Admin":
        return project

    if role == "Manager":
        if project.manager_id != current_user.id:
            raise TaskPermissionError(
                "You can only manage tasks in your own projects."
            )
        return project

    if role == "Employee":
        if (
            current_user.department_id is None
            or project.department_id != current_user.department_id
        ):
            raise TaskPermissionError(
                "You cannot access tasks outside your department."
            )
        return project

    raise TaskPermissionError("Unsupported user role.")


def create_task(
    db: Session,
    task_data: TaskCreate,
    current_user: User,
) -> Task:
    if current_user.role.name not in ("Admin", "Manager"):
        raise TaskPermissionError(
            "Only Admins and Managers can create tasks."
        )

    project = _get_visible_project(
        db,
        task_data.project_id,
        current_user,
    )

    if project.status == "archived":
        raise TaskValidationError(
            "Tasks cannot be created in archived projects."
        )

    if (
        task_data.due_date is not None
        and project.due_date is not None
        and task_data.due_date > project.due_date
    ):
        raise TaskValidationError(
            "Task due date cannot be later than the project due date."
        )

    task = Task(
        **task_data.model_dump(),
        created_by=current_user.id,
    )

    db.add(task)
    db.flush()

    snapshot = _task_snapshot(task)

    db.add(
        TaskHistory(
            task_id=task.id,
            actor_id=current_user.id,
            action="task.created",
            before_data=None,
            after_data=snapshot,
        )
    )

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="task.created",
            entity_type="task",
            entity_id=str(task.id),
            details={
                "project_id": project.id,
                "title": task.title,
                "priority": task.priority,
            },
        )
    )

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise TaskValidationError(
            "Task creation conflicts with existing database records."
        )

    db.refresh(task)
    return task


def get_tasks(
    db: Session,
    current_user: User,
    skip: int = 0,
    limit: int = 20,
    project_id: int | None = None,
    overdue_only: bool = False,
) -> list[Task]:
    statement = select(Task).join(
        Project,
        Project.id == Task.project_id,
    )

    role = current_user.role.name

    # Validate access to the requested project.
    if project_id is not None:
        _get_visible_project(
            db=db,
            project_id=project_id,
            current_user=current_user,
        )

        statement = statement.where(
            Task.project_id == project_id
        )

    if overdue_only:
        statement = statement.where(
            Task.due_date < date.today(),
            Task.status.notin_(("completed", "cancelled")),
        )

    if role == "Manager":
        statement = statement.where(
            Project.manager_id == current_user.id
        )

    elif role == "Employee":
        statement = (
            statement
            .join(
                TaskAssignee,
                TaskAssignee.task_id == Task.id,
            )
            .where(
                TaskAssignee.user_id == current_user.id,
                TaskAssignee.status != "removed",
            )
        )

    elif role != "Admin":
        raise TaskPermissionError("Unsupported user role.")

    statement = (
        statement
        .order_by(Task.id.desc())
        .offset(skip)
        .limit(limit)
    )

    return list(db.scalars(statement).unique().all())


def get_task(
    db: Session,
    task_id: int,
    current_user: User,
) -> Task:
    task = db.get(Task, task_id)

    if task is None:
        raise TaskNotFoundError("Task not found.")

    project = db.get(Project, task.project_id)

    if project is None:
        raise TaskNotFoundError("Task project not found.")

    role = current_user.role.name

    if role == "Admin":
        return task

    if role == "Manager":
        if project.manager_id != current_user.id:
            raise TaskPermissionError(
                "You cannot access this task."
            )
        return task

    if role == "Employee":
        assignment = _get_active_assignment(
            db,
            task_id,
            current_user.id,
        )

        if assignment is None:
            raise TaskPermissionError(
                "You can only access tasks assigned to you."
            )

        return task

    raise TaskPermissionError("Unsupported user role.")


def update_task(
    db: Session,
    task_id: int,
    task_data: TaskUpdate,
    current_user: User,
) -> Task:
    task = get_task(db, task_id, current_user)

    if current_user.role.name not in ("Admin", "Manager"):
        raise TaskPermissionError(
            "Only Admins and Managers can update task details."
        )

    updates = task_data.model_dump(exclude_unset=True)

    if updates.get("status") == "completed":
        blockers = get_unresolved_dependencies(db, task.id)

        if blockers:
            raise TaskValidationError(
               get_blocker_message(blockers)
            )


    if not updates:
        return task

    project = db.get(Project, task.project_id)

    before_snapshot = _task_snapshot(task)

    new_due_date = updates.get("due_date", task.due_date)

    if (
        new_due_date is not None
        and project.due_date is not None
        and new_due_date > project.due_date
    ):
        raise TaskValidationError(
            "Task due date cannot be later than the project due date."
        )

    for field, value in updates.items():
        setattr(task, field, value)

    after_snapshot = _task_snapshot(task)

    db.add(
        TaskHistory(
            task_id=task.id,
            actor_id=current_user.id,
            action="task.updated",
            before_data=before_snapshot,
            after_data=after_snapshot,
        )
    )

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="task.updated",
            entity_type="task",
            entity_id=str(task.id),
            details={"updated_fields": list(updates.keys())},
        )
    )

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise TaskValidationError(
            "Task update conflicts with database constraints."
        )

    db.refresh(task)
    return task

def get_task_assignees(
    db: Session,
    task_id: int,
    current_user: User,
) -> list[dict]:
    get_task(db, task_id, current_user)

    if current_user.role.name not in ("Admin", "Manager"):
        raise TaskPermissionError(
            "Only Admins and Managers can view the task assignment roster."
        )

    rows = db.execute(
        select(TaskAssignee, User)
        .join(User, TaskAssignee.user_id == User.id)
        .where(
            TaskAssignee.task_id == task_id,
            TaskAssignee.status != "removed",
        )
        .order_by(TaskAssignee.assigned_at, TaskAssignee.id)
    ).all()

    return [
        {
            "id": assignment.id,
            "task_id": assignment.task_id,
            "user_id": assignment.user_id,
            "employee_name": employee.full_name,
            "employee_email": employee.email,
            "status": assignment.status,
            "progress": assignment.progress,
            "assigned_at": assignment.assigned_at,
            "ended_at": assignment.ended_at,
        }
        for assignment, employee in rows
    ]

def assign_task_employees(
    db: Session,
    task_id: int,
    employee_ids: list[int],
    current_user: User,
) -> list[TaskAssignee]:
    task = get_task(db, task_id, current_user)

    if current_user.role.name not in ("Admin", "Manager"):
        raise TaskPermissionError(
            "Only Admins and Managers can assign employees."
        )

    if not employee_ids:
        raise TaskValidationError(
            "At least one employee must be selected."
        )

    if len(employee_ids) != len(set(employee_ids)):
        raise TaskValidationError(
            "Duplicate employee IDs were provided."
        )

    project = db.get(Project, task.project_id)

    if project.department_id is None:
        raise TaskValidationError(
            "The project must have a department before assigning employees."
        )

    employees = list(
        db.scalars(
            select(User)
            .join(Role, User.role_id == Role.id)
            .where(
                User.id.in_(employee_ids),
                User.department_id == project.department_id,
                User.is_active.is_(True),
                Role.name == "Employee",
            )
        ).all()
    )

    if len(employees) != len(employee_ids):
        raise TaskValidationError(
            "One or more employees are invalid, inactive, "
            "or outside the project department."
        )

    existing_ids = set(
        db.scalars(
            select(TaskAssignee.user_id).where(
                TaskAssignee.task_id == task_id,
                TaskAssignee.user_id.in_(employee_ids),
                TaskAssignee.status != "removed",
            )
        ).all()
    )

    if existing_ids:
        raise TaskValidationError(
            "One or more employees are already assigned to this task."
        )

    assignments = []

    for employee in employees:
        assignment = TaskAssignee(
            task_id=task_id,
            user_id=employee.id,
        )

        db.add(assignment)
        assignments.append(assignment)

        db.add(
            Notification(
                user_id=employee.id,
                title="New task assignment",
                message=(
                    f"You have been assigned to task "
                    f"#{task_id}: {task.title}."
                ),
                type="info",
            )
        )

    db.flush()

    for assignment in assignments:
        db.add(
            TaskHistory(
                task_id=task_id,
                actor_id=current_user.id,
                action="task.employee_assigned",
                before_data=None,
                after_data={
                    "assignment_id": assignment.id,
                    "employee_id": assignment.user_id,
                    "assignment_status": assignment.status,
                    "progress": assignment.progress,
                },
            )
        )

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="task.employees_assigned",
            entity_type="task",
            entity_id=str(task_id),
            details={
                "employee_ids": [employee.id for employee in employees],
                "assigned_count": len(assignments),
            },
        )
    )

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise TaskValidationError(
            "One or more task assignments violate database constraints."
        )

    for assignment in assignments:
        db.refresh(assignment)

    return assignments


def update_task_progress(
    db: Session,
    task_id: int,
    progress: int,
    current_user: User,
) -> TaskAssignee:

    if current_user.role.name != "Employee":
        raise TaskPermissionError(
            "Only Employees can update their own task progress."
        )

    task = db.get(Task, task_id)

    if task is None:
        raise TaskNotFoundError("Task not found.")

    assignment = _get_active_assignment(
        db,
        task_id,
        current_user.id,
    )

    if assignment is None:
        raise TaskPermissionError(
            "You are not assigned to this task."
        )

    if assignment.status == "completed":
        raise TaskValidationError(
            "Completed assignments cannot be updated."
        )

    if isinstance(progress, bool) or not 0 <= progress <= 100:
        raise TaskValidationError(
            "Progress must be between 0 and 100."
        )

    if progress == 100:
        blockers = get_unresolved_dependencies(db, task_id)

        if blockers:
            raise TaskValidationError(
                get_blocker_message(blockers)
            )

    before_snapshot = {
        "progress": assignment.progress,
        "assignment_status": assignment.status,
    }

    assignment.progress = progress

    if progress == 0:
        assignment.status = "assigned"
    elif progress == 100:
        assignment.status = "completed"
    else:
        assignment.status = "in_progress"

    after_snapshot = {
        "progress": assignment.progress,
        "assignment_status": assignment.status,
    }

    db.add(
        TaskHistory(
            task_id=task_id,
            actor_id=current_user.id,
            action="task.progress_updated",
            before_data=before_snapshot,
            after_data={
                **after_snapshot,
                "assignment_id": assignment.id,
            },
        )
    )

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="task.progress_updated",
            entity_type="task",
            entity_id=str(task_id),
            details={
                "progress": progress,
                "assignment_status": assignment.status,
            },
        )
    )

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise TaskValidationError(
            "Task progress update conflicts with database constraints."
        )

    db.refresh(assignment)
    return assignment


def get_my_task_assignment(
    db: Session,
    task_id: int,
    current_user: User,
) -> TaskAssignee:
    if current_user.role.name != "Employee":
        raise TaskPermissionError(
            "Only Employees can access their own task assignment."
        )

    get_task(
        db=db,
        task_id=task_id,
        current_user=current_user,
    )

    assignment = _get_active_assignment(
        db,
        task_id,
        current_user.id,
    )

    if assignment is None:
        raise TaskPermissionError(
            "You do not have an active assignment for this task."
        )

    return assignment


def get_task_history(
    db: Session,
    task_id: int,
    current_user: User,
) -> list[dict]:
    # Enforce the same access permissions as the task detail endpoint.
    get_task(
        db=db,
        task_id=task_id,
        current_user=current_user,
    )

    records = db.scalars(
        select(TaskHistory)
        .where(TaskHistory.task_id == task_id)
        .order_by(
            TaskHistory.created_at.asc(),
            TaskHistory.id.asc(),
        )
    ).all()

    return [
        {
            "id": record.id,
            "task_id": record.task_id,
            "actor_id": record.actor_id,
            "action": record.action,
            "before_data": record.before_data,
            "after_data": record.after_data,
            "created_at": (
                record.created_at.isoformat()
                if record.created_at
                else None
            ),
        }
        for record in records
    ]


def remove_task_assignee(
    db: Session,
    task_id: int,
    assignment_id: int,
    current_user: User,
) -> TaskAssignee:

    if current_user.role.name not in ("Admin", "Manager"):
        raise TaskPermissionError(
            "Only Admins and Managers can remove task assignments."
        )

    task = get_task(
        db=db,
        task_id=task_id,
        current_user=current_user,
    )

    if task.status in ("in_review", "completed"):
        raise TaskValidationError(
            "Assignments cannot be removed while a task is under review "
            "or completed."
        )

    assignment = db.scalar(
        select(TaskAssignee).where(
            TaskAssignee.id == assignment_id,
            TaskAssignee.task_id == task_id,
        )
    )

    if assignment is None:
        raise TaskValidationError(
            "Task assignment not found."
        )

    if assignment.status == "removed":
        raise TaskValidationError(
            "This assignment has already been removed."
        )

    before_snapshot = {
        "assignment_id": assignment.id,
        "employee_id": assignment.user_id,
        "assignment_status": assignment.status,
        "progress": assignment.progress,
    }

    assignment.status = "removed"
    assignment.ended_at = datetime.now(timezone.utc)

    after_snapshot = {
        "assignment_id": assignment.id,
        "employee_id": assignment.user_id,
        "assignment_status": assignment.status,
        "progress": assignment.progress,
        "ended_at": assignment.ended_at.isoformat(),
    }

    db.add(
        TaskHistory(
            task_id=task_id,
            actor_id=current_user.id,
            action="task.employee_assignment_removed",
            before_data=before_snapshot,
            after_data=after_snapshot,
        )
    )

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="task.employee_assignment_removed",
            entity_type="task",
            entity_id=str(task_id),
            details={
                "assignment_id": assignment.id,
                "employee_id": assignment.user_id,
            },
        )
    )

    db.add(
        Notification(
            user_id=assignment.user_id,
            title="Task assignment removed",
            message=(
                f"Your assignment for task #{task_id}: "
                f"{task.title} has been removed."
            ),
            type="warning",
        )
    )

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise TaskValidationError(
            "Assignment removal conflicts with database constraints."
        )

    db.refresh(assignment)
    return assignment
