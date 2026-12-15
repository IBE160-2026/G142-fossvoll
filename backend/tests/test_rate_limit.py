"""Story 8.1: how fast anyone can try. A fake clock stands in for the real one."""

import logging
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.errors import ApiError
from app.modules.identity import router as identity_router
from app.rate_limit import Limit, RateLimiter
from tests.test_ai import advice, use_runner
from tests.test_sync import signup

EMAIL = "john@example.no"
PASSWORD = "correct horse battery"


class Clock:
    def __init__(self) -> None:
        self.now = 1000.0

    def __call__(self) -> float:
        return self.now


@pytest.fixture
def clock(db_client) -> Clock:
    fake = Clock()
    db_client.app.state.rate_limiter = RateLimiter(clock=fake)
    return fake


@pytest.fixture
def quick_passwords(monkeypatch) -> list[str]:
    """Skips bcrypt at sign-in, and records each password that was checked."""
    checked: list[str] = []

    async def verify(password: str, password_hash: str) -> bool:
        checked.append(password)
        return password == PASSWORD

    monkeypatch.setattr(identity_router, "verify_password", verify)
    return checked


def register(client: TestClient, email: str = EMAIL, password: str = PASSWORD):
    return client.post("/api/identity/register", json={"email": email, "password": password})


def login(client: TestClient, email: str = EMAIL, password: str = "wrong"):
    return client.post("/api/identity/login", json={"email": email, "password": password})


def elsewhere(client: TestClient) -> TestClient:
    """The same app, called from another address."""
    return TestClient(client.app, client=("198.51.100.7", 4000))


def assert_refused(response, retry_after: int) -> None:
    assert response.status_code == 429
    assert response.json()["error"]["code"] == "too_many_requests"
    assert response.headers["Retry-After"] == str(retry_after)


def test_the_sixth_login_for_an_email_is_refused_without_a_password_check(
    db_client, clock, quick_passwords
) -> None:
    for attempt in ["john@example.no", "JOHN@example.no", " John@Example.No "] + [EMAIL] * 2:
        assert login(db_client, attempt).status_code == 401
    clock.now += 100
    assert_refused(login(db_client, "John@example.no", PASSWORD), 800)
    assert len(quick_passwords) == 5


def test_successful_sign_ins_count_too(db_client, clock, quick_passwords) -> None:
    register(db_client)
    for _ in range(5):
        assert login(db_client, password=PASSWORD).status_code == 200
    assert_refused(login(db_client, password=PASSWORD), 900)


def test_the_window_passes_and_refused_attempts_do_not_extend_it(
    db_client, clock, quick_passwords
) -> None:
    for _ in range(5):
        login(db_client)
    for _ in range(10):
        clock.now += 10
        assert login(db_client).status_code == 429
    clock.now = 1000.0 + 899.5
    assert_refused(login(db_client), 1)
    clock.now = 1000.0 + 900
    assert login(db_client).status_code == 401


def test_each_email_and_each_address_has_its_own_count(db_client, clock, quick_passwords) -> None:
    for _ in range(5):
        login(db_client)
    assert login(db_client).status_code == 429
    assert login(db_client, "anna@example.no").status_code == 401
    # The per-email limit follows the email to any address.
    assert login(elsewhere(db_client)).status_code == 429


def test_one_address_gets_twenty_sign_in_attempts(db_client, clock, quick_passwords) -> None:
    for n in range(20):
        assert login(db_client, f"user{n}@example.no").status_code == 401
    assert_refused(login(db_client, "user20@example.no"), 900)
    assert login(elsewhere(db_client), "user20@example.no").status_code == 401


def test_one_address_gets_ten_registrations_an_hour(db_client, clock) -> None:
    for n in range(10):
        assert register(db_client, f"user{n}@example.no").status_code == 201
    assert_refused(register(db_client, "user10@example.no"), 3600)
    assert register(elsewhere(db_client), "user10@example.no").status_code == 201
    clock.now += 3600
    assert register(db_client, "user11@example.no").status_code == 201


def test_an_invalid_body_is_not_counted(db_client, clock, quick_passwords) -> None:
    for n in range(30):
        assert register(db_client, f"user{n}@example.no", "short").status_code == 422
        assert db_client.post("/api/identity/login", json={"email": EMAIL}).status_code == 422
    assert register(db_client).status_code == 201
    assert login(db_client).status_code == 401


def test_a_user_gets_thirty_advice_calls_an_hour_and_the_ai_is_then_not_asked(
    db_client, clock
) -> None:
    john, _ = signup(db_client)
    anna, _ = signup(db_client)
    for _ in range(30):
        assert advice(db_client, john).status_code == 200
    use_runner(db_client, AssertionError("the AI was asked"))
    assert_refused(advice(db_client, john), 3600)
    # Another User at the same address is not affected.
    assert advice(db_client, anna).status_code == 503


def test_sync_and_health_are_not_limited(db_client, clock) -> None:
    headers, _ = signup(db_client)
    for _ in range(50):
        assert db_client.get("/api/sync/pull?cursor=0", headers=headers).status_code == 200
        assert db_client.get("/api/health").status_code == 200


def test_the_limiter_logs_no_email_or_address(db_client, clock, quick_passwords, caplog) -> None:
    caplog.set_level(logging.INFO, logger="reproute")
    client = elsewhere(db_client)
    for _ in range(6):
        login(client)
    records = [r for r in caplog.records if r.name == "reproute.rate_limit"]
    assert [r.limit for r in records] == ["login-email"]
    for record in records:
        written = str(vars(record))
        assert EMAIL not in written
        assert "198.51.100.7" not in written


def test_forgets_keys_whose_window_has_passed() -> None:
    clock = Clock()
    limiter = RateLimiter(clock=clock)
    limit = Limit("t", 2, 100)
    for n in range(50):
        limiter.hit((limit, f"key{n}"))
    assert len(limiter) == 50
    clock.now += 101
    limiter.hit((limit, "fresh"))
    assert len(limiter) == 1


def test_a_refusal_counts_against_none_of_the_keys() -> None:
    limiter = RateLimiter(clock=Clock())
    wide, narrow = Limit("wide", 2, 100), Limit("narrow", 1, 100)
    limiter.hit((wide, "ip"), (narrow, "a"))
    with pytest.raises(ApiError):
        limiter.hit((wide, "ip"), (narrow, "a"))
    limiter.hit((wide, "ip"), (narrow, "b"))


@pytest.mark.parametrize("start_command", ["backend/Dockerfile", "docker-compose.yml"])
def test_the_server_reads_the_caller_address_the_proxy_forwards(start_command) -> None:
    """Without these flags every caller looks like the proxy, and all would share one limit."""
    text = (Path(__file__).parents[2] / start_command).read_text()
    assert "--proxy-headers --forwarded-allow-ips '*'" in text
