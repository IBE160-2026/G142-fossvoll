"""Subscriptions and the weekly greeting: who is due now, and the send."""

import logging
import uuid
from collections import defaultdict
from dataclasses import dataclass
from datetime import UTC, datetime
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.modules.push.greetings import load_greetings, pick_greeting
from app.modules.push.models import PushGreeting, PushSubscription
from app.modules.push.schemas import SubscribeRequest
from app.modules.push.sender import PushSender, Target
from app.modules.sync.models import Record

logger = logging.getLogger("reproute.push")

GREETING_HOUR = 8  # local Monday 08:00
USER_SETTINGS_TYPE = "UserSettings"
USER_SETTINGS_ID = "user-settings"


async def subscribe(session: AsyncSession, user_id: uuid.UUID, body: SubscribeRequest) -> None:
    """Stores this device's subscription (idempotent on the endpoint; the last sender owns it)."""
    existing = await session.scalar(
        select(PushSubscription).where(PushSubscription.endpoint == body.endpoint)
    )
    if existing is None:
        session.add(
            PushSubscription(
                user_id=user_id,
                endpoint=body.endpoint,
                p256dh=body.keys.p256dh,
                auth=body.keys.auth,
            )
        )
    else:
        existing.user_id = user_id
        existing.p256dh = body.keys.p256dh
        existing.auth = body.keys.auth
    await session.commit()


async def unsubscribe(session: AsyncSession, user_id: uuid.UUID, endpoint: str) -> None:
    """Removes the User's own subscription with this endpoint (no error when there is none)."""
    await session.execute(
        delete(PushSubscription).where(
            PushSubscription.user_id == user_id, PushSubscription.endpoint == endpoint
        )
    )
    await session.commit()


def local_time(now: datetime, time_zone: object) -> datetime | None:
    """`now` in the IANA zone, or `None` for a missing or unknown zone."""
    if not isinstance(time_zone, str) or not time_zone or len(time_zone) > 64:
        return None
    try:
        return now.astimezone(ZoneInfo(time_zone))
    except ZoneInfoNotFoundError, ValueError, OSError:
        return None


def week_key(local: datetime) -> str:
    """The ISO week of a local date: `2026-W51`."""
    year, week, _ = local.isocalendar()
    return f"{year}-W{week:02d}"


def is_due(local: datetime) -> bool:
    """Only on the local Monday itself, from 08:00 (a late "Ny uke!" on a Wednesday is wrong)."""
    return local.weekday() == 0 and local.hour >= GREETING_HOUR


@dataclass(frozen=True)
class Due:
    user_id: uuid.UUID
    week: str


async def due_users(session: AsyncSession, now: datetime) -> list[Due]:
    """Opted-in Users with a subscription whose local Monday 08:00 has come and who have no
    greeting for this local Week yet. The time zone and the opt-in come from the synced
    `UserSettings`; a User without a readable one is skipped."""
    now = now.astimezone(UTC)
    with_subscription = select(PushSubscription.user_id).distinct()
    settings = await session.scalars(
        select(Record).where(
            Record.type == USER_SETTINGS_TYPE,
            Record.id == USER_SETTINGS_ID,
            Record.deleted_at.is_(None),
            Record.user_id.in_(with_subscription),
        )
    )
    candidates: dict[uuid.UUID, str] = {}
    for record in settings:
        data = record.data if isinstance(record.data, dict) else {}
        if data.get("weeklyGreeting") is not True:
            continue
        local = local_time(now, data.get("timeZone"))
        if local is not None and is_due(local):
            candidates[record.user_id] = week_key(local)
    if not candidates:
        return []
    sent = await session.execute(
        select(PushGreeting.user_id, PushGreeting.week).where(
            PushGreeting.user_id.in_(list(candidates))
        )
    )
    had = {(user_id, week) for user_id, week in sent}
    return [Due(user, week) for user, week in candidates.items() if (user, week) not in had]


@dataclass
class RunSummary:
    due: int = 0
    greeted: int = 0
    released: int = 0
    removed: int = 0


async def send_due_greetings(
    session_factory: async_sessionmaker[AsyncSession], sender: PushSender, now: datetime
) -> RunSummary:
    """One cron run: claims each due User's week, sends the greeting, and tidies up.

    The claim (a unique `(user, week)` row) is committed before sending, so two overlapping runs
    never send twice. A run that delivers nothing releases the claim so the next run retries.
    """
    summary = RunSummary()
    title = load_greetings().title
    async with session_factory() as session:
        due = await due_users(session, now)
    summary.due = len(due)
    for item in due:
        message = pick_greeting(item.user_id, item.week)
        async with session_factory() as session:
            claim = PushGreeting(user_id=item.user_id, week=item.week, message_id=message.id)
            session.add(claim)
            try:
                await session.commit()
            except IntegrityError:
                continue  # another run got there first
            claim_id = claim.id
            rows = (
                await session.scalars(
                    select(PushSubscription).where(PushSubscription.user_id == item.user_id)
                )
            ).all()
            results = defaultdict(list)
            payload = {"title": title, "body": message.text, "url": "/"}
            for row in rows:
                outcome = await sender.send(Target(row.endpoint, row.p256dh, row.auth), payload)
                results[outcome].append(row.id)
            if results["gone"]:
                await session.execute(
                    delete(PushSubscription).where(PushSubscription.id.in_(results["gone"]))
                )
                summary.removed += len(results["gone"])
            if results["sent"]:
                summary.greeted += 1
            else:
                await session.execute(delete(PushGreeting).where(PushGreeting.id == claim_id))
                summary.released += 1
            await session.commit()
    logger.info(
        "push run",
        extra={
            "due": summary.due,
            "greeted": summary.greeted,
            "released": summary.released,
            "removed": summary.removed,
        },
    )
    return summary
