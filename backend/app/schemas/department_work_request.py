from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


RequestPriority = Literal["low", "medium", "high", "critical"]

RequestStatus = Literal[
    "pending",
    "information_requested",
    "accepted",
    "rejected",
    "cancelled",
    "fulfilled",
]

ReviewDecision = Literal[
    "accepted",
    "rejected",
    "information_requested",
]


class DepartmentWorkRequestCreate(BaseModel):
    task_id: int = Field(gt=0)
    target_department_id: int = Field(gt=0)
    required_skills: str | None = Field(default=None, max_length=5000)
    priority: RequestPriority = "medium"
    requested_deadline: date | None = None
    request_notes: str | None = Field(default=None, max_length=10000)


class DepartmentWorkRequestReview(BaseModel):
    decision: ReviewDecision
    review_comments: str | None = Field(default=None, max_length=5000)


class DepartmentWorkRequestResponse(BaseModel):
    id: int
    task_id: int
    requested_by: int
    target_department_id: int
    required_skills: str | None
    priority: RequestPriority
    requested_deadline: date | None
    status: RequestStatus
    request_notes: str | None
    reviewed_by: int | None
    review_comments: str | None
    reviewed_at: datetime | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DepartmentWorkRequestAssigneeResponse(BaseModel):
    id: int
    request_id: int
    employee_id: int
    assigned_by: int
    status: Literal["assigned", "in_progress", "completed", "removed"]
    progress: int = Field(ge=0, le=100)
    assigned_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class DepartmentWorkRequestClarificationCreate(BaseModel):
    message: str = Field(min_length=1, max_length=10000)


class DepartmentWorkRequestClarificationResponse(BaseModel):
    id: int
    request_id: int
    sender_id: int
    message: str
    message_type: Literal["question", "response"]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class DepartmentWorkRequestProgressUpdate(BaseModel):
    progress: int = Field(ge=0, le=100)


class DepartmentWorkRequestProgressSummary(BaseModel):
    request_id: int
    request_status: str
    total_assignees: int
    completed_assignees: int
    average_progress: float


class DepartmentWorkRequestAssignmentDetailResponse(BaseModel):
    id: int
    request_id: int
    employee_id: int
    employee_name: str
    status: str
    progress: int
    assigned_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class MyDepartmentWorkAssignmentResponse(BaseModel):
    assignment_id: int
    request_id: int
    request_status: str
    required_skills: str | None
    priority: str
    requested_deadline: date | None
    request_notes: str
    assignment_status: str
    progress: int
    assigned_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class DepartmentWorkRequestListItemResponse(
    DepartmentWorkRequestResponse
):
    task_title: str
    project_name: str
    requester_name: str
    target_department_name: str
    source_department_name: str | None = None