
from app.core.security import hash_password, verify_password
from datetime import timedelta
import pytest
import jwt
from app.core.config import settings
from app.core.security import create_access_token, decode_access_token

def test_password_is_hashed():
    password = "NexusOS-Test-Password-2026"

    hashed = hash_password(password)

    assert hashed != password
    assert hashed.startswith("$argon2")


def test_correct_password_verifies():
    password = "NexusOS-Test-Password-2026"
    hashed = hash_password(password)

    assert verify_password(password, hashed)


def test_incorrect_password_fails():
    hashed = hash_password("Correct-Password-123")

    assert not verify_password("Wrong-Password-123", hashed)


def test_access_token_contains_user_subject():
    token = create_access_token(subject="123")

    payload = decode_access_token(token)

    assert payload["sub"] == "123"
    assert "exp" in payload
    assert "iat" in payload


def test_expired_access_token_is_rejected():
    token = create_access_token(
        subject="123",
        expires_delta=timedelta(seconds=-1),
    )

    with pytest.raises(jwt.ExpiredSignatureError):
        decode_access_token(token)


def test_invalid_access_token_is_rejected():
    with pytest.raises(jwt.InvalidTokenError):
        decode_access_token("invalid.token.value")
