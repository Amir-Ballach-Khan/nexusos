from app.core.security import create_access_token


def test_login_with_valid_credentials(client, test_user):
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": test_user.email,
            "password": "Test-Password-2026",
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert "access_token" in data
    assert data["token_type"] == "bearer"


def test_login_with_wrong_password(client, test_user):
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": test_user.email,
            "password": "Wrong-Password-123",
        },
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Incorrect email or password."


def test_login_with_unknown_email(client):
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "unknown@example.com",
            "password": "Any-Password-123",
        },
    )

    assert response.status_code == 401


def test_login_with_inactive_account(client, db_session, test_user):
    test_user.is_active = False
    db_session.flush()

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": test_user.email,
            "password": "Test-Password-2026",
        },
    )

    assert response.status_code == 401


def test_login_rejects_invalid_email_format(client):
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "not-an-email",
            "password": "Test-Password-2026",
        },
    )

    assert response.status_code == 422


def test_profile_with_valid_token(client, test_user):
    token = create_access_token(subject=str(test_user.id))

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["id"] == test_user.id
    assert response.json()["email"] == test_user.email
    assert response.json()["role"] == "Employee"


def test_profile_without_token(client):
    response = client.get("/api/v1/auth/me")

    assert response.status_code == 401


def test_profile_with_invalid_token(client):
    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer invalid.token.value"},
    )

    assert response.status_code == 401


def test_profile_with_expired_token(client, test_user):
    from datetime import timedelta

    token = create_access_token(
        subject=str(test_user.id),
        expires_delta=timedelta(seconds=-1),
    )

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 401


def test_profile_with_inactive_user(client, db_session, test_user):
    test_user.is_active = False
    db_session.flush()

    token = create_access_token(subject=str(test_user.id))

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 401
