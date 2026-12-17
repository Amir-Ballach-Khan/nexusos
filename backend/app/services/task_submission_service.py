
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import (
    Approval,
    AuditLog,
    Notification,
    Project,
    Task,
    TaskAssignee,
    TaskHistory,
    TaskSubmission,
    User,
)
from app.schemas.task import (
    TaskApprovalDecision,
    TaskSubmissionCreate,
)
from app.services.task_dependency_rules import (
    get_unresolved_dependencies,
    get_blocker_message,
)

class TaskSubmissionNotFoundError(Exception):
    pass


class TaskSubmissionPermissionError(Exception):
    pass


class TaskSubmissionValidationError(Exception):
    pass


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


def submit_task_for_review(
    db: Session,
    task_id: int,
    submission_data: TaskSubmissionCreate,
    current_user: User,
) -> TaskSubmission:

    if current_user.role.name != "Employee":
        raise TaskSubmissionPermissionError(
            "Only Employees can submit completed task assignments."
        )

    task = db.get(Task, task_id)

    if task is None:
        raise TaskSubmissionNotFoundError("Task not found.")

    assignment = _get_active_assignment(
        db,
        task_id,
        current_user.id,
    )

    if assignment is None:
        raise TaskSubmissionPermissionError(
            "You are not assigned to this task."
        )

    if assignment.status != "completed" or assignment.progress != 100:
        raise TaskSubmissionValidationError(
            "You must complete your assigned work before submitting it."
        )

    if task.status not in ("todo", "in_progress"):
        raise TaskSubmissionValidationError(
            "This task is not currently available for submission."
        )

    blockers = get_unresolved_dependencies(db, task_id)

    if blockers:
        raise TaskSubmissionValidationError(
            get_blocker_message(blockers)
        )


    project = db.get(Project, task.project_id)

    if project is None:
        raise TaskSubmissionNotFoundError(
            "The task's project could not be found."
        )

    if project.manager_id is None:
        raise TaskSubmissionValidationError(
            "A project manager must be assigned before submission."
        )

    manager = db.get(User, project.manager_id)

    if (
        manager is None
        or not manager.is_active
        or manager.role.name != "Manager"
    ):
        raise TaskSubmissionValidationError(
            "The assigned project manager is unavailable."
        )

    latest_submission = db.scalar(
        select(TaskSubmission)
        .where(TaskSubmission.task_id == task_id)
        .order_by(TaskSubmission.submission_number.desc())
        .limit(1)
    )

    if latest_submission is not None:
        latest_decision = db.scalar(
            select(Approval)
            .where(
                Approval.submission_id == latest_submission.id
            )
            .order_by(Approval.decision_at.desc())
            .limit(1)
        )

        if (
            latest_decision is None
            or latest_decision.status != "rejected"
        ):
            raise TaskSubmissionValidationError(
                "The previous submission must be rejected before resubmitting."
            )

    current_number = db.scalar(
        select(
            func.coalesce(
                func.max(TaskSubmission.submission_number),
                0,
            )
        ).where(TaskSubmission.task_id == task_id)
    )

    next_number = current_number + 1

    previous_task_status = task.status

    submission = TaskSubmission(
        task_id=task_id,
        submitted_by=current_user.id,
        submission_number=next_number,
        submission_notes=submission_data.submission_notes,
    )

    db.add(submission)

    task.status = "in_review"

    db.add(
        TaskHistory(
            task_id=task_id,
            actor_id=current_user.id,
            action="task.submitted_for_review",
            before_data={
                "task_status": previous_task_status,
            },
            after_data={
                "task_status": task.status,
                "submission_number": next_number,
                "submission_notes": submission_data.submission_notes,
                "assignment_id": assignment.id,
            },
        )
    )

    db.add(
        Notification(
            user_id=manager.id,
            title="Task submission requires review",
            message=(
                f"{current_user.full_name} submitted task "
                f"#{task_id}: {task.title} for review."
            ),
            type="info",
        )
    )

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="task.submitted_for_review",
            entity_type="task",
            entity_id=str(task_id),
            details={
                "submission_number": next_number,
                "submission_notes": submission_data.submission_notes,
                "reviewer_id": manager.id,
            },
        )
    )

    try:
        db.commit()
        db.refresh(submission)

    except IntegrityError:
        db.rollback()
        raise TaskSubmissionValidationError(
            "Submission could not be saved. Please retry."
        )

    return submission


