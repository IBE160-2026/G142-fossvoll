"""Story 8.2: forgot my password. The mock mailer stands in for Resend, a fake clock for time."""

import asyncio
import json
import logging
import os
import re
import sqlite3
import subprocess
import sys
from datetime import UTC, datetime, timedelta
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import httpx
import pytest
from fastapi.testclient import TestClient

from app.config import ConfigError, Settings, check_production_settings
from app.db import Base
from app.mail import Mail, MockMailer, ResendMailer, build_mailer
from app.main import create_app
from app.modules.identity import models as _identity_models  # noqa: F401
from app.modules.identity import reset
from app.modules.identity.service import make_token
from app.modules.sync import models as _sync_models  # noqa: F401
from app.rate_limit import RateLimiter
from tests.test_ai import advice

BACKEND_DIR = Path(__file__).parents[1]
SECRET = "test-secret-with-at-least-thirty-two-characters"
EMAIL = "john@example.no"
PASSWORD = "correct horse battery"
NEW_PASSWORD = "a brand new passphrase"
DEAD = {
    "error": {"code": "reset_link_invalid", "message": "This link has expired or has been used."}
}


class Clock:
    def __init__(self) -> None:
        self.now = datetime(2026, 12, 14, 12, 0, tzinfo=UTC)

    def __call__(self) -> datetime:
        return self.now

    def pass_time(self, **delta: float) -> None:
        self.now += timedelta(**delta)


@pytest.fixture
def clock(monkeypatch) -> Clock:
    fake = Clock()
    monkeypatch.setattr(reset, "utc_now", fake)
    return fake


@pytest.fixture
def db_path(tmp_path: Path) -> Path:
    return tmp_path / "reset.db"


def make_app(db_path: Path, **settings):
    app = create_app(
        Settings(
            app_env=settings.pop("app_env", "test"),
            jwt_secret=SECRET,
            database_url=f"sqlite+aiosqlite:///{db_path}",
            **settings,
        )
    )

    async def create_tables() -> None:
        async with app.state.engine.begin() as connection:
            await connection.run_sync(Base.metadata.create_all)

    asyncio.run(create_tables())
    return app


@pytest.fixture
def client(db_path: Path):
    with TestClient(make_app(db_path, app_base_url="https://reproute.example")) as test_client:
        yield test_client


def register(client: TestClient, email: str = EMAIL, password: str = PASSWORD):
    return client.post("/api/identity/register", json={"email": email, "password": password})


def login(client: TestClient, password: str, email: str = EMAIL):
    return client.post("/api/identity/login", json={"email": email, "password": password})


def forgot(client: TestClient, email: str = EMAIL, **kwargs):
    return client.post("/api/identity/forgot", json={"email": email}, **kwargs)


def check(client: TestClient, token: str):
    return client.post("/api/identity/reset/check", json={"token": token})


def use(client: TestClient, token: str, password: str = NEW_PASSWORD):
    return client.post("/api/identity/reset", json={"token": token, "password": password})


def mails(client: TestClient) -> list[Mail]:
    return list(client.app.state.mailer.sent)


def link_in(mail: Mail) -> str:
    [link] = re.findall(r"https?://\S+", mail.text)
    return link


def token_in(mail: Mail) -> str:
    return parse_qs(urlsplit(link_in(mail)).query)["token"][0]


def ask(client: TestClient, email: str = EMAIL) -> str:
    """Asks for a link and returns its token."""
    assert forgot(client, email).status_code == 202
    return token_in(mails(client)[-1])


def query(db_path: Path, sql: str) -> list[tuple]:
    with sqlite3.connect(db_path) as connection:
        return connection.execute(sql).fetchall()


def password_hash(db_path: Path) -> str:
    return query(db_path, "select password_hash from users")[0][0]


def bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_a_known_email_is_mailed_a_link_that_lasts_an_hour(client, clock, db_path) -> None:
    register(client)
    response = forgot(client, "  John@Example.NO ")
    assert response.status_code == 202

    [mail] = mails(client)
    assert mail.to == EMAIL
    link = urlsplit(link_in(mail))
    assert (link.scheme, link.netloc, link.path) == ("https", "reproute.example", "/glemt-passord")
    token = parse_qs(link.query)["token"][0]
    assert len(token) >= 40
    assert "1 time" in mail.text

    [(token_hash, expires_at, used_at, created_at)] = query(
        db_path, "select token_hash, expires_at, used_at, created_at from password_resets"
    )
    assert token_hash != token and len(token_hash) == 64
    assert used_at is None
    lifetime = datetime.fromisoformat(expires_at) - datetime.fromisoformat(created_at)
    assert lifetime == timedelta(hours=1)


