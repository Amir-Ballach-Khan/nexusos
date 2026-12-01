
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


ProjectStatus = Literal[
    "planned",
    "active",
    "on_hold",
    "completed",
    "archived",
]


class ProjectBase(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    description: str | None = None
    status: ProjectStatus = "planned"
    department_id: int | None = None
    manager_id: int | None = None
    start_date: date | None = None
    due_date: date | None = None

    @model_validator(mode="after")
    def validate_dates(self):
        if (
            self.start_date is not None
            and self.due_date is not None
            and self.due_date < self.start_date
        ):
            raise ValueError(
                "Due date cannot be earlier than start date."
            )

        return self


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150,
    )
    description: str | None = None
    status: ProjectStatus | None = None
    department_id: int | None = None
    manager_id: int | None = None
    start_date: date | None = None
    due_date: date | None = None


class ProjectResponse(ProjectBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
