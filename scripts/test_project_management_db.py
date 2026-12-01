
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import engine
from app.models import (
    Role,
    Department,
    User,
    Project,
    Task,
    TaskAssignee,
    TaskSubmission,
    Approval,
    Notification,
    AuditLog,
)


def run_test():
    test_id = uuid4().hex[:12]

    with Session(engine) as session:
        try:
            # 1. Create role and department
            role = Role(name=f"TEST_ROLE_{test_id}")
            department = Department(
                name=f"TEST_DEPARTMENT_{test_id}"
            )

            session.add_all([role, department])
            session.flush()

            # 2. Create user
            user = User(
                full_name="NexusOS Integration Test User",
                email=f"test_{test_id}@example.com",
                hashed_password="test_hash_not_for_login",
                role_id=role.id,
                department_id=department.id,
            )

            session.add(user)
            session.flush()

            print("PASS: User created")

            # 3. Create project
            project = Project(
                name=f"TEST_PROJECT_{test_id}",
                department_id=department.id,
                manager_id=user.id,
            )

            session.add(project)
            session.flush()

            assert project.status == "planned"
            print("PASS: Project created with default status")

            # 4. Create task
            task = Task(
                title="Test database relationships",
                project_id=project.id,
                created_by=user.id,
            )

            session.add(task)
            session.flush()

            assert task.status == "todo"
            assert task.priority == "medium"
            print("PASS: Task created with default values")

            # 5. Assign employee
            assignment = TaskAssignee(
                task_id=task.id,
                user_id=user.id,
            )

            session.add(assignment)
            session.flush()

            assert assignment.status == "assigned"
            assert assignment.progress == 0
            print("PASS: Task assignment created")

            # 6. Create submission
            submission = TaskSubmission(
                task_id=task.id,
                submitted_by=user.id,
                submission_number=1,
                submission_notes="Integration test submission",
            )

            session.add(submission)
            session.flush()

            print("PASS: Task submission created")

            # 7. Create approval
            approval = Approval(
                submission_id=submission.id,
                reviewer_id=user.id,
                status="approved",
                comments="Integration test approval",
            )

            session.add(approval)

            # 8. Create notification
            notification = Notification(
                user_id=user.id,
                title="Test notification",
                message="Integration test notification",
            )

            session.add(notification)

            # 9. Create audit log
            audit_log = AuditLog(
                user_id=user.id,
                action="CREATE",
                entity_type="task",
                entity_id=str(task.id),
            )

            session.add(audit_log)
            session.flush()

            assert notification.type == "info"
            assert notification.is_read is False

            print("PASS: Approval created")
            print("PASS: Notification created")
            print("PASS: Audit log created")

            # 10. Verify relationships
            saved_task = session.scalar(
                select(Task).where(Task.id == task.id)
            )

            assert saved_task.project.id == project.id
            assert len(saved_task.assignees) == 1
            assert len(saved_task.submissions) == 1

            assert submission.approvals[0].status == "approved"
            assert user.notifications[0].title == "Test notification"

            print("PASS: Project and task relationships")
            print("PASS: Submission and approval relationships")
            print("PASS: User and notification relationships")

            # Roll back every test record
            session.rollback()

            print("\nSUCCESS: All integration tests passed.")
            print("Test records rolled back; database unchanged.")

        except Exception:
            session.rollback()
            raise


if __name__ == "__main__":
    run_test()
