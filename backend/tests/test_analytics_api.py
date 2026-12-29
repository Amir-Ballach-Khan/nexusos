
from datetime import date, timedelta
from sqlalchemy import func, select

from app.models import (
    Approval,
    Project,
    Task,
    TaskAssignee,
    TaskSubmission,
)


ANALYTICS_URL = "/api/v1/analytics/dashboard"


def create_project(
    db_session,
    name,
    manager_id=None,
    department_id=None,
    status="active",
):
    project = Project(
        name=name,
        status=status,
        manager_id=manager_id,
        department_id=department_id,
    )
    db_session.add(project)
    db_session.flush()
    return project


def create_task(
    db_session,
    project,
    creator_id,
    title,
    status="todo",
    due_date=None,
):
    task = Task(
        title=title,
        status=status,
        priority="medium",
        project_id=project.id,
        created_by=creator_id,
        due_date=due_date,
    )
    db_session.add(task)
    db_session.flush()
    return task


def assign_task(db_session, task, user):
    assignment = TaskAssignee(
        task_id=task.id,
        user_id=user.id,
        status="assigned",
        progress=0,
    )
    db_session.add(assignment)
    db_session.flush()
    return assignment


def test_dashboard_analytics_requires_authentication(client):
    response = client.get(ANALYTICS_URL)

    assert response.status_code == 401



def test_admin_receives_organization_wide_analytics(
    admin_client,
    db_session,
    admin_user,
    manager_user,
    department,
    other_department,
):
    baseline_projects = db_session.scalar(
        select(func.count(Project.id))
    ) or 0

    baseline_tasks = db_session.scalar(
        select(func.count(Task.id))
    ) or 0

    baseline_overdue = db_session.scalar(
       select(func.count(Task.id)).where(
           Task.due_date < date.today(),
           Task.status.notin_(["completed", "cancelled"]),
       )
    ) or 0

    baseline_completed = db_session.scalar(
        select(func.count(Task.id)).where(
            Task.status == "completed"
        )
    ) or 0

    project_one = create_project(
        db_session,
        "Analytics IT Project",
        manager_user.id,
        department.id,
    )

    project_two = create_project(
        db_session,
        "Analytics HR Project",
        manager_user.id,
        other_department.id,
    )

    create_task(
        db_session,
        project_one,
        admin_user.id,
        "Completed IT Task",
        status="completed",
    )

    create_task(
        db_session,
        project_two,
        admin_user.id,
        "Open HR Task",
    )

    response = admin_client.get(ANALYTICS_URL)

    assert response.status_code == 200

    data = response.json()

    assert data["scope"] == "admin"
    assert data["projects"]["total"] == baseline_projects + 2
    assert data["tasks"]["total"] == baseline_tasks + 2
    assert data["tasks"]["completed"] == baseline_completed + 1



def test_manager_only_receives_own_project_analytics(
    manager_client,
    db_session,
    manager_user,
    admin_user,
    department,
):
    own_project = create_project(
        db_session,
        "Manager Own Project",
        manager_user.id,
        department.id,
    )

    create_task(
        db_session,
        own_project,
        manager_user.id,
        "Own Project Task",
    )

    other_project = create_project(
        db_session,
        "Other Manager Project",
        admin_user.id,
        department.id,
    )

    create_task(
        db_session,
        other_project,
        admin_user.id,
        "Other Project Task",
    )

    response = manager_client.get(ANALYTICS_URL)

    assert response.status_code == 200

    data = response.json()

    assert data["scope"] == "manager"
    assert data["projects"]["total"] == 1
    assert data["tasks"]["total"] == 1


def test_employee_only_receives_assigned_task_analytics(
    employee_client,
    db_session,
    test_user,
    manager_user,
    department,
):
    project = create_project(
        db_session,
        "Employee Analytics Project",
        manager_user.id,
        department.id,
    )

    assigned_task = create_task(
        db_session,
        project,
        manager_user.id,
        "Assigned Employee Task",
    )

    unassigned_task = create_task(
        db_session,
        project,
        manager_user.id,
        "Unassigned Employee Task",
    )

    assign_task(db_session, assigned_task, test_user)

    response = employee_client.get(ANALYTICS_URL)

    assert response.status_code == 200

    data = response.json()

    assert data["scope"] == "employee"
    assert data["projects"]["total"] == 1
    assert data["tasks"]["total"] == 1
    assert data["tasks"]["open"] == 1

    assert assigned_task.id != unassigned_task.id



