
from datetime import datetime
import sqlalchemy as sa
from sqlalchemy import (
    ForeignKey,
    String,
    Integer,
    DateTime,
    CheckConstraint,
    Index,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class TaskAssignee(Base):
    __tablename__ = "task_assignees"

    __table_args__ = (
        CheckConstraint(
            "status IN ('assigned', 'in_progress', 'completed', 'removed')",
            name="ck_task_assignees_status",
        ),
        CheckConstraint(
            "progress >= 0 AND progress <= 100",
            name="ck_task_assignees_progress",
        ),
        Index(
            "uq_task_assignees_active_task_user",
            "task_id",
            "user_id",
            unique=True,
            postgresql_where=sa.text("status != 'removed'"),
        ),
    )

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        autoincrement=True,
    )

    task_id: Mapped[int] = mapped_column(
        ForeignKey("tasks.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        default="assigned",
        server_default="assigned",
        nullable=False,
    )

    progress: Mapped[int] = mapped_column(
        Integer,
        default=0,
        server_default="0",
        nullable=False,
    )

    assigned_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    ended_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    task = relationship("Task", back_populates="assignees")

    user = relationship("User")
