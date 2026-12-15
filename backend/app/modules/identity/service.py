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


MAX_PASSWORD_BYTES = 72  # bcrypt keeps no more; register refuses longer ones

# Checked when no user has the email, so an unknown email costs the same time as a wrong password.
DUMMY_HASH = "$2b$12$ngjej0zduRV3PXxofa89Z.cwso3H8sJGZk8QkSCFjEL/PU6cxZSN."


async def verify_password(password: str, password_hash: str) -> bool:
    """Whether `password` matches the bcrypt hash. One longer than 72 bytes never matches."""
    raw = password.encode()
    if len(raw) > MAX_PASSWORD_BYTES:
        return False
    return await asyncio.to_thread(bcrypt.checkpw, raw, password_hash.encode())


def password_version(changed_at: datetime | None) -> int | None:
    """Which password a token was made from: the last change in microseconds, `None` before one."""
    if changed_at is None:
        return None
    # SQLite hands back naive datetimes; they are stored as UTC.
    moment = changed_at if changed_at.tzinfo else changed_at.replace(tzinfo=UTC)
    return (moment - datetime(1970, 1, 1, tzinfo=UTC)) // timedelta(microseconds=1)


def make_token(
    user_id: uuid.UUID,
    secret: str,
    password_changed_at: datetime | None = None,
    now: datetime | None = None,
) -> str:
    """The app JWT: `sub` is the user id, valid for 30 days.

    `password_changed_at` is the value read together with the password hash that was checked, so a
    token from the old password stays refused even when it is signed after a reset.
    """
    issued = now or datetime.now(UTC)
    claims = {"sub": str(user_id), "iat": issued, "exp": issued + timedelta(days=TOKEN_DAYS)}
    if (version := password_version(password_changed_at)) is not None:
        claims["pwd"] = version
    return jwt.encode(claims, secret, algorithm=_ALGORITHM)


def read_token(token: str, secret: str) -> dict:
    """The token's claims; raises `jwt.PyJWTError` when it is bad or expired."""
    return jwt.decode(token, secret, algorithms=[_ALGORITHM])
