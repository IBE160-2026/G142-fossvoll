"""Async database access: one engine per app, one session per request."""

import asyncio
from collections.abc import AsyncIterator

from fastapi import Request
from sqlalchemy import Connection, inspect, text
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """The shared metadata every module's models register on (Alembic reads it)."""


def create_engine(url: str) -> AsyncEngine:
    """An engine for `url`. Connecting is lazy, so building one never needs the database."""
    return create_async_engine(url, pool_pre_ping=True)


def create_session_factory(engine: AsyncEngine) -> async_sessionmaker[AsyncSession]:
    return async_sessionmaker(engine, expire_on_commit=False)


async def get_session(request: Request) -> AsyncIterator[AsyncSession]:
    """FastAPI dependency: a session that is closed when the request ends."""
    async with request.app.state.session_factory() as session:
        yield session


# A check that is still unanswered after this is given up.
PROBE_GIVE_UP_SECONDS = 15.0


async def database_revision(engine: AsyncEngine) -> str | None:
    """Runs a trivial query, then reads the Alembic revision the database is at.

    `None` means the database answers but was never migrated. Anything that stops the database
    from answering raises.
    """
    async with engine.connect() as connection:
        await connection.execute(text("SELECT 1"))
        return await connection.run_sync(_alembic_revision)


def _alembic_revision(connection: Connection) -> str | None:
    if not inspect(connection).has_table("alembic_version"):
        return None
    versions = connection.execute(text("SELECT version_num FROM alembic_version")).scalars()
    return ",".join(sorted(versions)) or None


class DatabaseProbe:
    """Runs `database_revision` for health, one at a time however many are asking.

    A caller that stops waiting leaves the check running. Cancelling it would throw away a
    connection that is still being opened, so that a database that is merely slow to connect to
    would look unreachable for as long as it stays slow.
    """

    def __init__(self, engine: AsyncEngine) -> None:
        self._engine = engine
        self._check: asyncio.Task[str | None] | None = None

    async def revision(self, timeout: float) -> str | None:
        """Raises `TimeoutError` when there is no answer within `timeout` seconds."""
        if self._check is None or self._check.done():
            self._check = asyncio.create_task(self._run())
            # Read the outcome even if nobody waits, so that asyncio never logs it: the message
            # of a database error can name the host and user.
            self._check.add_done_callback(lambda task: task.cancelled() or task.exception())
        done, _ = await asyncio.wait({self._check}, timeout=timeout)
        if not done:
            raise TimeoutError
        return done.pop().result()

    async def _run(self) -> str | None:
        async with asyncio.timeout(PROBE_GIVE_UP_SECONDS):
            return await database_revision(self._engine)
