
import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.security import create_access_token, hash_password
from app.database import get_db
from app.main import app
from app.models import Department, Role, User


# ============================================================
# TEST DATABASE CONFIGURATION
# ============================================================

# Never allow tests to use the development database.
TEST_DATABASE_URL = os.getenv("TEST_DATABASE_URL")

if not TEST_DATABASE_URL:
    raise RuntimeError(
        "TEST_DATABASE_URL is required to run automated tests."
    )

if "nexusos_test" not in TEST_DATABASE_URL:
    raise RuntimeError(
        "Tests must run against the nexusos_test database."
    )


test_engine = create_engine(
    TEST_DATABASE_URL,
    pool_pre_ping=True,
)

TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=test_engine,
    join_transaction_mode="create_savepoint",
)


# ============================================================
# SHARED HELPERS
# ============================================================

def get_or_create_role(
    db_session,
    role_name: str,
    description: str | None = None,
) -> Role:
    """
    Reuse an existing role or create it if it does not exist.
    Prevents duplicate role-name constraint violations.
    """
    role = (
        db_session.query(Role)
        .filter(Role.name == role_name)
        .first()
    )

    if role is None:
        role = Role(
            name=role_name,
            description=description,
        )
        db_session.add(role)
        db_session.flush()

    return role


# ============================================================
# DATABASE SESSION FIXTURE
# ============================================================

@pytest.fixture
def db_session():
    connection = test_engine.connect()
    transaction = connection.begin()

    session = TestingSessionLocal(bind=connection)

    try:
        # Ensure baseline roles exist for every test.
        get_or_create_role(
            session,
            "Admin",
            "System administrator",
        )
        get_or_create_role(
            session,
            "Manager",
            "Project manager",
        )
        get_or_create_role(
            session,
            "Employee",
            "Standard employee role",
        )

        session.flush()

        yield session

    finally:
        session.close()
        transaction.rollback()
        connection.close()


# ============================================================
# CLIENT FIXTURES
# ============================================================

@pytest.fixture
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()


@pytest.fixture
def test_db_name():
    return test_engine.url.database


# ============================================================
# DEPARTMENT FIXTURES
# ============================================================

@pytest.fixture
def department(db_session):
    department = Department(
        name="IT Department",
        description="Information Technology",
    )

    db_session.add(department)
    db_session.flush()

    return department


@pytest.fixture
def other_department(db_session):
    department = Department(
        name="HR Department",
        description="Human Resources",
    )

    db_session.add(department)
    db_session.flush()

    return department


# ============================================================
# EMPLOYEE FIXTURES
# ============================================================

@pytest.fixture
def test_user(db_session, department):
    role = get_or_create_role(
        db_session,
        "Employee",
        "Standard employee role",
    )

    user = User(
        full_name="Test Employee",
        email="employee@example.com",
        hashed_password=hash_password("Test-Password-2026"),
        is_active=True,
        role_id=role.id,
        department_id=department.id,
    )

    db_session.add(user)
    db_session.flush()

    return user


@pytest.fixture
def other_department_employee(db_session, other_department):
    role = get_or_create_role(
        db_session,
        "Employee",
        "Standard employee role",
    )

    user = User(
        full_name="HR Employee",
        email="hr.employee@example.com",
        hashed_password=hash_password("HR-Test-Password-2026"),
        is_active=True,
        role_id=role.id,
        department_id=other_department.id,
    )

    db_session.add(user)
    db_session.flush()

    return user


# ============================================================
# ADMIN FIXTURE
# ============================================================

@pytest.fixture
def admin_user(db_session):
    role = get_or_create_role(
        db_session,
        "Admin",
        "System administrator",
    )

    user = User(
        full_name="Test Admin",
        email="admin@example.com",
        hashed_password=hash_password("Admin-Test-Password-2026"),
        is_active=True,
        role_id=role.id,
    )

    db_session.add(user)
    db_session.flush()

    return user


# ============================================================
# MANAGER FIXTURES
# ============================================================

@pytest.fixture
def manager_user(db_session):
    role = get_or_create_role(
        db_session,
        "Manager",
        "Project manager",
    )

    user = User(
        full_name="Test Manager",
        email="manager@example.com",
        hashed_password=hash_password("Manager-Test-Password-2026"),
        is_active=True,
        role_id=role.id,
    )

    db_session.add(user)
    db_session.flush()

    return user


@pytest.fixture
def it_manager(db_session, department):
    role = get_or_create_role(
        db_session,
        "Manager",
        "Project manager",
    )

    user = User(
        full_name="IT Manager",
        email="it.manager@example.com",
        hashed_password=hash_password("IT-Manager-Password-2026"),
        is_active=True,
        role_id=role.id,
        department_id=department.id,
    )

    db_session.add(user)
    db_session.flush()

    return user


@pytest.fixture
def hr_manager(db_session, other_department):
    role = get_or_create_role(
        db_session,
        "Manager",
        "Project manager",
    )

    user = User(
        full_name="HR Manager",
        email="hr.manager@example.com",
        hashed_password=hash_password("HR-Manager-Password-2026"),
        is_active=True,
        role_id=role.id,
        department_id=other_department.id,
    )

    db_session.add(user)
    db_session.flush()

    return user


# ============================================================
# AUTHENTICATED CLIENT FIXTURES
# ============================================================

@pytest.fixture
def admin_client(client, admin_user):
    token = create_access_token(
        subject=str(admin_user.id)
    )

    with TestClient(app) as authenticated_client:
        authenticated_client.headers.update({
            "Authorization": f"Bearer {token}"
        })

        yield authenticated_client


@pytest.fixture
def manager_client(client, manager_user):
    token = create_access_token(
        subject=str(manager_user.id)
    )

    with TestClient(app) as authenticated_client:
        authenticated_client.headers.update({
            "Authorization": f"Bearer {token}"
        })

        yield authenticated_client


@pytest.fixture
def employee_client(client, test_user):
    token = create_access_token(
        subject=str(test_user.id)
    )

    with TestClient(app) as authenticated_client:
        authenticated_client.headers.update({
            "Authorization": f"Bearer {token}"
        })

        yield authenticated_client
