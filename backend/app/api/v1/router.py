
from fastapi import APIRouter
from app.api.v1.endpoints import department_work_request_allocations
from app.api.v1.endpoints import (
    auth,
    projects,
    directory,
    department_work_requests,
    department_work_request_clarifications,
)
from app.api.v1.endpoints import department_work_request_reviews
from app.api.v1.endpoints import department_work_request_progress
from app.api.v1.endpoints import department_work_request_tracking
from app.api.v1.endpoints import department_work_request_listing
from app.api.v1.endpoints import tasks
from app.api.v1.endpoints import task_dependencies
from app.api.v1.endpoints import notifications
from app.api.v1.endpoints import admin
from app.api.v1.endpoints import analytics
from app.api.v1.endpoints import intelligence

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

api_router.include_router(directory.router)

api_router.include_router(
    department_work_request_listing.router
)

api_router.include_router(tasks.router)
api_router.include_router(task_dependencies.router)
api_router.include_router(notifications.router)
api_router.include_router(admin.router)
api_router.include_router(analytics.router)
api_router.include_router(intelligence.router)