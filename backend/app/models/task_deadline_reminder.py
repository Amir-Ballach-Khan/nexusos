
from datetime import date, datetime

from sqlalchemy import (
    Date,
    DateTime,
    ForeignKey,
    String,
    UniqueConstraint,
    CheckConstraint,
    Index,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class TaskDeadlineReminder(Base):
    __tablename__ = "task_deadline_reminders"

    __table_args__ = (
        CheckConstraint(
            "reminder_type IN ('upcoming', 'due_today', 'overdue')",
            name="ck_task_deadline_reminders_type",
        ),
        UniqueConstraint(
            "task_id",
            "user_id",
            "reminder_type",
            "due_date",
            name="uq_task_deadline_reminder_delivery",
        ),
        Index(
            "ix_task_deadline_reminders_due_date",
            "due_date",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True,
    )

    task_id: Mapped[int] = mapped_column(
        ForeignKey("tasks.id", ondelete="CASCADE"),
        nullable=False,
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )

    reminder_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    due_date: Mapped[date] = mapped_column(
        Date,
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