def test_an_unknown_email_gets_the_same_answer_and_nothing_else(client, clock, db_path) -> None:
    register(client)
    known = forgot(client)
    unknown = forgot(client, "nobody@example.no")
    assert known.status_code == unknown.status_code == 202
    assert known.content == unknown.content
    assert known.headers.items() == unknown.headers.items()
    assert [mail.to for mail in mails(client)] == [EMAIL]
    assert len(query(db_path, "select id from password_resets")) == 1


def test_nothing_is_looked_up_before_the_answer(client, monkeypatch) -> None:
    """So the time the answer takes says nothing about whether the account exists."""
    handed_over: list[str] = []

    async def later(sessions, mailer, base_url, email) -> None:
        handed_over.append(email)

    def no_database():
        raise AssertionError("the database was used before the answer")

    monkeypatch.setattr(reset, "send_link", later)
    monkeypatch.setattr(client.app.state, "session_factory", no_database)
    assert forgot(client).status_code == 202
    assert forgot(client, "nobody@example.no").status_code == 202
    assert handed_over == [EMAIL, "nobody@example.no"]


def test_the_link_never_comes_from_the_request_headers(client, clock) -> None:
    register(client)
    headers = {"Host": "evil.example", "X-Forwarded-Host": "evil.example"}
    assert forgot(client, headers=headers).status_code == 202
    assert link_in(mails(client)[0]).startswith("https://reproute.example/glemt-passord?token=")


def test_a_reset_sets_the_new_password_and_uses_up_the_link(client, clock, db_path) -> None:
    register(client)
    token = ask(client)
    assert check(client, token).status_code == 200
    before = password_hash(db_path)

    response = use(client, token)
    assert response.status_code == 200
    assert password_hash(db_path) != before
    [(changed_at,)] = query(db_path, "select password_changed_at from users")
    [(used_at,)] = query(db_path, "select used_at from password_resets")
    assert changed_at is not None and used_at is not None
    assert login(client, PASSWORD).status_code == 401
    assert login(client, NEW_PASSWORD).status_code == 200


def test_an_expired_link_changes_nothing(client, clock, db_path) -> None:
    register(client)
    token = ask(client)
    before = password_hash(db_path)
    clock.pass_time(minutes=59, seconds=59)
    assert check(client, token).status_code == 200
    clock.pass_time(seconds=1)
    for response in (check(client, token), use(client, token)):
        assert response.status_code == 400
        assert response.json() == DEAD
    assert password_hash(db_path) == before


def test_a_used_link_does_not_work_again(client, clock, db_path) -> None:
    register(client)
    token = ask(client)
    assert use(client, token).status_code == 200
    after = password_hash(db_path)
    for response in (check(client, token), use(client, token, "yet another passphrase")):
        assert response.status_code == 400
        assert response.json() == DEAD
    assert password_hash(db_path) == after


def test_a_newer_link_voids_the_earlier_one(client, clock) -> None:
    register(client)
    register(client, email="anna@example.no")
    annas = ask(client, "anna@example.no")
    first = ask(client)
    second = ask(client)
    assert use(client, first).json() == DEAD
    assert use(client, second).status_code == 200
    # Another User's link is not touched.
    assert check(client, annas).status_code == 200


def test_checking_a_link_does_not_use_it(client, clock) -> None:
    register(client)
    token = ask(client)
    for _ in range(3):
        assert check(client, token).status_code == 200
    assert use(client, token).status_code == 200


@pytest.mark.parametrize("token", ["", "garbage", "a" * 43, "a" * 5000])
def test_an_unknown_token_is_a_dead_link(client, clock, token) -> None:
    register(client)
    ask(client)
    for response in (check(client, token), use(client, token)):
        assert response.status_code == 400
        assert response.json() == DEAD


@pytest.mark.parametrize("password", ["short", "1234567", "a" * 73, "æ" * 37])
def test_a_password_that_is_not_allowed_leaves_the_link_unused(client, clock, password) -> None:
    register(client)
    token = ask(client)
    response = use(client, token, password)
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"
    assert password not in response.text
    assert use(client, token, "a" * 72).status_code == 200


def test_app_tokens_from_before_the_reset_are_refused(client, clock) -> None:
    first = register(client).json()["token"]
    second = login(client, PASSWORD).json()["token"]
    other = register(client, email="anna@example.no").json()["token"]
    assert client.get("/api/sync/pull?cursor=0", headers=bearer(first)).status_code == 200

    assert use(client, ask(client)).status_code == 200

    for token in (first, second):
        pull = client.get("/api/sync/pull?cursor=0", headers=bearer(token))
        push = client.post("/api/sync/push", json={"records": []}, headers=bearer(token))
        for response in (pull, push, advice(client, bearer(token))):
            assert response.status_code == 401
            assert response.json()["error"]["code"] == "unauthorized"
    assert client.get("/api/sync/pull?cursor=0", headers=bearer(other)).status_code == 200

    new = login(client, NEW_PASSWORD).json()["token"]
    assert client.get("/api/sync/pull?cursor=0", headers=bearer(new)).status_code == 200

    # A second reset refuses the tokens made after the first.
    clock.pass_time(minutes=1)
    assert use(client, ask(client), "the third passphrase").status_code == 200
    assert client.get("/api/sync/pull?cursor=0", headers=bearer(new)).status_code == 401


