import asyncio
import logging
import uuid
from datetime import UTC, datetime
from pathlib import Path

import pytest
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import async_sessionmaker

from app.config import ConfigError, Settings, check_production_settings
from app.db import Base, create_engine, create_session_factory
from app.modules.identity.models import User
from app.modules.push import service
from app.modules.push.models import PushGreeting, PushSubscription
from app.modules.push.sender import MOCK_PUBLIC_KEY, MockSender, Target, build_sender
from app.modules.sync.models import Record
from tests.test_sync import signup

ENDPOINT = "https://push.example.com/send/abc123"
SUBSCRIPTION = {"endpoint": ENDPOINT, "keys": {"p256dh": "BPkey", "auth": "authsecret"}}


def utc(text: str) -> datetime:
    return datetime.fromisoformat(text).replace(tzinfo=UTC)


# --- routes -------------------------------------------------------------------------------


def test_config_is_public_and_the_mock_serves_a_fixed_key(db_client) -> None:
    response = db_client.get("/api/push/config")
    assert response.status_code == 200
    assert response.json() == {"mode": "mock", "publicKey": MOCK_PUBLIC_KEY}


def test_subscribe_needs_a_login_and_a_valid_body(db_client) -> None:
    assert db_client.post("/api/push/subscribe", json=SUBSCRIPTION).status_code == 401
    headers, _ = signup(db_client)
    bad = {"endpoint": "http://insecure.example", "keys": SUBSCRIPTION["keys"]}
    assert db_client.post("/api/push/subscribe", headers=headers, json=bad).status_code == 422
    assert db_client.post("/api/push/subscribe", headers=headers, json={}).status_code == 422


def test_subscribe_is_idempotent_and_unsubscribe_removes_only_the_own_one(db_client) -> None:
    headers, _ = signup(db_client)
    other, _ = signup(db_client)
    for _ in range(2):
        assert (
            db_client.post("/api/push/subscribe", headers=headers, json=SUBSCRIPTION).status_code
            == 204
        )

    async def count() -> int:
        async with db_client.app.state.session_factory() as session:
            return await session.scalar(select(func.count()).select_from(PushSubscription))

    assert asyncio.run(_on_app_loop(db_client, count)) == 1
    # Someone else cannot remove it.
    db_client.post("/api/push/unsubscribe", headers=other, json={"endpoint": ENDPOINT})
    assert asyncio.run(_on_app_loop(db_client, count)) == 1
    assert (
        db_client.post(
            "/api/push/unsubscribe", headers=headers, json={"endpoint": ENDPOINT}
        ).status_code
        == 204
    )
    assert asyncio.run(_on_app_loop(db_client, count)) == 0


async def _on_app_loop(client, fn):
    """A fresh engine on the same database, because the client's own loop is not ours."""
    engine = create_engine(client.app.state.settings.async_database_url)
    factory = create_session_factory(engine)
    original = client.app.state.session_factory
    client.app.state.session_factory = factory
    try:
        return await fn()
    finally:
        client.app.state.session_factory = original
        await engine.dispose()


# --- settings and senders -----------------------------------------------------------------


def test_without_keys_the_mock_sender_is_used_and_with_both_keys_web_push() -> None:
    assert build_sender(Settings(app_env="test")).mode == "mock"
    real = build_sender(Settings(app_env="test", vapid_public_key="pub", vapid_private_key="priv"))
    assert real.mode == "vapid"
    assert real.public_key == "pub"


def test_one_vapid_key_alone_is_refused() -> None:
    with pytest.raises(ConfigError):
        check_production_settings(Settings(app_env="test", vapid_public_key="pub"))


# --- the job ------------------------------------------------------------------------------


@pytest.fixture
def factory(tmp_path: Path) -> async_sessionmaker:
    engine = create_engine(f"sqlite+aiosqlite:///{tmp_path}/push.db")

    async def create() -> None:
        async with engine.begin() as connection:
            await connection.run_sync(Base.metadata.create_all)

    asyncio.run(create())
    return create_session_factory(engine)


