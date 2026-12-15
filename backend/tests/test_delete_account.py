"""Story 8.4: delete my account. The User and every row of theirs, for good."""

import asyncio
import re
import uuid

from fastapi.testclient import TestClient
from sqlalchemy import func, select

from app.modules.identity.models import PasswordReset, User
from app.modules.push.models import PushGreeting, PushSubscription
from app.modules.sync.models import Record
from app.rate_limit import RateLimiter
from tests.test_sync import PASSWORD, pull, push, rec, signup

URL = "/api/identity/account"


def delete(client: TestClient, headers: dict[str, str] | None = None, password: str = PASSWORD):
    return client.request("DELETE", URL, headers=headers, json={"password": password})


def counts(client: TestClient, user_id: str) -> dict[str, int]:
    user_id = uuid.UUID(user_id)  # type: ignore[assignment]
    """How many rows of each table belong to the User (or are the User)."""

    async def read() -> dict[str, int]:
        found: dict[str, int] = {}
        async with client.app.state.session_factory() as session:
            for table in (Record, PushSubscription, PushGreeting, PasswordReset):
                query = select(func.count()).select_from(table).where(table.user_id == user_id)
                found[table.__tablename__] = await session.scalar(query) or 0
            found["users"] = (
                await session.scalar(
                    select(func.count()).select_from(User).where(User.id == user_id)
                )
                or 0
            )
        return found

    return asyncio.run(read())


def give_every_kind_of_row(client: TestClient, headers: dict[str, str], user_id: str) -> None:
    """A synced record, a push subscription, a greeting row and a reset link for the User."""
    push(
        client,
        headers,
        rec("s1"),
        rec("x1", "SessionStarted"),
        rec("s2", deleted="2026-12-14T10:00:00.000Z"),
    )
    client.post(
        "/api/push/subscribe",
        headers=headers,
        json={"endpoint": f"https://push.example/{user_id}", "keys": {"p256dh": "k", "auth": "a"}},
    )

    async def add() -> None:
        async with client.app.state.session_factory() as session:
            session.add(PushGreeting(user_id=uuid.UUID(user_id), week="2026-W51", message_id="m1"))
            await session.commit()

    asyncio.run(add())
    email = _email(client, headers)
    client.post("/api/identity/forgot", json={"email": email})
    assert client.app.state.mailer.latest(email) is not None


def _email(client: TestClient, headers: dict[str, str]) -> str:
    return client.get("/api/identity/export", headers=headers).json()["account"]["email"]


def test_the_user_and_every_row_of_theirs_are_gone(db_client) -> None:
    headers, user_id = signup(db_client)
    give_every_kind_of_row(db_client, headers, user_id)
    before = counts(db_client, user_id)
    assert before["records"] == 3
    assert all(n > 0 for n in before.values()), before
    response = delete(db_client, headers)
    assert response.status_code == 204
    assert response.content == b""
    assert counts(db_client, user_id) == {name: 0 for name in before}


def test_the_old_token_stops_working_everywhere(db_client) -> None:
    headers, _ = signup(db_client)
    delete(db_client, headers)
    assert pull(db_client, headers).status_code == 401
    assert push(db_client, headers, rec()).status_code == 401
    assert db_client.get("/api/identity/export", headers=headers).status_code == 401
    assert delete(db_client, headers).status_code == 401


def test_the_address_can_be_used_again_and_the_new_account_is_empty(db_client) -> None:
    headers, _ = signup(db_client)
    push(db_client, headers, rec("s1"))
    email = _email(db_client, headers)
    delete(db_client, headers)
    again = db_client.post("/api/identity/register", json={"email": email, "password": PASSWORD})
    assert again.status_code == 201
    fresh = {"Authorization": f"Bearer {again.json()['token']}"}
    assert pull(db_client, fresh).json()["records"] == []
    assert (
        db_client.post(
            "/api/identity/login", json={"email": email, "password": PASSWORD}
        ).status_code
        == 200
    )


def test_the_old_login_no_longer_signs_in(db_client) -> None:
    headers, _ = signup(db_client)
    email = _email(db_client, headers)
    delete(db_client, headers)
    response = db_client.post("/api/identity/login", json={"email": email, "password": PASSWORD})
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_credentials"


