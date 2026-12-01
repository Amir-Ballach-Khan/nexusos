
from datetime import datetime

from sqlalchemy import (
    String,
    Text,
    DateTime,
    ForeignKey,
    CheckConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class DepartmentWorkRequestClarification(Base):
    __tablename__ = "department_work_request_clarifications"

    __table_args__ = (
        CheckConstraint(
            "message_type IN ('question', 'response')",
            name="ck_work_request_clarifications_message_type",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    request_id: Mapped[int] = mapped_column(
        ForeignKey("department_work_requests.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    sender_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )

    message: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    message_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    work_request = relationship(
        "DepartmentWorkRequest",
        back_populates="clarifications",
    )

    sender = relationship(
        "User",
        foreign_keys=[sender_id],
    )