def test_a_sign_in_that_read_the_old_password_gets_no_working_token(client, clock) -> None:
    """A sign-in can check the old password and sign its token after the reset has committed."""
    user = register(client).json()["user"]
    assert use(client, ask(client)).status_code == 200
    late = make_token(user["id"], SECRET, None, now=datetime.now(UTC) + timedelta(seconds=5))
    assert client.get("/api/sync/pull?cursor=0", headers=bearer(late)).status_code == 401


def test_asking_is_limited_per_email_known_or_not(client, clock) -> None:
    register(client)
    for email in (EMAIL, "nobody@example.no"):
        for _ in range(3):
            assert forgot(client, email).status_code == 202
        response = forgot(client, email.upper())
        assert response.status_code == 429
        assert response.json()["error"]["code"] == "too_many_requests"
        assert int(response.headers["Retry-After"]) > 0
    assert len(mails(client)) == 3


def test_asking_is_limited_per_address(client, clock) -> None:
    for n in range(10):
        assert forgot(client, f"user{n}@example.no").status_code == 202
    assert forgot(client, "user10@example.no").status_code == 429
    elsewhere = TestClient(client.app, client=("198.51.100.7", 4000))
    assert forgot(elsewhere, "user10@example.no").status_code == 202


def test_checking_and_using_a_link_share_one_limit_per_address(client, clock) -> None:
    client.app.state.rate_limiter = RateLimiter(clock=lambda: 1000.0)
    for _ in range(10):
        assert check(client, "garbage").status_code == 400
        assert use(client, "garbage").status_code == 400
    for response in (check(client, "garbage"), use(client, "garbage")):
        assert response.status_code == 429
        assert response.headers["Retry-After"] == "3600"


def test_the_token_is_nowhere_in_the_database(client, clock, db_path) -> None:
    register(client)
    token = ask(client)
    with sqlite3.connect(db_path) as connection:
        dump = "\n".join(connection.iterdump())
    assert token not in dump
    assert use(client, token).status_code == 200
    with sqlite3.connect(db_path) as connection:
        dump = "\n".join(connection.iterdump())
    assert token not in dump
    assert NEW_PASSWORD not in dump


def test_logs_never_hold_the_email_token_or_password(client, clock, caplog) -> None:
    register(client)
    caplog.set_level(logging.INFO)
    token = ask(client)
    check(client, token)
    use(client, token, "short")
    use(client, token)
    use(client, token)
    forgot(client, "nobody@example.no")
    for _ in range(3):
        forgot(client)  # the last one is rate limited
    assert any(r.getMessage() == "password reset" for r in caplog.records)
    logged = " ".join(f"{r.getMessage()} {vars(r)}" for r in caplog.records)
    tokens = [token_in(mail) for mail in mails(client)]
    for secret in (EMAIL, "nobody@example.no", PASSWORD, NEW_PASSWORD, "short", *tokens):
        assert secret not in logged


def test_a_failing_mail_provider_changes_no_answer_and_logs_only_the_error_type(
    client, clock, caplog
) -> None:
    register(client)

    class Broken:
        async def send(self, mail: Mail) -> None:
            raise RuntimeError(f"could not send to {mail.to}: {mail.text}")

    client.app.state.mailer = Broken()
    caplog.set_level(logging.INFO)
    assert forgot(client).status_code == 202
    [record] = [r for r in caplog.records if r.getMessage() == "reset mail failed"]
    assert record.error_type == "RuntimeError"
    assert record.exc_info is None
    logged = " ".join(f"{r.getMessage()} {vars(r)}" for r in caplog.records)
    assert EMAIL not in logged and "glemt-passord" not in logged


def test_a_refusal_from_the_mail_provider_logs_its_status(client, clock, caplog) -> None:
    register(client)
    refuse = httpx.MockTransport(lambda request: httpx.Response(403, json={}))
    client.app.state.mailer = ResendMailer("re_test", "no-reply@reproute.example", refuse)
    caplog.set_level(logging.WARNING, logger="reproute.identity")
    assert forgot(client).status_code == 202
    [record] = [r for r in caplog.records if r.getMessage() == "reset mail failed"]
    assert (record.error_type, record.status) == ("HTTPStatusError", 403)
    assert EMAIL not in str(vars(record))


