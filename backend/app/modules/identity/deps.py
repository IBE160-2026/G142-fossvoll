"""The signed-in User, read from `Authorization: Bearer <JWT>` (never from the request body)."""

import uuid
from typing import Annotated

import jwt
from fastapi import Depends, Header
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import Settings, settings_of
from app.db import get_session
from app.errors import ApiError
from app.modules.identity.models import User
from app.modules.identity.service import read_token


def _unauthorized() -> ApiError:
    return ApiError(401, "unauthorized", "Sign in to continue.")


async def current_user_id(
    session: Annotated[AsyncSession, Depends(get_session)],
    settings: Annotated[Settings, Depends(settings_of)],
    authorization: Annotated[str | None, Header()] = None,
) -> uuid.UUID:
    """The id of the User the token belongs to; 401 `unauthorized` for no, bad or expired token."""
    scheme, _, token = (authorization or "").partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise _unauthorized()
    try:
        user_id = uuid.UUID(str(read_token(token, settings.jwt_secret).get("sub")))
    except jwt.PyJWTError, ValueError:
        raise _unauthorized() from None
    if await session.get(User, user_id) is None:
        raise _unauthorized()
    return user_id
