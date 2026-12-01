
from fastapi import APIRouter
from app.api.v1.endpoints import department_work_request_allocations
from app.api.v1.endpoints import (
    auth,
    projects,
    department_work_requests,
    department_work_request_clarifications,
)
from app.api.v1.endpoints import department_work_request_reviews
from app.api.v1.endpoints import department_work_request_progress
from app.api.v1.endpoints import department_work_request_tracking

api_router = APIRouter()

api_router.include_router(projects.router)
api_router.include_router(auth.router)

api_router.include_router(department_work_requests.router)
api_router.include_router(
    department_work_request_clarifications.router
)

api_router.include_router(
    department_work_request_reviews.router
)

api_router.include_router(
    department_work_request_allocations.router
)

api_router.include_router(
    department_work_request_progress.router
)

api_router.include_router(
    department_work_request_tracking.router,
    prefix="/department-work-requests",
    tags=["Department Work Request Tracking"],
)