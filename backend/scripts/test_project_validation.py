
from pydantic import ValidationError

from app.schemas.project import ProjectCreate


# Test 1: A valid status should be accepted.
project = ProjectCreate(
    name="Valid Project",
    status="active",
)

assert project.status == "active"
print("PASS: Valid project status accepted")


# Test 2: An invalid status should be rejected.
try:
    ProjectCreate(
        name="Invalid Project",
        status="running",
    )
    raise AssertionError("Invalid status was accepted")

except ValidationError:
    print("PASS: Invalid project status rejected")


print("\nSUCCESS: Project status validation tests passed.")