def test_the_dev_route_returns_the_latest_mail_to_an_address(client, clock) -> None:
    register(client)
    register(client, email="anna@example.no")
    ask(client)
    second = ask(client)
    ask(client, "anna@example.no")
    response = client.post("/api/identity/dev/mail", json={"email": " John@example.no "})
    assert response.status_code == 200
    body = response.json()
    assert body["to"] == EMAIL
    assert second in body["text"]
    nobody = client.post("/api/identity/dev/mail", json={"email": "nobody@example.no"})
    assert nobody.status_code == 404


@pytest.mark.parametrize(
    "settings",
    [
        {"app_env": "production"},
        {
            "app_env": "production",
            "resend_api_key": "re_test",
            "mail_from": "RepRoute <no-reply@reproute.example>",
            "app_base_url": "https://reproute.example",
        },
        {"resend_api_key": "re_test", "mail_from": "no-reply@reproute.example"},
    ],
    ids=["production-without-a-key", "production-with-a-key", "local-with-a-key"],
)
def test_the_dev_route_is_not_mounted_in_production_or_with_a_real_mailer(
    db_path, settings
) -> None:
    app = make_app(db_path, **settings)
    with TestClient(app) as test_client:
        response = test_client.post("/api/identity/dev/mail", json={"email": EMAIL})
    assert response.status_code == 404
    assert not any("dev/mail" in path for path in app.openapi()["paths"])


def test_the_mailer_is_the_mock_without_a_key_and_resend_with_one() -> None:
    assert isinstance(build_mailer(Settings()), MockMailer)
    assert isinstance(build_mailer(Settings(resend_api_key="")), MockMailer)
    with_key = Settings(resend_api_key="re_test", mail_from="no-reply@reproute.example")
    assert isinstance(build_mailer(with_key), ResendMailer)


def test_production_without_a_key_says_that_no_mail_is_sent(caplog) -> None:
    caplog.set_level(logging.WARNING, logger="reproute.mail")
    build_mailer(Settings(app_env="production"))
    assert "password reset mails are not sent" in caplog.text


def test_resend_is_sent_the_sender_the_recipient_and_the_text() -> None:
    seen: list[httpx.Request] = []

    def answer(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(200 if len(seen) == 1 else 403, json={})

    mailer = ResendMailer(
        "re_test", "RepRoute <no-reply@reproute.example>", httpx.MockTransport(answer)
    )
    mail = Mail(to=EMAIL, subject="Hei", text="Lenke")
    asyncio.run(mailer.send(mail))
    [request] = seen
    assert str(request.url) == "https://api.resend.com/emails"
    assert request.headers["Authorization"] == "Bearer re_test"
    assert json.loads(request.content) == {
        "from": "RepRoute <no-reply@reproute.example>",
        "to": [EMAIL],
        "subject": "Hei",
        "text": "Lenke",
    }
    with pytest.raises(httpx.HTTPStatusError):
        asyncio.run(mailer.send(mail))


@pytest.mark.parametrize(
    ("mail_from", "base_url", "problem"),
    [
        (None, "https://reproute.example", "MAIL_FROM"),
        ("no-reply@reproute.example", "http://localhost", "APP_BASE_URL"),
        ("no-reply@reproute.example", "http://reproute.example", "APP_BASE_URL"),
    ],
)
def test_production_refuses_a_mail_key_without_a_sender_or_an_https_address(
    mail_from, base_url, problem
) -> None:
    settings = Settings(
        app_env="production",
        jwt_secret=SECRET,
        database_url="postgresql+asyncpg://u:p@db.example:5432/postgres",
        resend_api_key="re_test",
        mail_from=mail_from,
        app_base_url=base_url,
    )
    with pytest.raises(ConfigError, match=problem):
        check_production_settings(settings)


def test_the_migration_adds_one_table_and_one_column(tmp_path: Path) -> None:
    path = tmp_path / "migrated.db"

    def alembic(*args: str) -> None:
        subprocess.run(
            [sys.executable, "-m", "alembic", *args],
            cwd=BACKEND_DIR,
            env={**os.environ, "DATABASE_URL": f"sqlite+aiosqlite:///{path}"},
            check=True,
            capture_output=True,
            timeout=60,
        )

    def columns() -> dict[str, set[str]]:
        tables = query(path, "select name from sqlite_master where type = 'table'")
        return {
            name: {row[1] for row in query(path, f"pragma table_info({name})")}
            for (name,) in tables
            if name != "alembic_version"
        }

    alembic("upgrade", "0004_push")
    before = columns()
    alembic("upgrade", "0005")
    after = columns()
    assert set(after) - set(before) == {"password_resets"}
    assert after["users"] - before["users"] == {"password_changed_at"}
    assert after["password_resets"] == {
        "id",
        "user_id",
        "token_hash",
        "expires_at",
        "used_at",
        "created_at",
    }
    assert after["password_resets"] == set(Base.metadata.tables["password_resets"].columns.keys())
    alembic("downgrade", "0004_push")
    assert columns() == before