def test_overdue_tasks_exclude_completed_and_cancelled(
    admin_client,
    db_session,
    admin_user,
):
    baseline_tasks = db_session.scalar(
        select(func.count(Task.id))
    ) or 0

    baseline_overdue = db_session.scalar(
        select(func.count(Task.id)).where(
            Task.due_date < date.today(),
            Task.status.notin_(["completed", "cancelled"]),
        )
    ) or 0

    project = create_project(
        db_session,
        "Overdue Analytics Project",
    )

    yesterday = date.today() - timedelta(days=1)

    create_task(
        db_session,
        project,
        admin_user.id,
        "Overdue Open Task",
        status="todo",
        due_date=yesterday,
    )

    create_task(
        db_session,
        project,
        admin_user.id,
        "Overdue Completed Task",
        status="completed",
        due_date=yesterday,
    )

    create_task(
        db_session,
        project,
        admin_user.id,
        "Overdue Cancelled Task",
        status="cancelled",
        due_date=yesterday,
    )

    response = admin_client.get(ANALYTICS_URL)

    assert response.status_code == 200

    data = response.json()

    assert data["tasks"]["total"] == baseline_tasks + 3
    assert data["tasks"]["overdue"] == baseline_overdue + 1



def test_completion_rate_excludes_cancelled_tasks(
    admin_client,
    db_session,
    admin_user,
):
    project = create_project(
        db_session,
        "Completion Rate Project",
    )

    create_task(
        db_session,
        project,
        admin_user.id,
        "Completed Task",
        status="completed",
    )

    create_task(
        db_session,
        project,
        admin_user.id,
        "Open Task",
        status="todo",
    )

    create_task(
        db_session,
        project,
        admin_user.id,
        "Cancelled Task",
        status="cancelled",
    )

    response = admin_client.get(ANALYTICS_URL)

    assert response.status_code == 200

    data = response.json()

    assert data["tasks"]["completion_rate"] == 50.0


def test_pending_reviews_count_only_unreviewed_submissions(
    admin_client,
    db_session,
    admin_user,
    manager_user,
):
    project = create_project(
        db_session,
        "Pending Review Analytics Project",
    )

    task = create_task(
        db_session,
        project,
        admin_user.id,
        "Pending Review Task",
        status="in_review",
    )

    previous_submission = TaskSubmission(
        task_id=task.id,
        submitted_by=admin_user.id,
        submission_number=1,
        submission_notes="Previous submission",
    )

    current_submission = TaskSubmission(
        task_id=task.id,
        submitted_by=admin_user.id,
        submission_number=2,
        submission_notes="Current submission",
    )

    db_session.add_all([
        previous_submission,
        current_submission,
    ])
    db_session.flush()

    db_session.add(
        Approval(
            submission_id=previous_submission.id,
            reviewer_id=manager_user.id,
            status="rejected",
            comments="Please revise.",
        )
    )
    db_session.flush()

    response = admin_client.get(ANALYTICS_URL)

    assert response.status_code == 200

    data = response.json()

    assert data["approvals"]["pending_reviews"] == 1


def test_employee_without_department_receives_zero_metrics(
    client,
    db_session,
):
    from app.core.security import create_access_token
    from app.models import Role, User

    employee_role = db_session.query(Role).filter(
        Role.name == "Employee"
    ).first()

    assert employee_role is not None

    employee = User(
        full_name="Unassigned Employee",
        email="unassigned.employee@test.com",
        hashed_password="not-used-in-authentication-test",
        role_id=employee_role.id,
        department_id=None,
        is_active=True,
    )

    db_session.add(employee)
    db_session.commit()
    db_session.refresh(employee)

    token = create_access_token(
        subject=str(employee.id)
    )

    response = client.get(
        "/api/v1/analytics/dashboard",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["projects"]["total"] == 0
    assert data["tasks"]["total"] == 0
    assert data["tasks"]["completion_rate"] == 0.0
    assert data["tasks"]["overdue"] == 0
    assert data["approvals"]["pending_reviews"] == 0
