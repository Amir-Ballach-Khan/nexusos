
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import verify_password, create_access_token
from app.models import User


def authenticate_user(
    db: Session,
    email: str,
    password: str,
) -> User | None:
    """Authenticate an active user using email and password."""

    statement = select(User).where(User.email == email)
    user = db.scalar(statement)

    if user is None:
        return None

    if not user.is_active:
        return None

    if not verify_password(password, user.hashed_password):
        return None

    return user


def create_user_access_token(user: User) -> str:
    """Generate an access token for an authenticated user."""

    return create_access_token(subject=str(user.id))
