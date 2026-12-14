"""Async database access: one engine per app, one session per request."""

from collections.abc import AsyncIterator

from fastapi import Request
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
