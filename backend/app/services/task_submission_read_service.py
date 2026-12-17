
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models import (
    Approval,
    Project,
    Task,
    TaskAssignee,
    TaskSubmission,
    User,
)

from app.services.task_submission_service import (
    TaskSubmissionNotFoundError,
    TaskSubmissionPermissionError,
)


def _submission_query():
    return (
        select(TaskSubmission)
        .options(
            joinedload(TaskSubmission.submitter),
            joinedload(TaskSubmission.task).joinedload(Task.project),
            selectinload(TaskSubmission.approvals).joinedload(
                Approval.reviewer
            ),
        )
    )


def _to_submission_detail(submission: TaskSubmission) -> dict:
    task = submission.task
    project = task.project

    approval = (
        submission.approvals[0]
        if submission.approvals
        else None
    )

    approval_data = None

    if approval is not None:
        approval_data = {
            "id": approval.id,
            "reviewer_id": approval.reviewer_id,
            "reviewer_name": approval.reviewer.full_name,
            "status": approval.status,
            "comments": approval.comments,
            "decision_at": approval.decision_at,
        }

    return {
        "id": submission.id,
        "task_id": submission.task_id,
        "submitted_by": submission.submitted_by,
        "submission_number": submission.submission_number,
        "submission_notes": submission.submission_notes,
        "submitted_at": submission.submitted_at,
        "submitter": {
            "id": submission.submitter.id,
            "full_name": submission.submitter.full_name,
            "email": submission.submitter.email,
        },
        "task": {
            "id": task.id,
            "title": task.title,
            "status": task.status,
            "priority": task.priority,
            "project_id": task.project_id,
            "project_name": project.name,
        },
        "approval": approval_data,
    }


def _ensure_task_access(
    db: Session,
    task: Task,
    current_user: User,
) -> None:
    role = current_user.role.name

    if role == "Admin":
        return

    if role == "Manager":
        project = db.get(Project, task.project_id)

        if project is None:
            raise TaskSubmissionNotFoundError(
                "The task's project could not be found."
            )

        if project.manager_id != current_user.id:
            raise TaskSubmissionPermissionError(
                "You can only access submissions for your own projects."
            )

        return

    if role == "Employee":
        assignment = db.scalar(
            select(TaskAssignee).where(
                TaskAssignee.task_id == task.id,
                TaskAssignee.user_id == current_user.id,
                TaskAssignee.status != "removed",
            )
        )

        if assignment is None:
            raise TaskSubmissionPermissionError(
                "You are not assigned to this task."
            )

        return

    raise TaskSubmissionPermissionError(
        "You do not have permission to view task submissions."
    )


def get_task_submission_history(
    db: Session,
    task_id: int,
    current_user: User,
) -> list[dict]:
    task = db.get(Task, task_id)

    if task is None:
        raise TaskSubmissionNotFoundError("Task not found.")

    _ensure_task_access(db, task, current_user)

    statement = (
        _submission_query()
        .where(TaskSubmission.task_id == task_id)
        .order_by(
            TaskSubmission.submission_number.desc(),
            TaskSubmission.id.desc(),
        )
    )

    submissions = db.scalars(statement).unique().all()

    if current_user.role.name == "Employee":
        submissions = [
            item
            for item in submissions
            if item.submitted_by == current_user.id
        ]

    return [
        _to_submission_detail(item)
        for item in submissions
    ]


def get_task_submission_detail(
    db: Session,
    submission_id: int,
    current_user: User,
) -> dict:
    statement = (
        _submission_query()
        .where(TaskSubmission.id == submission_id)
    )

    submission = db.scalars(statement).unique().first()

    if submission is None:
        raise TaskSubmissionNotFoundError(
            "Task submission not found."
        )

    _ensure_task_access(
        db,
        submission.task,
        current_user,
    )

    if (
        current_user.role.name == "Employee"
        and submission.submitted_by != current_user.id
    ):
        raise TaskSubmissionPermissionError(
            "You can only view your own submissions."
        )

    return _to_submission_detail(submission)


def get_pending_task_reviews(
    db: Session,
    current_user: User,
) -> list[dict]:
    role = current_user.role.name

    if role not in ("Admin", "Manager"):
        raise TaskSubmissionPermissionError(
            "Only Admins and Managers can access the review queue."
        )

    statement = (
        _submission_query()
        .join(Task, Task.id == TaskSubmission.task_id)
        .join(Project, Project.id == Task.project_id)
        .where(
            Task.status == "in_review",
            ~TaskSubmission.approvals.any(),
        )
        .order_by(
            TaskSubmission.submitted_at.asc(),
            TaskSubmission.id.asc(),
        )
    )

    if role == "Manager":
        statement = statement.where(
            Project.manager_id == current_user.id
        )

    submissions = db.scalars(statement).unique().all()

    return [
        _to_submission_detail(item)
        for item in submissions
    ]
