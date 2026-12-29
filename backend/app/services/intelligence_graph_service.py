
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    Department,
    Project,
    Task,
    TaskAssignee,
    TaskDependency,
    User,
)


def get_intelligence_graph(
    db: Session,
    current_user: User,
) -> dict:
    """
    Build a permission-scoped organizational graph from live records.

    Admin:
        All departments, active employees, projects, tasks,
        active assignments and dependencies.

    Manager:
        Own managed projects, related tasks, active assignments
        and employees assigned to those tasks.

    Employee:
        Own active assignments, their tasks and the minimum
        related project and department context.
    """

    role = current_user.role.name

    if role not in ("Admin", "Manager", "Employee"):
        raise ValueError("Unsupported user role.")

    # ---------------------------------------------------------
    # 1. Determine visible projects
    # ---------------------------------------------------------

    project_query = select(Project)

    if role == "Manager":
        project_query = project_query.where(
            Project.manager_id == current_user.id
        )

    elif role == "Employee":
        if current_user.department_id is None:
            project_query = project_query.where(Project.id == -1)
        else:
            project_query = project_query.where(
                Project.department_id == current_user.department_id
            )

    projects = list(
        db.scalars(
            project_query.order_by(Project.id)
        ).all()
    )

    project_ids = {project.id for project in projects}

    # ---------------------------------------------------------
    # 2. Determine visible tasks
    # ---------------------------------------------------------

    task_query = select(Task).where(
        Task.project_id.in_(project_ids)
    )

    if role == "Employee":
        task_query = (
            task_query
            .join(
                TaskAssignee,
                TaskAssignee.task_id == Task.id,
            )
            .where(
                TaskAssignee.user_id == current_user.id,
                TaskAssignee.status != "removed",
            )
        )

    tasks = list(
        db.scalars(
            task_query
            .order_by(Task.id)
        ).unique().all()
    )

    task_ids = {task.id for task in tasks}

    # ---------------------------------------------------------
    # 3. Load departments relevant to visible projects
    # ---------------------------------------------------------

    if role == "Admin":
        departments = list(
            db.scalars(
                select(Department).order_by(Department.id)
            ).all()
        )
    else:
        department_ids = {
            project.department_id
            for project in projects
            if project.department_id is not None
        }

        if (
            role == "Employee"
            and current_user.department_id is not None
        ):
            department_ids.add(current_user.department_id)

        departments = list(
            db.scalars(
                select(Department)
                .where(Department.id.in_(department_ids))
                .order_by(Department.id)
            ).all()
        )

    department_ids = {department.id for department in departments}

    # ---------------------------------------------------------
    # 4. Load visible people and active assignments
    # ---------------------------------------------------------

    assignment_rows = []

    if task_ids:
        assignment_rows = db.execute(
            select(TaskAssignee, User)
            .join(User, User.id == TaskAssignee.user_id)
            .where(
                TaskAssignee.task_id.in_(task_ids),
                TaskAssignee.status != "removed",
                User.is_active.is_(True),
            )
            .order_by(TaskAssignee.id)
        ).all()

    if role == "Admin":
        people = list(
            db.scalars(
                select(User)
                .where(User.is_active.is_(True))
                .order_by(User.id)
            ).all()
        )

    elif role == "Manager":
        people_by_id = {
            user.id: user
            for _, user in assignment_rows
        }

        if current_user.is_active:
            people_by_id[current_user.id] = current_user

        people = sorted(
            people_by_id.values(),
            key=lambda user: user.id,
        )

    else:
        people = [current_user] if current_user.is_active else []

    people_by_id = {
        person.id: person
        for person in people
    }

    # ---------------------------------------------------------
    # 5. Build nodes
    # ---------------------------------------------------------

    nodes = []

    for department in departments:
        nodes.append({
            "id": f"department:{department.id}",
            "type": "department",
            "label": department.name,
            "data": {
                "description": department.description,
            },
        })

    for person in people:
        nodes.append({
            "id": f"user:{person.id}",
            "type": "employee",
            "label": person.full_name,
            "data": {
                "role": person.role.name,
                "department_id": person.department_id,
            },
        })

    for project in projects:
        nodes.append({
            "id": f"project:{project.id}",
            "type": "project",
            "label": project.name,
            "data": {
                "status": project.status,
                "department_id": project.department_id,
                "manager_id": (
                    project.manager_id
                    if (
                        role == "Admin"
                        or project.manager_id in people_by_id
                    )
                    else None
                ),
            },
        })

    for task in tasks:
        nodes.append({
            "id": f"task:{task.id}",
            "type": "task",
            "label": task.title,
            "data": {
                "status": task.status,
                "priority": task.priority,
                "due_date": (
                    task.due_date.isoformat()
                    if task.due_date
                    else None
                ),
                "project_id": task.project_id,
            },
        })

    # ---------------------------------------------------------
    # 6. Build edges
    # ---------------------------------------------------------

    edges = []

    def add_edge(source, target, edge_type):
        edges.append({
            "id": f"{edge_type}:{source}:{target}",
            "source": source,
            "target": target,
            "type": edge_type,
        })

    # Department -> employee
    for person in people:
        if person.department_id in department_ids:
            add_edge(
                f"department:{person.department_id}",
                f"user:{person.id}",
                "department_member",
            )

    # Department -> project
    for project in projects:
        if project.department_id in department_ids:
            add_edge(
                f"department:{project.department_id}",
                f"project:{project.id}",
                "project_department",
            )

    # Manager -> project
    for project in projects:
        if (
            project.manager_id is not None
            and (
                role == "Admin"
                or project.manager_id in people_by_id
            )
        ):
            add_edge(
                f"user:{project.manager_id}",
                f"project:{project.id}",
                "project_manager",
            )

    # Project -> task
    for task in tasks:
        add_edge(
            f"project:{task.project_id}",
            f"task:{task.id}",
            "task_project",
        )

    # Task -> employee assignments
    if role in ("Admin", "Manager"):
        for assignment, person in assignment_rows:
            if person.id in people_by_id:
                add_edge(
                    f"task:{assignment.task_id}",
                    f"user:{person.id}",
                    "task_assignee",
                )

    elif role == "Employee":
        for assignment, person in assignment_rows:
            if person.id == current_user.id:
                add_edge(
                    f"task:{assignment.task_id}",
                    f"user:{person.id}",
                    "task_assignee",
                )

    # ---------------------------------------------------------
    # 7. Load dependencies between visible tasks only
    # ---------------------------------------------------------

    if task_ids:
        dependencies = db.scalars(
            select(TaskDependency).where(
                TaskDependency.task_id.in_(task_ids),
                TaskDependency.depends_on_task_id.in_(task_ids),
            )
            .order_by(TaskDependency.id)
        ).all()

        for dependency in dependencies:
            add_edge(
                f"task:{dependency.task_id}",
                f"task:{dependency.depends_on_task_id}",
                "task_dependency",
            )

    else:
        dependencies = []

    return {
        "scope": role.lower(),
        "nodes": nodes,
        "edges": edges,
        "metadata": {
            "departments": len(departments),
            "people": len(people),
            "projects": len(projects),
            "tasks": len(tasks),
            "assignments": sum(
                1
                for assignment, person in assignment_rows
                if person.id in people_by_id
            ),
            "dependencies": len(dependencies),
            "node_count": len(nodes),
            "edge_count": len(edges),
        },
    }
