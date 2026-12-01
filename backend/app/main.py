
from fastapi import FastAPI
from sqlalchemy import text

from app.database import engine
from app.api.v1.router import api_router


app = FastAPI(
    title="NexusOS API",
    description="Enterprise Operations and Workflow Platform",
    version="0.2.0",
)


# Register API version 1
app.include_router(
    api_router,
    prefix="/api/v1",
)


@app.get("/")
def root():
    return {
        "message": "Welcome to NexusOS API",
        "status": "running",
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "application": "NexusOS",
    }


@app.get("/health/db")
def database_health():
    with engine.connect() as connection:
        result = connection.execute(
            text("SELECT current_database(), current_user")
        ).one()

    return {
        "status": "connected",
        "database": result[0],
        "user": result[1],
    }
