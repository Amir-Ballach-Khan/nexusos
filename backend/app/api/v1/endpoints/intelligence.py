
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database import get_db
from app.models import User
from app.schemas.intelligence import AnalystQuestion
from app.services.ask_nexus_service import ask_nexus, provider_status
from app.services.intelligence_graph_service import (
    get_intelligence_graph,
)
from app.services.intelligence_overview_service import get_intelligence_overview


router = APIRouter(
    prefix="/intelligence",
    tags=["Intelligence"],
)


@router.get("/graph")
def intelligence_graph(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Return the authenticated user's permission-scoped
    organizational intelligence graph.
    """

    try:
        return get_intelligence_graph(
            db=db,
            current_user=current_user,
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=403,
            detail=str(exc),
        ) from exc


@router.get("/overview")
def intelligence_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return evidence-backed, permission-scoped operational intelligence."""
    try:
        return get_intelligence_overview(db=db, current_user=current_user)
    except ValueError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc


@router.get("/ask/status")
def ask_nexus_status(
    current_user: User = Depends(get_current_user),
):
    """Expose provider readiness, never provider credentials."""
    return provider_status()



@router.post("/ask")
async def ask_nexus_ai(
    payload: AnalystQuestion,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Answer using permission-scoped evidence and bounded chat context."""
    try:
        return await ask_nexus(
            db=db,
            current_user=current_user,
            question=payload.question,
            history=[
                message.model_dump()
                for message in payload.history
            ],
        )
    except RuntimeError as exc:
        message = str(exc)
        status_code = 503 if "not configured" in message else 502
        raise HTTPException(
            status_code=status_code,
            detail=message,
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=403,
            detail=str(exc),
        ) from exc
