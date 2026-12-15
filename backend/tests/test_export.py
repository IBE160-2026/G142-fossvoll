"""Story 8.3: download my data. One file with the account and every record of the User."""

import json
import re

from fastapi.testclient import TestClient

from app.rate_limit import RateLimiter
from tests.test_sync import PASSWORD, push, rec, signup


def export(client: TestClient, headers: dict[str, str] | None = None):
    return client.get("/api/identity/export", headers=headers)


def test_the_file_holds_the_account_and_every_record_of_the_user(db_client) -> None:
    headers, user_id = signup(db_client)
    push(
        db_client,
        headers,
        rec("s1", "Set", data={"kg": 60}),
        rec("s2", "Set", updated="2026-12-14T10:00:00.000Z", deleted="2026-12-14T10:00:00.000Z"),
        rec("x1", "SessionFinished", data={"sets": 3}),
        rec("x1", "SessionStarted", data={"at": "2026-12-14T08:00:00.000Z"}),
    )
    response = export(db_client, headers)
    assert response.status_code == 200
    disposition = response.headers["content-disposition"]
    assert re.fullmatch(
        r'attachment; filename="reproute-data-\d{4}-\d{2}-\d{2}\.json"', disposition
    )
    assert response.headers["cache-control"] == "no-store"
    body = response.json()
    assert body["format"] == "reproute-export"
    assert body["version"] == 1
    assert re.fullmatch(r"\d{4}-\d{2}-\d{2}T[\d:.]+Z", body["exportedAt"])
    assert set(body["account"]) == {"email", "createdAt"}
    assert body["account"]["email"].endswith("@example.no")
    assert [(r["type"], r["id"]) for r in body["records"]] == [
        ("Set", "s1"),
        ("Set", "s2"),
        ("SessionFinished", "x1"),
        ("SessionStarted", "x1"),
    ]
    assert body["records"][0]["data"] == {"kg": 60}
    assert body["records"][1]["deletedAt"] == "2026-12-14T10:00:00.000Z"  # a tombstone
    assert {r["userId"] for r in body["records"]} == {user_id}


def test_an_account_without_records_still_downloads(db_client) -> None:
    headers, _ = signup(db_client)
    assert export(db_client, headers).json()["records"] == []


def test_the_file_never_holds_a_secret_or_another_users_data(db_client) -> None:
    mine, _ = signup(db_client)
    theirs, their_id = signup(db_client)
    push(db_client, mine, rec("mine", "Set", data={"kg": 60}))
    push(db_client, theirs, rec("theirs", "Set", data={"kg": 99, "note": "their-secret-note"}))
    # A reset link and a new password hash exist for me by now.
    email = export(db_client, mine).json()["account"]["email"]
    db_client.post("/api/identity/forgot", json={"email": email})
    mail = db_client.app.state.mailer.latest(email)
    assert mail is not None
    reset_token = re.search(r"token=(\S+)", mail.text).group(1)  # type: ignore[union-attr]
    text = export(db_client, mine).text
    assert reset_token not in text
    for secret in (
        mine["Authorization"].removeprefix("Bearer "),
        PASSWORD,
        "$2b$",
        "password",
        "hash",
        "their-secret-note",
        their_id,
        "theirs",
    ):
        assert secret not in text, secret
    assert [r["id"] for r in json.loads(text)["records"]] == ["mine"]


def test_the_file_needs_a_signed_in_user(db_client) -> None:
    assert export(db_client).status_code == 401
    assert export(db_client, {"Authorization": "Bearer nonsense"}).status_code == 401


def test_a_token_from_before_a_reset_cannot_download(db_client) -> None:
    headers, _ = signup(db_client)
    email = export(db_client, headers).json()["account"]["email"]
    db_client.post("/api/identity/forgot", json={"email": email})
    mail = db_client.app.state.mailer.latest(email)
    token = re.search(r"token=(\S+)", mail.text).group(1)  # type: ignore[union-attr]
    db_client.post(
        "/api/identity/reset", json={"token": token, "password": "a brand new passphrase"}
    )
    assert export(db_client, headers).status_code == 401


def test_the_download_is_rate_limited_per_address(db_client) -> None:
    db_client.app.state.rate_limiter = RateLimiter(clock=lambda: 1000.0)
    headers, _ = signup(db_client)
    for _ in range(10):
        assert export(db_client, headers).status_code == 200
    limited = export(db_client, headers)
    assert limited.status_code == 429
    assert limited.json()["error"]["code"] == "too_many_requests"
    assert limited.headers["Retry-After"] == "3600"
    elsewhere = TestClient(db_client.app, client=("198.51.100.9", 4000))
    assert export(elsewhere, headers).status_code == 200


def test_the_export_is_not_logged_beyond_the_user_id(db_client, caplog) -> None:
    headers, _ = signup(db_client)
    push(db_client, headers, rec("s1", "Set", data={"kg": 12345}))
    with caplog.at_level("DEBUG"):
        export(db_client, headers)
    assert "12345" not in caplog.text
    assert "@example.no" not in caplog.text
