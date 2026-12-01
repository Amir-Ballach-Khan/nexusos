
from unittest.mock import Mock

import pytest
from sqlalchemy.exc import IntegrityError

from app.services.project_service import (
    ProjectConflictError,
    commit_project_changes,
)


def test_commit_project_changes_rolls_back_on_integrity_error():
    db = Mock()

    db.commit.side_effect = IntegrityError(
        "INSERT INTO projects",
        {},
        Exception("Simulated constraint violation"),
    )

    with pytest.raises(ProjectConflictError):
        commit_project_changes(db)

    db.rollback.assert_called_once()
