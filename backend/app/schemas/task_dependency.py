
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class TaskDependencyCreate(BaseModel):
    depends_on_task_id: int


class TaskDependencyResponse(BaseModel):
    id: int
    task_id: int
    depends_on_task_id: int
    created_by: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TaskDependencyItem(BaseModel):
    id: int
    task_id: int
    depends_on_task_id: int
    prerequisite_title: str
    prerequisite_status: str
    is_satisfied: bool
    created_by: int
    created_at: datetime


class TaskBlockerResponse(BaseModel):
    task_id: int
    is_blocked: bool
    blocker_count: int
    blockers: list[TaskDependencyItem]