def test_another_user_is_untouched(db_client) -> None:
    mine, my_id = signup(db_client)
    theirs, their_id = signup(db_client)
    give_every_kind_of_row(db_client, mine, my_id)
    give_every_kind_of_row(db_client, theirs, their_id)
    before = counts(db_client, their_id)
    delete(db_client, mine)
    assert counts(db_client, their_id) == before
    assert [r["id"] for r in pull(db_client, theirs).json()["records"]] == ["s1", "x1", "s2"]
    assert db_client.get("/api/identity/export", headers=theirs).status_code == 200


def test_a_wrong_password_deletes_nothing_and_answers_as_at_sign_in(db_client) -> None:
    headers, user_id = signup(db_client)
    give_every_kind_of_row(db_client, headers, user_id)
    before = counts(db_client, user_id)
    email = _email(db_client, headers)
    wrong = delete(db_client, headers, "not the password")
    at_sign_in = db_client.post(
        "/api/identity/login", json={"email": email, "password": "not the password"}
    )
    assert wrong.status_code == at_sign_in.status_code == 401
    assert wrong.json() == at_sign_in.json()
    assert counts(db_client, user_id) == before
    assert delete(db_client, headers, "").status_code == 401
    assert delete(db_client, headers, "x" * 1000).status_code == 401  # longer than bcrypt keeps
    assert counts(db_client, user_id) == before
    assert pull(db_client, headers).status_code == 200


def test_it_needs_a_signed_in_user_and_a_password(db_client) -> None:
    headers, user_id = signup(db_client)
    assert db_client.request("DELETE", URL, json={"password": PASSWORD}).status_code == 401
    bad = {"Authorization": "Bearer nonsense"}
    assert delete(db_client, bad).status_code == 401
    assert db_client.request("DELETE", URL, headers=headers).status_code == 422
    assert db_client.request("DELETE", URL, headers=headers, json={}).status_code == 422
    assert counts(db_client, user_id)["users"] == 1


def test_a_token_from_before_a_reset_cannot_delete(db_client) -> None:
    headers, user_id = signup(db_client)
    email = _email(db_client, headers)
    db_client.post("/api/identity/forgot", json={"email": email})
    mail = db_client.app.state.mailer.latest(email)
    token = re.search(r"token=(\S+)", mail.text).group(1)  # type: ignore[union-attr]
    new_password = "a brand new passphrase"
    db_client.post("/api/identity/reset", json={"token": token, "password": new_password})
    assert delete(db_client, headers, new_password).status_code == 401
    assert counts(db_client, user_id)["users"] == 1


def test_the_deletion_is_rate_limited_per_address(db_client) -> None:
    # Made from other addresses: registering is limited per address too.
    users = [signup(TestClient(db_client.app, client=(f"198.51.100.{n}", 4000))) for n in range(11)]
    db_client.app.state.rate_limiter = RateLimiter(clock=lambda: 1000.0)
    # Ten tries from one address, each as a different User so only the address counts.
    for headers, _ in users[:10]:
        assert delete(db_client, headers, "wrong").status_code == 401
    headers, user_id = users[10]
    limited = delete(db_client, headers)
    assert limited.status_code == 429
    assert limited.json()["error"]["code"] == "too_many_requests"
    assert limited.headers["Retry-After"] == "3600"
    assert counts(db_client, user_id)["users"] == 1
    elsewhere = TestClient(db_client.app, client=("198.51.100.9", 4000))
    assert delete(elsewhere, headers).status_code == 204


def test_a_stolen_token_cannot_guess_the_password(db_client) -> None:
    headers, user_id = signup(db_client)
    other, _ = signup(db_client)
    db_client.app.state.rate_limiter = RateLimiter(clock=lambda: 1000.0)
    for _ in range(5):
        assert delete(db_client, headers, "wrong").status_code == 401
    limited = delete(db_client, headers)  # the right password, but the guesses are used up
    assert limited.status_code == 429
    assert limited.headers["Retry-After"] == "900"
    assert counts(db_client, user_id)["users"] == 1
    # Another User behind the same address is not held back by it.
    assert delete(db_client, other).status_code == 204


def test_nothing_secret_is_logged(db_client, caplog) -> None:
    headers, user_id = signup(db_client)
    email = _email(db_client, headers)
    with caplog.at_level("DEBUG"):
        delete(db_client, headers, "wrong password here")
        delete(db_client, headers)
    assert any(r.getMessage() == "account deleted" for r in caplog.records)
    logged = " ".join(f"{r.getMessage()} {vars(r)}" for r in caplog.records)
    assert user_id in logged
    for secret in (PASSWORD, "wrong password here", email, headers["Authorization"].split()[1]):
        assert secret not in logged
