
from app.models import Notification
from datetime import datetime, timedelta, timezone

def create_notification(
    db_session,
    user_id: int,
    title: str = "Test notification",
    notification_type: str = "info",
    is_read: bool = False,
):
    notification = Notification(
        user_id=user_id,
        title=title,
        message="This is a test notification.",
        type=notification_type,
        is_read=is_read,
    )

    db_session.add(notification)
    db_session.flush()

    return notification


def test_list_notifications(employee_client, db_session, test_user):
    create_notification(db_session, test_user.id, "First")
    create_notification(db_session, test_user.id, "Second")

    response = employee_client.get("/api/v1/notifications/")

    assert response.status_code == 200

    data = response.json()

    assert data["total"] == 2
    assert data["unread_count"] == 2
    assert len(data["items"]) == 2
    assert data["page"] == 1
    assert data["page_size"] == 20


def test_notification_pagination(employee_client, db_session, test_user):
    for index in range(5):
        create_notification(
            db_session,
            test_user.id,
            f"Notification {index}",
        )

    response = employee_client.get(
        "/api/v1/notifications/",
        params={"page": 2, "page_size": 2},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["total"] == 5
    assert len(data["items"]) == 2
    assert data["page"] == 2
    assert data["page_size"] == 2


def test_unread_count(employee_client, db_session, test_user):
    create_notification(
        db_session,
        test_user.id,
        "Unread one",
    )

    create_notification(
        db_session,
        test_user.id,
        "Unread two",
    )

    create_notification(
        db_session,
        test_user.id,
        "Already read",
        is_read=True,
    )

    response = employee_client.get(
        "/api/v1/notifications/unread-count"
    )

    assert response.status_code == 200
    assert response.json()["unread_count"] == 2


def test_unread_only_filter(employee_client, db_session, test_user):
    create_notification(
        db_session,
        test_user.id,
        "Unread",
    )

    create_notification(
        db_session,
        test_user.id,
        "Read",
        is_read=True,
    )

    response = employee_client.get(
        "/api/v1/notifications/",
        params={"unread_only": True},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["total"] == 1
    assert data["items"][0]["title"] == "Unread"
    assert data["unread_count"] == 1


def test_notification_type_filter(
    employee_client,
    db_session,
    test_user,
):
    create_notification(
        db_session,
        test_user.id,
        "Information",
        notification_type="info",
    )

    create_notification(
        db_session,
        test_user.id,
        "Warning",
        notification_type="warning",
    )

    response = employee_client.get(
        "/api/v1/notifications/",
        params={"notification_type": "warning"},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["total"] == 1
    assert data["items"][0]["type"] == "warning"


def test_mark_notification_as_read(
    employee_client,
    db_session,
    test_user,
):
    notification = create_notification(
        db_session,
        test_user.id,
    )

    response = employee_client.patch(
        f"/api/v1/notifications/{notification.id}/read"
    )

    assert response.status_code == 200

    data = response.json()

    assert data["is_read"] is True
    assert data["read_at"] is not None


def test_mark_all_notifications_as_read(
    employee_client,
    db_session,
    test_user,
):
    create_notification(db_session, test_user.id, "First")
    create_notification(db_session, test_user.id, "Second")
    create_notification(
        db_session,
        test_user.id,
        "Already read",
        is_read=True,
    )

    response = employee_client.patch(
        "/api/v1/notifications/read-all"
    )

    assert response.status_code == 200

    data = response.json()

    assert data["updated_count"] == 2

    count_response = employee_client.get(
        "/api/v1/notifications/unread-count"
    )

    assert count_response.json()["unread_count"] == 0


def test_user_cannot_access_another_users_notification(
    employee_client,
    db_session,
    other_department_employee,
):
    notification = create_notification(
        db_session,
        other_department_employee.id,
        "Private notification",
    )

    response = employee_client.patch(
        f"/api/v1/notifications/{notification.id}/read"
    )

    assert response.status_code == 404

    assert db_session.get(
        Notification,
        notification.id,
    ).is_read is False


def test_unauthenticated_user_cannot_list_notifications(client):
    response = client.get("/api/v1/notifications/")

    assert response.status_code == 401


def test_notification_date_range_filter(
    employee_client,
    db_session,
    test_user,
):
    now = datetime.now(timezone.utc)

    older = create_notification(
        db_session,
        test_user.id,
        "Older notification",
    )

    matching = create_notification(
        db_session,
        test_user.id,
        "Matching notification",
    )

    newer = create_notification(
        db_session,
        test_user.id,
        "Newer notification",
    )

    older.created_at = now - timedelta(days=3)
    matching.created_at = now - timedelta(days=1)
    newer.created_at = now

    db_session.flush()

    response = employee_client.get(
        "/api/v1/notifications/",
        params={
            "date_from": (now - timedelta(days=2)).isoformat(),
            "date_to": (now - timedelta(hours=12)).isoformat(),
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["total"] == 1
    assert len(data["items"]) == 1
    assert data["items"][0]["title"] == "Matching notification"