async def add_user(
    factory,
    time_zone: str | None = "Europe/Oslo",
    opted_in: bool | None = True,
    endpoints: tuple[str, ...] = (ENDPOINT,),
) -> uuid.UUID:
    user_id = uuid.uuid7()
    async with factory() as session:
        session.add(User(id=user_id, email=f"{user_id}@example.no", password_hash="x"))
        await session.flush()
        if time_zone is not None:
            data: dict = {"timeZone": time_zone}
            if opted_in is not None:
                data["weeklyGreeting"] = opted_in
            session.add(
                Record(
                    id="user-settings",
                    user_id=user_id,
                    type="UserSettings",
                    schema_version=1,
                    updated_at=utc("2026-12-01T10:00:00"),
                    device_id="dev-a",
                    data=data,
                    seq=1,
                )
            )
        for endpoint in endpoints:
            session.add(PushSubscription(user_id=user_id, endpoint=endpoint, p256dh="k", auth="a"))
        await session.commit()
    return user_id


async def run(factory, sender, at: str):
    return await service.send_due_greetings(factory, sender, utc(at))


async def greetings(factory) -> list[PushGreeting]:
    async with factory() as session:
        return list((await session.scalars(select(PushGreeting))).all())


# 2026-12-14 is a Monday (winter: Oslo is UTC+1).
def test_oslo_gets_one_greeting_at_its_local_monday_8_and_not_before(factory) -> None:
    async def scenario() -> None:
        await add_user(factory)
        sender = MockSender()
        await run(factory, sender, "2026-12-14T06:59:00")  # 07:59 in Oslo
        assert sender.sent == []
        summary = await run(factory, sender, "2026-12-14T07:00:00")  # 08:00 in Oslo
        assert summary.greeted == 1
        (endpoint, payload) = sender.sent[0]
        assert endpoint == ENDPOINT
        assert payload["title"] == "Buddy"
        assert payload["url"] == "/"
        rows = await greetings(factory)
        assert [g.week for g in rows] == ["2026-W51"]

    asyncio.run(scenario())


def test_summer_time_moves_the_utc_hour(factory) -> None:
    async def scenario() -> None:
        await add_user(factory)
        sender = MockSender()
        await run(factory, sender, "2026-06-15T05:59:00")  # 07:59 in Oslo (UTC+2)
        assert sender.sent == []
        await run(factory, sender, "2026-06-15T06:00:00")
        assert len(sender.sent) == 1

    asyncio.run(scenario())


def test_each_user_is_due_at_their_own_local_time(factory) -> None:
    async def scenario() -> None:
        await add_user(factory, "Europe/Oslo", endpoints=("https://push.example.com/oslo",))
        await add_user(factory, "Pacific/Auckland", endpoints=("https://push.example.com/akl",))
        sender = MockSender()
        # Sunday 18:00Z: Monday 07:00 in Auckland (UTC+13), Sunday 19:00 in Oslo.
        await run(factory, sender, "2026-12-13T18:00:00")
        assert sender.sent == []
        # Sunday 19:00Z: Monday 08:00 in Auckland.
        await run(factory, sender, "2026-12-13T19:00:00")
        assert [e for e, _ in sender.sent] == ["https://push.example.com/akl"]
        # Monday 07:00Z: 08:00 in Oslo.
        await run(factory, sender, "2026-12-14T07:00:00")
        assert [e for e, _ in sender.sent][-1] == "https://push.example.com/oslo"
        assert len(sender.sent) == 2

    asyncio.run(scenario())


def test_a_second_run_in_the_same_week_sends_nothing_and_the_next_week_sends_again(factory) -> None:
    async def scenario() -> None:
        await add_user(factory)
        sender = MockSender()
        await run(factory, sender, "2026-12-14T07:00:00")
        await run(factory, sender, "2026-12-14T07:15:00")
        await run(factory, sender, "2026-12-14T20:00:00")
        assert len(sender.sent) == 1
        await run(factory, sender, "2026-12-21T07:00:00")
        assert len(sender.sent) == 2
        assert [g.week for g in await greetings(factory)] == ["2026-W51", "2026-W52"]

    asyncio.run(scenario())


def test_two_overlapping_runs_send_once(factory) -> None:
    async def scenario() -> None:
        await add_user(factory)
        first, second = MockSender(), MockSender()
        await asyncio.gather(
            run(factory, first, "2026-12-14T07:00:00"), run(factory, second, "2026-12-14T07:00:00")
        )
        assert len(first.sent) + len(second.sent) == 1
        assert len(await greetings(factory)) == 1

    asyncio.run(scenario())


def test_only_mondays_count(factory) -> None:
    async def scenario() -> None:
        await add_user(factory)
        sender = MockSender()
        await run(factory, sender, "2026-12-15T09:00:00")  # Tuesday, never greeted
        await run(factory, sender, "2026-12-18T09:00:00")
        await run(factory, sender, "2026-12-20T09:00:00")  # Sunday
        assert sender.sent == []

    asyncio.run(scenario())


