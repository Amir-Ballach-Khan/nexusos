from sqlalchemy import select, or_
from sqlalchemy.orm import Session, aliased

from app.models.department_work_request import DepartmentWorkRequest
from app.models.task import Task
from app.models.project import Project
from app.models.user import User
from app.models.department import Department
from app.schemas.department_work_request import (
    DepartmentWorkRequestResponse,
)


def get_department_work_requests(
    db: Session,
    current_user: User,
    skip: int = 0,
    limit: int = 20,
) -> list[dict]:

    requester = aliased(User)
    target_department = aliased(Department)
    source_department = aliased(Department)

    statement = (
        select(
            DepartmentWorkRequest,
            Task.title,
            Project.name,
            requester.full_name,
            target_department.name,
            source_department.name,
        )
        .join(
            Task,
            Task.id == DepartmentWorkRequest.task_id,
        )
        .join(
            Project,
            Project.id == Task.project_id,
        )
        .join(
            requester,
            requester.id == DepartmentWorkRequest.requested_by,
        )
        .join(
            target_department,
            target_department.id
            == DepartmentWorkRequest.target_department_id,
        )
        .outerjoin(
            source_department,
            source_department.id == Project.department_id,
        )
    )

    if current_user.role.name == "Manager":
        visibility_filter = (
            DepartmentWorkRequest.requested_by == current_user.id
        )

        if current_user.department_id is not None:
            visibility_filter = or_(
                visibility_filter,
                DepartmentWorkRequest.target_department_id
                == current_user.department_id,
            )

        statement = statement.where(visibility_filter)

    statement = (
        statement
        .order_by(DepartmentWorkRequest.created_at.desc())
        .offset(skip)
        .limit(limit)
    )

    results = db.execute(statement).all()

    requests = []

    for (
        work_request,
        task_title,
        project_name,
        requester_name,
        target_department_name,
        source_department_name,
    ) in results:

        request_data = (
            DepartmentWorkRequestResponse
            .model_validate(work_request)
            .model_dump()
        )

        request_data.update({
            "task_title": task_title,
            "project_name": project_name,
            "requester_name": requester_name,
            "target_department_name": target_department_name,
            "source_department_name": source_department_name,
        })

        requests.append(request_data)

    return requests