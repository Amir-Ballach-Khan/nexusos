
from datetime import date, datetime
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


TaskStatus = Literal[
    "todo",
    "in_progress",
    "in_review",
    "completed",
    "cancelled",
]

TaskPriority = Literal[
    "low",
    "medium",
    "high",
    "critical",
]


# --------------------------------------------------
# TASK SCHEMAS
# --------------------------------------------------

class TaskCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: str | None = None
    priority: TaskPriority = "medium"
    project_id: int = Field(gt=0)
    due_date: date | None = None


class TaskUpdate(BaseModel):
    title: str | None = Field(
        default=None,
        min_length=2,
        max_length=200,
    )
    description: str | None = None
    status: TaskStatus | None = None
    priority: TaskPriority | None = None
    due_date: date | None = None


class TaskResponse(BaseModel):
    id: int
    title: str
    description: str | None
    status: TaskStatus
    priority: TaskPriority
    project_id: int
    created_by: int
    due_date: date | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --------------------------------------------------
# TASK ASSIGNMENT SCHEMAS
# --------------------------------------------------

class TaskAssigneeCreate(BaseModel):
    employee_ids: list[int] = Field(
        min_length=1,
        max_length=50,
    )

    @field_validator("employee_ids")
    @classmethod
    def validate_unique_employee_ids(cls, value):
        if len(value) != len(set(value)):
            raise ValueError(
                "Duplicate employee IDs are not allowed."
            )
        return value


class TaskAssigneeResponse(BaseModel):
    task_id: int
    user_id: int
    status: Literal[
        "assigned",
        "in_progress",
        "completed",
        "removed",
    ]
    progress: int = Field(ge=0, le=100)
    assigned_at: datetime

    model_config = ConfigDict(from_attributes=True)

class TaskAssigneeDetailResponse(BaseModel):
    id: int
    task_id: int
    user_id: int
    employee_name: str
    employee_email: str
    status: Literal[
        "assigned",
        "in_progress",
        "completed",
        "removed",
    ]
    progress: int = Field(ge=0, le=100)
    assigned_at: datetime
    ended_at: datetime | None

class TaskProgressUpdate(BaseModel):
    progress: int = Field(ge=0, le=100)


# --------------------------------------------------
# TASK SUBMISSION SCHEMAS
# --------------------------------------------------

class TaskSubmissionCreate(BaseModel):
    submission_notes: str | None = Field(
        default=None,
        max_length=5000,
    )


class TaskSubmissionResponse(BaseModel):
    id: int
    task_id: int
    submitted_by: int
    submission_number: int
    submission_notes: str | None
    submitted_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --------------------------------------------------
# TASK APPROVAL SCHEMAS
# --------------------------------------------------

class TaskApprovalDecision(BaseModel):
    status: Literal["approved", "rejected"]

    comments: str | None = Field(
        default=None,
        max_length=5000,
    )

    @model_validator(mode="after")
    def validate_rejection_comments(self):
        if self.status == "rejected":
            if not self.comments or not self.comments.strip():
                raise ValueError(
                    "Comments are mandatory when rejecting a task submission."
                )

            self.comments = self.comments.strip()

        elif self.comments is not None:
            self.comments = self.comments.strip() or None

        return self


class TaskApprovalResponse(BaseModel):
    id: int
    submission_id: int
    reviewer_id: int
    status: Literal["approved", "rejected"]
    comments: str | None
    decision_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --------------------------------------------------
# TASK SUBMISSION READ SCHEMAS
# --------------------------------------------------

class TaskSubmissionUserSummary(BaseModel):
    id: int
    full_name: str
    email: str

    model_config = ConfigDict(from_attributes=True)


class TaskSubmissionTaskSummary(BaseModel):
    id: int
    title: str
    status: TaskStatus
    priority: TaskPriority
    project_id: int
    project_name: str


class TaskSubmissionApprovalSummary(BaseModel):
    id: int
    reviewer_id: int
    reviewer_name: str
    status: Literal["approved", "rejected"]
    comments: str | None
    decision_at: datetime


class TaskSubmissionDetailResponse(BaseModel):
    id: int
    task_id: int
    submitted_by: int
    submission_number: int
    submission_notes: str | None
    submitted_at: datetime
    submitter: TaskSubmissionUserSummary
    task: TaskSubmissionTaskSummary
    approval: TaskSubmissionApprovalSummary | None


class TaskSubmissionListResponse(BaseModel):
    id: int
    task_id: int
    submitted_by: int
    submission_number: int
    submission_notes: str | None
    submitted_at: datetime
    submitter: TaskSubmissionUserSummary
    approval: TaskSubmissionApprovalSummary | None
