
import pytest

from app.models import Project, Task, TaskDependency
from app.services.task_dependency_service import (
    TaskDependencyNotFoundError,
    TaskDependencyPermissionError,
    TaskDependencyValidationError,
    add_task_dependency,
    remove_task_dependency,
    get_task_dependencies,
    get_task_blocker_status,
)


@pytest.fixture
def dependency_project(db_session, manager_user, department):
    project = Project(
        name="Task Dependency Test Project",
        description="Project for dependency tests",
        status="active",
        department_id=department.id,
        manager_id=manager_user.id,
    )

    db_session.add(project)
    db_session.flush()

    return project


@pytest.fixture
def dependency_tasks(db_session, dependency_project, manager_user):
    task_a = Task(
        title="Task A",
        description="Main task",
        status="todo",
        priority="high",
        project_id=dependency_project.id,
        created_by=manager_user.id,
    )

    task_b = Task(
        title="Task B",
        description="Prerequisite task",
        status="todo",
        priority="medium",
        project_id=dependency_project.id,
        created_by=manager_user.id,
    )

    task_c = Task(
        title="Task C",
        description="Another prerequisite task",
        status="todo",
        priority="medium",
        project_id=dependency_project.id,
        created_by=manager_user.id,
    )

    db_session.add_all([task_a, task_b, task_c])
    db_session.flush()

    return task_a, task_b, task_c


def test_add_task_dependency(
    db_session,
    dependency_tasks,
    manager_user,
):
    task_a, task_b, _ = dependency_tasks

    dependency = add_task_dependency(
        db=db_session,
        task_id=task_a.id,
        prerequisite_id=task_b.id,
        current_user=manager_user,
    )

    assert dependency.id is not None
    assert dependency.task_id == task_a.id
    assert dependency.depends_on_task_id == task_b.id
    assert dependency.created_by == manager_user.id


def test_list_task_dependencies(
    db_session,
    dependency_tasks,
    manager_user,
):
    task_a, task_b, _ = dependency_tasks

    add_task_dependency(
        db=db_session,
        task_id=task_a.id,
        prerequisite_id=task_b.id,
        current_user=manager_user,
    )

    dependencies = get_task_dependencies(
        db=db_session,
        task_id=task_a.id,
        current_user=manager_user,
    )

    assert len(dependencies) == 1
    assert dependencies[0]["task_id"] == task_a.id
    assert dependencies[0]["depends_on_task_id"] == task_b.id
    assert dependencies[0]["prerequisite_title"] == "Task B"
    assert dependencies[0]["is_satisfied"] is False


def test_remove_task_dependency(
    db_session,
    dependency_tasks,
    manager_user,
):
    task_a, task_b, _ = dependency_tasks

    add_task_dependency(
        db=db_session,
        task_id=task_a.id,
        prerequisite_id=task_b.id,
        current_user=manager_user,
    )

    remove_task_dependency(
        db=db_session,
        task_id=task_a.id,
        prerequisite_id=task_b.id,
        current_user=manager_user,
    )

    dependencies = get_task_dependencies(
        db=db_session,
        task_id=task_a.id,
        current_user=manager_user,
    )

    assert dependencies == []


def test_blocker_status_until_prerequisite_is_completed(
    db_session,
    dependency_tasks,
    manager_user,
):
    task_a, task_b, _ = dependency_tasks

    add_task_dependency(
        db=db_session,
        task_id=task_a.id,
        prerequisite_id=task_b.id,
        current_user=manager_user,
    )

    blocker_status = get_task_blocker_status(
        db=db_session,
        task_id=task_a.id,
        current_user=manager_user,
    )

    assert blocker_status["is_blocked"] is True
    assert blocker_status["blocker_count"] == 1

    task_b.status = "completed"
    db_session.flush()

    blocker_status = get_task_blocker_status(
        db=db_session,
        task_id=task_a.id,
        current_user=manager_user,
    )

    assert blocker_status["is_blocked"] is False
    assert blocker_status["blocker_count"] == 0


def test_reject_self_dependency(
    db_session,
    dependency_tasks,
    manager_user,
):
    task_a, _, _ = dependency_tasks

    with pytest.raises(TaskDependencyValidationError):
        add_task_dependency(
            db=db_session,
            task_id=task_a.id,
            prerequisite_id=task_a.id,
            current_user=manager_user,
        )


def test_reject_duplicate_dependency(
    db_session,
    dependency_tasks,
    manager_user,
):
    task_a, task_b, _ = dependency_tasks

    add_task_dependency(
        db=db_session,
        task_id=task_a.id,
        prerequisite_id=task_b.id,
        current_user=manager_user,
    )

    with pytest.raises(TaskDependencyValidationError):
        add_task_dependency(
            db=db_session,
            task_id=task_a.id,
            prerequisite_id=task_b.id,
            current_user=manager_user,
        )


def test_reject_circular_dependency(
    db_session,
    dependency_tasks,
    manager_user,
):
    task_a, task_b, _ = dependency_tasks

    add_task_dependency(
        db=db_session,
        task_id=task_a.id,
        prerequisite_id=task_b.id,
        current_user=manager_user,
    )

    with pytest.raises(TaskDependencyValidationError):
        add_task_dependency(
            db=db_session,
            task_id=task_b.id,
            prerequisite_id=task_a.id,
            current_user=manager_user,
        )


def test_reject_dependency_between_different_projects(
    db_session,
    dependency_tasks,
    manager_user,
    department,
):
    task_a, _, _ = dependency_tasks

    another_project = Project(
        name="Another Dependency Test Project",
        status="active",
        department_id=department.id,
        manager_id=manager_user.id,
    )

    db_session.add(another_project)
    db_session.flush()

    another_task = Task(
        title="Task in Another Project",
        status="todo",
        priority="medium",
        project_id=another_project.id,
        created_by=manager_user.id,
    )

    db_session.add(another_task)
    db_session.flush()

    with pytest.raises(TaskDependencyValidationError):
        add_task_dependency(
            db=db_session,
            task_id=task_a.id,
            prerequisite_id=another_task.id,
            current_user=manager_user,
        )


def test_employee_cannot_manage_dependencies(
    db_session,
    dependency_tasks,
    test_user,
):
    task_a, task_b, _ = dependency_tasks

    with pytest.raises(TaskDependencyPermissionError):
        add_task_dependency(
            db=db_session,
            task_id=task_a.id,
            prerequisite_id=task_b.id,
            current_user=test_user,
        )


def test_reject_dependency_modification_for_completed_task(
    db_session,
    dependency_tasks,
    manager_user,
):
    task_a, task_b, _ = dependency_tasks

    task_a.status = "completed"
    db_session.flush()

    with pytest.raises(TaskDependencyValidationError):
        add_task_dependency(
            db=db_session,
            task_id=task_a.id,
            prerequisite_id=task_b.id,
            current_user=manager_user,
        )


def test_reject_removing_nonexistent_dependency(
    db_session,
    dependency_tasks,
    manager_user,
):
    task_a, task_b, _ = dependency_tasks

    with pytest.raises(TaskDependencyNotFoundError):
        remove_task_dependency(
            db=db_session,
            task_id=task_a.id,
            prerequisite_id=task_b.id,
            current_user=manager_user,
        )
