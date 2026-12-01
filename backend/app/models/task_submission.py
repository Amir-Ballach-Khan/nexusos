
from datetime import datetime

from sqlalchemy import (
    String,
    Text,
    Integer,
    DateTime,
    ForeignKey,
    UniqueConstraint,
    func,
)
from sqlalchemy import (
    String,
    Text,
    Integer,
    DateTime,
    ForeignKey,
    UniqueConstraint,
    CheckConstraint,
    func,
)

from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class TaskSubmission(Base):
    __tablename__ = "task_submissions"

    __table_args__ = (
    UniqueConstraint(
        "task_id",
        "submission_number",
        name="uq_task_submission_number",
    ),
    CheckConstraint(
        "submission_number >= 1",
        name="ck_task_submission_number_positive",
    ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True,
    )

    task_id: Mapped[int] = mapped_column(
        ForeignKey("tasks.id"),
        nullable=False,
    )

    submitted_by: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
    )

    submission_number: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    submission_notes: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    submitted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    task = relationship(
        "Task",
        back_populates="submissions",
    )
    approvals = relationship(
    "Approval",
    back_populates="submission",
    passive_deletes="all",
    )

    submitter = relationship("User")
