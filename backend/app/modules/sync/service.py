"""Last-write-wins for editables, never-overwritten events, and a per-User sequence."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.identity.models import User
from app.modules.sync.models import Record
from app.modules.sync.schemas import PulledRecord, PushRecord, PushResult, PushStatus

# Immutable events (AD-15). Every other type is an editable, last-write-wins record.
EVENT_TYPES = frozenset(
    {
        "SessionStarted",
        "SessionFinished",
        "GoalChange",
        "SplitChosen",
        "NudgeAnswer",
        "SessionFeedback",
    }
)


def utc(value: datetime) -> datetime:
    """The same instant as an aware UTC datetime (SQLite hands back naive ones)."""
    return value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)


def iso(value: datetime | None) -> str | None:
    """`2026-12-14T09:00:00.123Z`, the form the app writes."""
    if value is None:
        return None
    moment = utc(value)
    return moment.strftime("%Y-%m-%dT%H:%M:%S.") + f"{moment.microsecond // 1000:03d}Z"


def _wins(incoming: PushRecord, stored: Record) -> bool:
    """Later `updatedAt` wins; a tie goes to the larger `deviceId`."""
    return (utc(incoming.updated_at), incoming.device_id) > (
        utc(stored.updated_at),
        stored.device_id,
    )


def _same(incoming: PushRecord, stored: Record) -> bool:
    return (
        utc(incoming.updated_at) == utc(stored.updated_at)
        and incoming.device_id == stored.device_id
    )


async def push(
    session: AsyncSession, user_id: uuid.UUID, records: list[PushRecord]
) -> list[PushResult]:
    """Stores a batch for the User and answers for each record, in order."""
    # One push at a time per User: the lock keeps `seq` strictly increasing for a pull cursor.
    await session.execute(select(User.id).where(User.id == user_id).with_for_update())
    seq = (
        await session.scalar(
            select(func.coalesce(func.max(Record.seq), 0)).where(Record.user_id == user_id)
        )
    ) or 0

    results: list[PushResult] = []
    for incoming in records:
        stored = await session.scalar(
            select(Record).where(
                Record.user_id == user_id, Record.type == incoming.type, Record.id == incoming.id
            )
        )
        status: PushStatus
        if stored is None:
            seq += 1
            session.add(_new(user_id, incoming, seq))
            status = "stored"
        elif _same(incoming, stored):
            status = "duplicate"
        elif incoming.type in EVENT_TYPES:
            # Events are never overwritten; a second SessionFinished is refused.
            status = "rejected"
        elif _wins(incoming, stored):
            seq += 1
            _replace(stored, incoming, seq)
            status = "stored"
        else:
            status = "stale"
        results.append(PushResult(id=incoming.id, type=incoming.type, status=status))
        await session.flush()
    await session.commit()
    return results


def _new(user_id: uuid.UUID, incoming: PushRecord, seq: int) -> Record:
    return Record(
        id=incoming.id,
        user_id=user_id,
        type=incoming.type,
        schema_version=incoming.schema_version,
        updated_at=utc(incoming.updated_at),
        device_id=incoming.device_id,
        deleted_at=utc(incoming.deleted_at) if incoming.deleted_at else None,
        data=incoming.data,
        seq=seq,
    )


def _replace(stored: Record, incoming: PushRecord, seq: int) -> None:
    stored.schema_version = incoming.schema_version
    stored.updated_at = utc(incoming.updated_at)
    stored.device_id = incoming.device_id
    stored.deleted_at = utc(incoming.deleted_at) if incoming.deleted_at else None
    stored.data = incoming.data
    stored.seq = seq


def pulled(row: Record) -> PulledRecord:
    """A stored record in the wire form a pull answers with."""
    return PulledRecord(
        id=row.id,
        type=row.type,
        schema_version=row.schema_version,
        user_id=str(row.user_id),
        updated_at=iso(row.updated_at) or "",
        device_id=row.device_id,
        deleted_at=iso(row.deleted_at),
        data=row.data,
        seq=row.seq,
    )


async def all_records(session: AsyncSession, user_id: uuid.UUID) -> list[PulledRecord]:
    """Every record of the User, tombstones and events included, in `seq` order."""
    rows = await session.scalars(
        select(Record).where(Record.user_id == user_id).order_by(Record.seq)
    )
    return [pulled(row) for row in rows]


async def pull(
    session: AsyncSession, user_id: uuid.UUID, cursor: int, limit: int
) -> tuple[list[PulledRecord], int, bool]:
    """The User's changes with `seq` above the cursor, in order, with the new cursor."""
    rows = (
        await session.scalars(
            select(Record)
            .where(Record.user_id == user_id, Record.seq > cursor)
            .order_by(Record.seq)
            .limit(limit + 1)
        )
    ).all()
    more = len(rows) > limit
    rows = rows[:limit]
    records = [pulled(row) for row in rows]
    return records, (rows[-1].seq if rows else cursor), more
