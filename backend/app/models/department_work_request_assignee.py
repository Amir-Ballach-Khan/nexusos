from datetime import datetime

from sqlalchemy import (
    String,
    Integer,
    DateTime,
    ForeignKey,
    CheckConstraint,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class DepartmentWorkRequestAssignee(Base):
    __tablename__ = "department_work_request_assignees"

    __table_args__ = (
        CheckConstraint(
            "status IN ('assigned', 'in_progress', 'completed', 'removed')",
            name="ck_department_work_request_assignees_status",
        ),
        CheckConstraint(
            "progress >= 0 AND progress <= 100",
            name="ck_department_work_request_assignees_progress",
        ),
        UniqueConstraint(
            "request_id",
            "employee_id",
            name="uq_work_request_employee",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    request_id: Mapped[int] = mapped_column(
        ForeignKey("department_work_requests.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    employee_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )

    assigned_by: Mapped[int] = mapped_column(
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

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    work_request = relationship(
        "DepartmentWorkRequest",
        back_populates="assignees",
    )

    employee = relationship(
        "User",
        foreign_keys=[employee_id],
    )

    allocator = relationship(
        "User",
        foreign_keys=[assigned_by],
    )