def review_task_submission(
    db: Session,
    submission_id: int,
    review_data: TaskApprovalDecision,
    current_user: User,
) -> Approval:

    role = current_user.role.name

    if role not in ("Admin", "Manager"):
        raise TaskSubmissionPermissionError(
            "Only Admins and Managers can review task submissions."
        )

    submission = db.get(TaskSubmission, submission_id)

    if submission is None:
        raise TaskSubmissionNotFoundError(
            "Task submission not found."
        )

    task = db.get(Task, submission.task_id)

    if task is None:
        raise TaskSubmissionNotFoundError(
            "The submitted task could not be found."
        )

    project = db.get(Project, task.project_id)

    if project is None:
        raise TaskSubmissionNotFoundError(
            "The task's project could not be found."
        )

    if role == "Manager" and project.manager_id != current_user.id:
        raise TaskSubmissionPermissionError(
            "You can only review submissions for your own projects."
        )

    if task.status != "in_review":
        raise TaskSubmissionValidationError(
            "This task is not currently awaiting review."
        )

    existing_approval = db.scalar(
        select(Approval).where(
            Approval.submission_id == submission_id
        )
    )

    if existing_approval is not None:
        raise TaskSubmissionValidationError(
            "This submission has already been reviewed."
        )

    assignment = _get_active_assignment(
        db,
        task.id,
        submission.submitted_by,
    )

    if assignment is None:
        raise TaskSubmissionValidationError(
            "The submitting employee's assignment is unavailable."
        )

    previous_task_status = task.status
    previous_assignment_status = assignment.status
    previous_assignment_progress = assignment.progress

    # Validate dependencies before creating the approval record. An approval
    # must not be recorded while any prerequisite task remains incomplete.
    if review_data.status == "approved":
        blockers = get_unresolved_dependencies(db, task.id)
        if blockers:
            raise TaskSubmissionValidationError(
                get_blocker_message(blockers)
            )

    approval = Approval(
        submission_id=submission.id,
        reviewer_id=current_user.id,
        status=review_data.status,
        comments=review_data.comments,
    )
    db.add(approval)

    if review_data.status == "approved":
        task.status = "completed"

        db.add(
            Notification(
                user_id=submission.submitted_by,
                title="Task submission approved",
                message=(
                    f"Your submission #{submission.submission_number} "
                    f"for task #{task.id} has been approved."
                ),
                type="success",
            )
        )

        audit_action = "task.submission_approved"

    else:
        assignment.status = "in_progress"
        assignment.progress = 0
        task.status = "in_progress"

        db.add(
            Notification(
                user_id=submission.submitted_by,
                title="Task submission rejected - rework required",
                message=(
                    f"Your submission #{submission.submission_number} "
                    f"for task #{task.id} was rejected. "
                    f"Manager feedback: {review_data.comments}"
                ),
                type="warning",
            )
        )

        audit_action = "task.submission_rejected"

    db.add(
        TaskHistory(
            task_id=task.id,
            actor_id=current_user.id,
            action=audit_action,
            before_data={
                "task_status": previous_task_status,
                "assignment_id": assignment.id,
                "assignment_status": previous_assignment_status,
                "assignment_progress": previous_assignment_progress,
            },
            after_data={
                "task_status": task.status,
                "assignment_id": assignment.id,
                "assignment_status": assignment.status,
                "assignment_progress": assignment.progress,
                "submission_id": submission.id,
                "submission_number": submission.submission_number,
                "decision": review_data.status,
                "comments": review_data.comments,
            },
        )
    )

    db.add(
        AuditLog(
            user_id=current_user.id,
            action=audit_action,
            entity_type="task_submission",
            entity_id=str(submission.id),
            details={
                "task_id": task.id,
                "submitted_by": submission.submitted_by,
                "submission_number": submission.submission_number,
                "decision": review_data.status,
                "comments": review_data.comments,
                "reopened_employee_id": (
                    submission.submitted_by
                    if review_data.status == "rejected"
                    else None
                ),
            },
        )
    )

    try:
        db.commit()
        db.refresh(approval)

    except IntegrityError:
        db.rollback()
        raise TaskSubmissionValidationError(
            "The review decision conflicts with existing records."
        )

    return approval