def test_no_opt_in_no_record_or_a_bad_zone_means_no_send(factory) -> None:
    async def scenario() -> None:
        await add_user(factory, opted_in=False, endpoints=("https://push.example.com/off",))
        await add_user(factory, opted_in=None, endpoints=("https://push.example.com/unset",))
        await add_user(factory, time_zone=None, endpoints=("https://push.example.com/none",))
        await add_user(factory, "Mars/Olympus", endpoints=("https://push.example.com/bad",))
        sender = MockSender()
        summary = await run(factory, sender, "2026-12-14T09:00:00")
        assert summary.due == 0
        assert sender.sent == []

    asyncio.run(scenario())


def test_a_user_without_a_subscription_is_not_greeted(factory) -> None:
    async def scenario() -> None:
        await add_user(factory, endpoints=())
        sender = MockSender()
        await run(factory, sender, "2026-12-14T09:00:00")
        assert sender.sent == []

    asyncio.run(scenario())


def test_every_device_of_the_user_gets_the_same_greeting_once(factory) -> None:
    async def scenario() -> None:
        await add_user(
            factory, endpoints=("https://push.example.com/a", "https://push.example.com/b")
        )
        sender = MockSender()
        await run(factory, sender, "2026-12-14T09:00:00")
        assert len(sender.sent) == 2
        assert sender.sent[0][1] == sender.sent[1][1]
        assert len(await greetings(factory)) == 1

    asyncio.run(scenario())


class Scripted(MockSender):
    def __init__(self, outcome: str) -> None:
        super().__init__()
        self.outcome = outcome

    async def send(self, target: Target, payload: dict[str, str]) -> str:  # type: ignore[override]
        await super().send(target, payload)
        return self.outcome


def test_a_gone_endpoint_is_deleted_and_the_claim_released(factory) -> None:
    async def scenario() -> None:
        await add_user(factory)
        summary = await run(factory, Scripted("gone"), "2026-12-14T09:00:00")
        assert (summary.removed, summary.released, summary.greeted) == (1, 1, 0)
        assert await greetings(factory) == []
        async with factory() as session:
            assert await session.scalar(select(func.count()).select_from(PushSubscription)) == 0

    asyncio.run(scenario())


def test_a_failed_send_releases_the_claim_so_the_next_run_retries(factory) -> None:
    async def scenario() -> None:
        await add_user(factory)
        await run(factory, Scripted("failed"), "2026-12-14T09:00:00")
        assert await greetings(factory) == []
        good = MockSender()
        await run(factory, good, "2026-12-14T09:15:00")
        assert len(good.sent) == 1

    asyncio.run(scenario())


def test_the_mock_records_a_send_in_the_log(factory, caplog) -> None:
    async def scenario() -> None:
        await add_user(factory)
        with caplog.at_level(logging.INFO, logger="reproute.push"):
            await run(factory, MockSender(), "2026-12-14T09:00:00")

    asyncio.run(scenario())
    assert any(r.getMessage() == "push mock send" for r in caplog.records)
    assert ENDPOINT not in " ".join(r.getMessage() for r in caplog.records)


def test_the_web_push_sender_maps_the_push_services_answers(monkeypatch) -> None:
    import pywebpush

    from app.modules.push.sender import WebPushSender

    calls: list[dict] = []
    statuses = iter([201, 410, 404, 500])

    def fake_webpush(**kwargs):
        calls.append(kwargs)
        status = next(statuses)
        if status >= 400:
            response = type("Response", (), {"status_code": status})()
            raise pywebpush.WebPushException("rejected", response=response)

    monkeypatch.setattr(pywebpush, "webpush", fake_webpush)
    sender = WebPushSender("pub", "priv", "mailto:admin@example.no")
    target = Target(ENDPOINT, "k", "a")

    async def scenario() -> list[str]:
        return [await sender.send(target, {"title": "Buddy", "body": "Hei"}) for _ in range(4)]

    assert asyncio.run(scenario()) == ["sent", "gone", "gone", "failed"]
    assert calls[0]["vapid_claims"] == {"sub": "mailto:admin@example.no"}
    assert calls[0]["vapid_private_key"] == "priv"
    assert calls[0]["subscription_info"]["endpoint"] == ENDPOINT
