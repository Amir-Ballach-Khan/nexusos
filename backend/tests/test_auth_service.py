
from unittest.mock import Mock

from app.services.auth_service import (
    authenticate_user,
    create_user_access_token,
)
from app.core.security import hash_password


def test_authenticate_user_with_valid_credentials():
    password = "NexusOS-Test-Password-2026"

    user = Mock()
    user.id = 123
    user.email = "test@example.com"
    user.hashed_password = hash_password(password)
    user.is_active = True

    db = Mock()
    db.scalar.return_value = user

    result = authenticate_user(
        db,
        "test@example.com",
        password,
    )

    assert result is user


def test_authenticate_user_rejects_incorrect_password():
    user = Mock()
    user.hashed_password = hash_password("Correct-Password-123")
    user.is_active = True

    db = Mock()
    db.scalar.return_value = user

    result = authenticate_user(
        db,
        "test@example.com",
        "Wrong-Password-123",
    )

    assert result is None


def test_authenticate_user_rejects_inactive_account():
    user = Mock()
    user.is_active = False

    db = Mock()
    db.scalar.return_value = user

    result = authenticate_user(
        db,
        "test@example.com",
        "Any-Password-123",
    )

    assert result is None


def test_authenticate_user_rejects_unknown_email():
    db = Mock()
    db.scalar.return_value = None

    result = authenticate_user(
        db,
        "unknown@example.com",
        "Any-Password-123",
    )

    assert result is None


def test_create_user_access_token():
    user = Mock()
    user.id = 123

    token = create_user_access_token(user)

    assert isinstance(token, str)
    assert len(token) > 20
