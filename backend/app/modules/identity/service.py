"""Passwords and app tokens. Nothing here logs; callers never log the inputs either."""

import asyncio
import uuid
from datetime import UTC, datetime, timedelta

import bcrypt
import jwt

TOKEN_DAYS = 30
_ALGORITHM = "HS256"


async def hash_password(password: str) -> str:
    """A bcrypt hash, computed off the event loop (it is deliberately slow)."""
    hashed = await asyncio.to_thread(bcrypt.hashpw, password.encode(), bcrypt.gensalt())
    return hashed.decode()


async def verify_password(password: str, password_hash: str) -> bool:
    return await asyncio.to_thread(bcrypt.checkpw, password.encode(), password_hash.encode())


def make_token(user_id: uuid.UUID, secret: str, now: datetime | None = None) -> str:
    """The app JWT: `sub` is the user id, valid for 30 days."""
    issued = now or datetime.now(UTC)
    claims = {"sub": str(user_id), "iat": issued, "exp": issued + timedelta(days=TOKEN_DAYS)}
    return jwt.encode(claims, secret, algorithm=_ALGORITHM)


def read_token(token: str, secret: str) -> dict:
    """The token's claims; raises `jwt.PyJWTError` when it is bad or expired."""
    return jwt.decode(token, secret, algorithms=[_ALGORITHM])
