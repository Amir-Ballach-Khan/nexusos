
from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator


class UserCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)
    role_id: int = Field(gt=0)
    department_id: int | None = Field(default=None, gt=0)
    is_active: bool = True


class UserUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    email: EmailStr | None = None
    role_id: int | None = Field(default=None, gt=0)
    department_id: int | None = Field(default=None, gt=0)

    @model_validator(mode="after")
    def validate_fields(self):
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided.")

        for field in ("full_name", "email", "role_id"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null.")

        return self


class UserStatusUpdate(BaseModel):
    is_active: bool


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: str
    is_active: bool
    role_id: int
    role_name: str
    department_id: int | None
    department_name: str | None

    model_config = ConfigDict(from_attributes=True)


class UserDirectoryResponse(BaseModel):
    items: list[UserResponse]
    total: int
    skip: int
    limit: int


class RoleResponse(BaseModel):
    id: int
    name: str
    description: str | None


class DepartmentResponse(BaseModel):
    id: int
    name: str
    description: str | None


class PermissionResponse(BaseModel):
    id: int
    key: str
    name: str
    description: str | None


class RolePermissionUpdate(BaseModel):
    permission_ids: list[int]

    @model_validator(mode="after")
    def validate_unique_ids(self):
        if len(self.permission_ids) != len(set(self.permission_ids)):
            raise ValueError("Duplicate permission IDs are not allowed.")
        return self
