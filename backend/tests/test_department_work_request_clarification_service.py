
import pytest

from app.models import (
    DepartmentWorkRequestClarification,
    Notification,
)
from app.models import (
    AuditLog,
    Project,
    Task,
    DepartmentWorkRequest,
)
from app.services.department_work_request_clarification_service import (
    request_clarification,
    respond_to_clarification,
    ClarificationValidationError,
)


def test_clarification_question_and_response(
    db_session,
    it_manager,
    hr_manager,
    department,
    other_department,
):
    from app.models import Project, Task, DepartmentWorkRequest

    project = Project(
        name="Clarification Test Project",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Employee onboarding module",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        required_skills="HR coordination",
        priority="high",
        request_notes="Need HR assistance.",
        status="pending",
    )
    db_session.add(work_request)
    db_session.flush()

    question = request_clarification(
        db_session,
        work_request.id,
        "How many employees require onboarding?",
        hr_manager,
    )

    assert question.message_type == "question"
    assert work_request.status == "information_requested"

    question_audit = db_session.query(AuditLog).filter_by(
        action="department_work_request.clarification_requested",
        entity_id=str(work_request.id),
    ).first()

    assert question_audit is not None
    assert question_audit.user_id == hr_manager.id
    assert question_audit.details["clarification_id"] == question.id

    response = respond_to_clarification(
        db_session,
        work_request.id,
        "We need onboarding for five employees.",
        it_manager,
    )

    assert response.message_type == "response"
    assert work_request.status == "pending"

    response_audit = db_session.query(AuditLog).filter_by(
       action="department_work_request.clarification_responded",
       entity_id=str(work_request.id),
    ).first()

    assert response_audit is not None
    assert response_audit.user_id == it_manager.id
    assert response_audit.details["clarification_id"] == response.id


    history = (
        db_session.query(DepartmentWorkRequestClarification)
        .filter_by(request_id=work_request.id)
        .order_by(DepartmentWorkRequestClarification.created_at)
        .all()
    )

    assert len(history) == 2
    assert history[0].message_type == "question"
    assert history[1].message_type == "response"

    notification = db_session.query(Notification).filter_by(
        user_id=it_manager.id,
        title="Clarification requested",
    ).first()

    assert notification is not None

    response_notification = db_session.query(Notification).filter_by(
        user_id=hr_manager.id,
        title="Clarification response received",
    ).first()

    assert response_notification is not None


from app.services.department_work_request_clarification_service import (
    ClarificationPermissionError,
)


def test_unrelated_manager_cannot_request_clarification(
    db_session,
    it_manager,
    hr_manager,
    department,
    other_department,
):
    from app.models import Project, Task, DepartmentWorkRequest

    project = Project(
        name="Department Isolation Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Test department isolation",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Test request",
        status="pending",
    )
    db_session.add(work_request)
    db_session.flush()

    # IT Manager is not authorized to review an HR-targeted request.
    with pytest.raises(ClarificationPermissionError):
        request_clarification(
            db_session,
            work_request.id,
            "Please provide more information.",
            it_manager,
        )



def test_hr_manager_cannot_respond_on_behalf_of_it_manager(
    db_session,
    it_manager,
    hr_manager,
    department,
    other_department,
):
    from app.models import Project, Task, DepartmentWorkRequest
    from app.services.department_work_request_clarification_service import (
        ClarificationPermissionError,
    )

    project = Project(
        name="Response Authorization Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Test response authorization",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Authorization test",
        status="information_requested",
    )
    db_session.add(work_request)
    db_session.flush()

    with pytest.raises(ClarificationPermissionError):
        respond_to_clarification(
            db_session,
            work_request.id,
            "I am responding on behalf of IT.",
            hr_manager,
        )


def test_cannot_request_another_clarification_before_response(
    db_session,
    it_manager,
    hr_manager,
    department,
    other_department,
):
    project = Project(
        name="Repeated Clarification Test",
        status="active",
        department_id=department.id,
        manager_id=it_manager.id,
    )
    db_session.add(project)
    db_session.flush()

    task = Task(
        title="Repeated Clarification Task",
        project_id=project.id,
        created_by=it_manager.id,
    )
    db_session.add(task)
    db_session.flush()

    work_request = DepartmentWorkRequest(
        task_id=task.id,
        requested_by=it_manager.id,
        target_department_id=other_department.id,
        request_notes="Test repeated clarification.",
        status="pending",
    )
    db_session.add(work_request)
    db_session.flush()

    # First clarification should succeed.
    first_question = request_clarification(
        db_session,
        work_request.id,
        "How many employees need support?",
        hr_manager,
    )

    assert first_question.message_type == "question"
    assert work_request.status == "information_requested"

    # A second question must be rejected until the requester responds.
    with pytest.raises(ClarificationValidationError):
        request_clarification(
            db_session,
            work_request.id,
            "What is the project deadline?",
            hr_manager,
        )

    history = (
        db_session.query(DepartmentWorkRequestClarification)
        .filter_by(request_id=work_request.id)
        .all()
    )

    assert len(history) == 1
