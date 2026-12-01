from datetime import date, datetime

from sqlalchemy import (
    String,
    Text,
    Date,
    DateTime,
    ForeignKey,
    CheckConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class DepartmentWorkRequest(Base):
    __tablename__ = "department_work_requests"

    __table_args__ = (
        CheckConstraint(
            "status IN ('pending', 'information_requested', "
            "'accepted', 'rejected', 'cancelled', 'fulfilled')",
            name="ck_department_work_requests_status",
        ),
        CheckConstraint(
            "priority IN ('low', 'medium', 'high', 'critical')",
            name="ck_department_work_requests_priority",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    task_id: Mapped[int] = mapped_column(
        ForeignKey("tasks.id"),
        nullable=False,
        index=True,
    )

    requested_by: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )

    target_department_id: Mapped[int] = mapped_column(
        ForeignKey("departments.id"),
        nullable=False,
        index=True,
    )

    required_skills: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    priority: Mapped[str] = mapped_column(
        String(20),
        default="medium",
        server_default="medium",
        nullable=False,
    )

    requested_deadline: Mapped[date | None] = mapped_column(
        Date,
        nullable=True,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        default="pending",
        server_default="pending",
        nullable=False,
        index=True,
    )

    request_notes: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    reviewed_by: Mapped[int | None] = mapped_column(
        ForeignKey("users.id"),
        nullable=True,
    )

    review_comments: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    reviewed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    task = relationship("Task")

    requester = relationship(
        "User",
        foreign_keys=[requested_by],
    )

    target_department = relationship("Department")

    reviewer = relationship(
        "User",
        foreign_keys=[reviewed_by],
    )

    assignees = relationship(
        "DepartmentWorkRequestAssignee",
        back_populates="work_request",
        cascade="all, delete-orphan",
    )

    clarifications = relationship(
       "DepartmentWorkRequestClarification",
       back_populates="work_request",
       cascade="all, delete-orphan",
       order_by="DepartmentWorkRequestClarification.created_at",
    )