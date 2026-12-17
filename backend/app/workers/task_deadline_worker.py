
import logging
from datetime import datetime, timezone
from pathlib import Path

from app.database import SessionLocal
from app.services.task_deadline_notification_service import (
    process_task_deadline_notifications,
)


# Resolve the backend directory independently of the working directory.
BACKEND_DIR = Path(__file__).resolve().parents[2]
LOG_FILE = BACKEND_DIR / "task_deadline_worker.log"


# Configure logging.
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler(
            LOG_FILE,
            encoding="utf-8",
        ),
    ],
    force=True,
)

logger = logging.getLogger("nexusos.task_deadline_worker")


def run_task_deadline_worker() -> dict[str, int]:
    """Execute one task deadline notification cycle."""

    started_at = datetime.now(timezone.utc)

    logger.info("Task deadline worker started.")
    logger.info("Worker log file: %s", LOG_FILE)

    db = SessionLocal()

    try:
        result = process_task_deadline_notifications(db)

        finished_at = datetime.now(timezone.utc)
        duration = (finished_at - started_at).total_seconds()

        logger.info(
            (
                "Task deadline worker completed successfully. "
                "Tasks processed: %s | Notifications created: %s | "
                "Duplicates skipped: %s | Duration: %.2f seconds"
            ),
            result["tasks_processed"],
            result["notifications_created"],
            result["duplicates_skipped"],
            duration,
        )

        return result

    except Exception:
        logger.exception("Task deadline worker failed.")
        raise

    finally:
        db.close()
        logger.info("Database session closed.")


if __name__ == "__main__":
    try:
        run_task_deadline_worker()
    except Exception:
        raise SystemExit(1)
