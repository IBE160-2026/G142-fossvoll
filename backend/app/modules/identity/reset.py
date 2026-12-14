"""Password reset links: made, checked and used here. Nothing logs an email or a token."""

import hashlib
import logging
import secrets
import uuid
from datetime import UTC, datetime, timedelta

import httpx
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.mail import Mail, Mailer
from app.modules.identity.models import PasswordReset, User
from app.modules.identity.service import hash_password

logger = logging.getLogger("reproute.identity")

LINK_LIFETIME = timedelta(hours=1)
PAGE_PATH = "/glemt-passord"

# The backend is deployed without content/, so this reviewed bokmål lives here.
MAIL_SUBJECT = "Nytt passord til RepRoute"
MAIL_TEXT = """Hei!

Noen har bedt om nytt passord til RepRoute-kontoen med denne e-postadressen.
Åpne lenken for å velge et nytt passord:

{link}

Lenken virker i 1 time og kan brukes én gang.
Var det ikke deg? Da kan du se bort fra denne e-posten. Passordet ditt er ikke endret.
"""


def utc_now() -> datetime:
    return datetime.now(UTC)


def _hash(token: str) -> str:
    # The token is 256 random bits, so a plain hash cannot be guessed backwards.
    return hashlib.sha256(token.encode()).hexdigest()


def _live(token: str, now: datetime) -> tuple:
    return (
        PasswordReset.token_hash == _hash(token),
        PasswordReset.used_at.is_(None),
        PasswordReset.expires_at > now,
    )


def _void_unused(user_id: uuid.UUID, now: datetime):
    return (
        update(PasswordReset)
        .where(PasswordReset.user_id == user_id, PasswordReset.used_at.is_(None))
        .values(used_at=now)
    )


async def send_link(
    sessions: async_sessionmaker[AsyncSession],
    mailer: Mailer,
    base_url: str,
    email: str,
) -> None:
    """Mails a new link if the email has an account, and voids the earlier ones.

    Runs after the answer has been sent, and never raises: a traceback from the database or the
    mail provider could carry the address.
    """
    try:
        async with sessions() as session:
            # The lock makes two requests for one account take turns, so only one link stays live.
            user_id = await session.scalar(
                select(User.id).where(User.email == email).with_for_update()
            )
            if user_id is None:
                return
            now = utc_now()
            token = secrets.token_urlsafe(32)
            await session.execute(_void_unused(user_id, now))
            session.add(
                PasswordReset(
                    user_id=user_id,
                    token_hash=_hash(token),
                    expires_at=now + LINK_LIFETIME,
                    created_at=now,
                )
            )
            await session.commit()
        link = f"{base_url.rstrip('/')}{PAGE_PATH}?token={token}"
        await mailer.send(Mail(to=email, subject=MAIL_SUBJECT, text=MAIL_TEXT.format(link=link)))
        logger.info("reset mail sent", extra={"user_id": str(user_id)})
    except Exception as cause:
        # The type and the provider's status code only, e.g. 403 for an unverified sender.
        status = cause.response.status_code if isinstance(cause, httpx.HTTPStatusError) else None
        logger.warning(
            "reset mail failed", extra={"error_type": type(cause).__name__, "status": status}
        )


async def link_is_live(session: AsyncSession, token: str) -> bool:
    found = await session.scalar(select(PasswordReset.id).where(*_live(token, utc_now())))
    return found is not None


async def use_link(session: AsyncSession, token: str, password: str) -> uuid.UUID | None:
    """Sets the new password and returns the User's id; `None` when the link is not live."""
    user_id = await session.scalar(select(PasswordReset.user_id).where(*_live(token, utc_now())))
    if user_id is None:
        return None
    password_hash = await hash_password(password)
    # The User's row first, then the links, the order `send_link` takes them in: the two can then
    # never deadlock.
    await session.execute(select(User.id).where(User.id == user_id).with_for_update())
    now = utc_now()
    # Marking the link used is one statement with the checks in it, so it can only succeed once.
    claimed = await session.scalar(
        update(PasswordReset)
        .where(*_live(token, now))
        .values(used_at=now)
        .returning(PasswordReset.id)
    )
    if claimed is None:
        return None
    await session.execute(
        update(User)
        .where(User.id == user_id)
        .values(password_hash=password_hash, password_changed_at=now)
    )
    await session.execute(_void_unused(user_id, now))
    await session.commit()
    return user_id
