
from pydantic import BaseModel


class ProjectTeamMemberResponse(BaseModel):
    id: int
    full_name: str
    department_name: str | None = None
