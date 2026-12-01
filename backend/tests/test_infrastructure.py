
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import engine


def test_database_connection(db_session):
    result = db_session.execute(
        text("SELECT current_database()")
    ).scalar_one()

    assert result == "nexusos_test"


def test_health_endpoint(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"
    assert response.json()["application"] == "NexusOS"


def test_committed_changes_are_rolled_back():
    connection = engine.connect()

    try:
        # Create a temporary table outside the test transaction.
        connection.execute(
            text("""
                CREATE TEMP TABLE transaction_probe (
                    id INTEGER
                ) ON COMMIT PRESERVE ROWS
            """)
        )
        connection.commit()

        # Start the outer transaction.
        outer_transaction = connection.begin()

        session = Session(
            bind=connection,
            join_transaction_mode="create_savepoint",
        )

        try:
            session.execute(
                text("INSERT INTO transaction_probe (id) VALUES (1)")
            )

            # Simulate an application service calling commit().
            session.commit()

            count = session.execute(
                text("SELECT COUNT(*) FROM transaction_probe")
            ).scalar_one()

            assert count == 1

        finally:
            session.close()

        # Roll back the outer transaction.
        outer_transaction.rollback()

        # Verify the committed savepoint did not escape rollback.
        count_after_rollback = connection.execute(
            text("SELECT COUNT(*) FROM transaction_probe")
        ).scalar_one()

        assert count_after_rollback == 0

    finally:
        connection.close()
