import itertools
from datetime import UTC, datetime, timedelta

import jwt
import pytest

from tests.conftest import TEST_SECRET

PASSWORD = "correct horse battery"
_emails = itertools.count(1)


def signup(client) -> tuple[dict[str, str], str]:
    """A new account: its Bearer headers and its user id."""
    response = client.post(
        "/api/identity/register",
        json={"email": f"user{next(_emails)}@example.no", "password": PASSWORD},
    )
    body = response.json()
    return {"Authorization": f"Bearer {body['token']}"}, body["user"]["id"]


def rec(
    id: str = "r1",
    type: str = "Set",
    updated: str = "2026-12-14T09:00:00.000Z",
    device: str = "dev-a",
    data: dict | None = None,
    deleted: str | None = None,
) -> dict:
    return {
        "id": id,
        "type": type,
        "schemaVersion": 1,
        "updatedAt": updated,
        "deviceId": device,
        "deletedAt": deleted,
        "data": data if data is not None else {"kg": 60},
    }


def push(client, headers, *records):
    return client.post("/api/sync/push", headers=headers, json={"records": list(records)})


def statuses(response) -> list[str]:
    return [r["status"] for r in response.json()["results"]]


def pull(client, headers, cursor: int = 0, limit: int | None = None):
    params: dict = {"cursor": cursor}
    if limit is not None:
        params["limit"] = limit
    return client.get("/api/sync/pull", headers=headers, params=params)


def test_a_pushed_record_is_stored_and_pulled_back(db_client) -> None:
    headers, user_id = signup(db_client)
    assert statuses(push(db_client, headers, rec())) == ["stored"]
    body = pull(db_client, headers).json()
    assert body["cursor"] == 1
    assert body["more"] is False
    [record] = body["records"]
    assert record == {
        "id": "r1",
        "type": "Set",
        "schemaVersion": 1,
        "userId": user_id,
        "updatedAt": "2026-12-14T09:00:00.000Z",
        "deviceId": "dev-a",
        "deletedAt": None,
        "data": {"kg": 60},
        "seq": 1,
    }


def test_pushing_the_same_change_twice_is_a_duplicate_with_no_new_seq(db_client) -> None:
    headers, _ = signup(db_client)
    push(db_client, headers, rec())
    assert statuses(push(db_client, headers, rec())) == ["duplicate"]
    body = pull(db_client, headers).json()
    assert [r["seq"] for r in body["records"]] == [1]


def test_a_later_edit_replaces_the_record_with_a_new_seq(db_client) -> None:
    headers, _ = signup(db_client)
    push(db_client, headers, rec(), rec(id="r2"))
    newer = rec(updated="2026-12-14T09:00:01.000Z", data={"kg": 62.5})
    assert statuses(push(db_client, headers, newer)) == ["stored"]
    body = pull(db_client, headers, cursor=2).json()
    [record] = body["records"]
    assert (record["id"], record["data"], record["seq"]) == ("r1", {"kg": 62.5}, 3)
    assert body["cursor"] == 3


def test_an_older_edit_is_stale_and_the_winner_stays(db_client) -> None:
    headers, _ = signup(db_client)
    push(db_client, headers, rec(updated="2026-12-14T09:00:05.000Z", data={"kg": 70}))
    older = rec(updated="2026-12-14T09:00:01.000Z", data={"kg": 50})
    assert statuses(push(db_client, headers, older)) == ["stale"]
    [record] = pull(db_client, headers).json()["records"]
    assert (record["data"], record["seq"]) == ({"kg": 70}, 1)


def test_a_tie_goes_to_the_larger_device_id(db_client) -> None:
    headers, _ = signup(db_client)
    push(db_client, headers, rec(device="dev-a", data={"by": "a"}))
    assert statuses(push(db_client, headers, rec(device="dev-b", data={"by": "b"}))) == ["stored"]
    assert statuses(push(db_client, headers, rec(device="dev-a", data={"by": "a"}))) == ["stale"]
    [record] = pull(db_client, headers).json()["records"]
    assert (record["deviceId"], record["data"]) == ("dev-b", {"by": "b"})


def test_a_start_and_a_finish_with_the_same_id_are_both_stored_and_pulled(db_client) -> None:
    headers, _ = signup(db_client)
    start = rec(id="s1", type="SessionStarted", data={"workoutId": "w"})
    finish = rec(id="s1", type="SessionFinished", data={"loggedSetCount": 3})
    assert statuses(push(db_client, headers, start, finish)) == ["stored", "stored"]
    records = pull(db_client, headers).json()["records"]
    assert [(r["type"], r["id"]) for r in records] == [
        ("SessionStarted", "s1"),
        ("SessionFinished", "s1"),
    ]


def test_a_second_finish_is_rejected_and_the_first_is_kept(db_client) -> None:
    headers, _ = signup(db_client)
    first = rec(id="s1", type="SessionFinished", data={"loggedSetCount": 3})
    push(db_client, headers, first)
    second = rec(
        id="s1",
        type="SessionFinished",
        updated="2026-12-14T10:00:00.000Z",
        device="dev-b",
        data={"loggedSetCount": 9},
    )
    assert statuses(push(db_client, headers, second)) == ["rejected"]
    # The very same finish again is only a duplicate.
    assert statuses(push(db_client, headers, first)) == ["duplicate"]
    [record] = pull(db_client, headers).json()["records"]
    assert record["data"] == {"loggedSetCount": 3}


def test_events_are_never_overwritten(db_client) -> None:
    headers, _ = signup(db_client)
    push(db_client, headers, rec(id="e1", type="GoalChange", data={"v": 1}))
    later = rec(id="e1", type="GoalChange", updated="2026-12-14T11:00:00.000Z", data={"v": 2})
    assert statuses(push(db_client, headers, later)) == ["rejected"]
    assert pull(db_client, headers).json()["records"][0]["data"] == {"v": 1}


def test_a_tombstone_is_stored_and_a_later_edit_replaces_it(db_client) -> None:
    headers, _ = signup(db_client)
    gone = rec(updated="2026-12-14T09:00:02.000Z", deleted="2026-12-14T09:00:02.000Z")
    push(db_client, headers, gone)
    [record] = pull(db_client, headers).json()["records"]
    assert record["deletedAt"] == "2026-12-14T09:00:02.000Z"
    back = rec(updated="2026-12-14T09:00:03.000Z", data={"kg": 61})
    assert statuses(push(db_client, headers, back)) == ["stored"]
    assert pull(db_client, headers).json()["records"][0]["deletedAt"] is None


def test_an_unknown_type_is_stored_like_an_editable(db_client) -> None:
    headers, _ = signup(db_client)
    assert statuses(push(db_client, headers, rec(type="FutureThing"))) == ["stored"]
    newer = rec(type="FutureThing", updated="2026-12-14T09:00:09.000Z")
    assert statuses(push(db_client, headers, newer)) == ["stored"]


def test_the_same_record_twice_in_one_batch(db_client) -> None:
    headers, _ = signup(db_client)
    response = push(
        db_client, headers, rec(), rec(updated="2026-12-14T09:00:01.000Z", data={"kg": 65})
    )
    assert statuses(response) == ["stored", "stored"]
    [record] = pull(db_client, headers).json()["records"]
    assert (record["data"], record["seq"]) == ({"kg": 65}, 2)


def test_users_never_see_each_others_records(db_client) -> None:
    alice, _ = signup(db_client)
    bob, _ = signup(db_client)
    push(db_client, alice, rec(data={"owner": "alice"}))
    assert statuses(push(db_client, bob, rec(data={"owner": "bob"}))) == ["stored"]
    assert [r["data"] for r in pull(db_client, alice).json()["records"]] == [{"owner": "alice"}]
    assert [r["data"] for r in pull(db_client, bob).json()["records"]] == [{"owner": "bob"}]
    assert pull(db_client, bob).json()["records"][0]["seq"] == 1


def test_the_user_comes_from_the_token_never_from_the_body(db_client) -> None:
    alice, alice_id = signup(db_client)
    _, bob_id = signup(db_client)
    forged = rec() | {"userId": bob_id}
    push(db_client, alice, forged)
    [record] = pull(db_client, alice).json()["records"]
    assert record["userId"] == alice_id


@pytest.mark.parametrize("path", ["/api/sync/push", "/api/sync/pull"])
def test_no_or_bad_token_is_unauthorized(db_client, path) -> None:
    def call(headers):
        if path.endswith("push"):
            return db_client.post(path, headers=headers, json={"records": []})
        return db_client.get(path, headers=headers)

    expired = jwt.encode(
        {
            "sub": "00000000-0000-0000-0000-000000000000",
            "exp": datetime.now(UTC) - timedelta(days=1),
        },
        TEST_SECRET,
        algorithm="HS256",
    )
    for headers in (
        {},
        {"Authorization": "Bearer nonsense"},
        {"Authorization": f"Bearer {expired}"},
        {"Authorization": "Basic abc"},
    ):
        response = call(headers)
        assert response.status_code == 401
        assert response.json()["error"]["code"] == "unauthorized"


def test_a_token_for_an_unknown_user_is_unauthorized(db_client) -> None:
    token = jwt.encode(
        {
            "sub": "01a273cf-722f-760d-a017-c9124ed76ad7",
            "exp": datetime.now(UTC) + timedelta(days=1),
        },
        TEST_SECRET,
        algorithm="HS256",
    )
    response = pull(db_client, {"Authorization": f"Bearer {token}"})
    assert response.status_code == 401


def test_pull_pages_through_the_changes_in_order(db_client) -> None:
    headers, _ = signup(db_client)
    push(db_client, headers, *[rec(id=f"r{i}") for i in range(5)])
    seen: list[str] = []
    cursor = 0
    while True:
        body = pull(db_client, headers, cursor=cursor, limit=2).json()
        seen += [r["id"] for r in body["records"]]
        cursor = body["cursor"]
        if not body["more"]:
            break
    assert seen == ["r0", "r1", "r2", "r3", "r4"]
    assert cursor == 5
    # Nothing new: the cursor stays.
    empty = pull(db_client, headers, cursor=5).json()
    assert (empty["records"], empty["cursor"], empty["more"]) == ([], 5, False)


def test_an_empty_push_is_fine(db_client) -> None:
    headers, _ = signup(db_client)
    response = push(db_client, headers)
    assert response.status_code == 200
    assert response.json() == {"results": []}


@pytest.mark.parametrize(
    "bad",
    [
        rec(updated="2026-12-14T09:00:00"),  # no time zone
        rec(type="not a type"),
        rec(type=""),
        rec(id=""),
        rec(device=""),
        rec(data={"blob": "x" * 100_001}),
    ],
)
def test_an_invalid_record_is_a_validation_error_and_nothing_is_stored(db_client, bad) -> None:
    headers, _ = signup(db_client)
    response = push(db_client, headers, rec(id="ok"), bad)
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"
    assert pull(db_client, headers).json()["records"] == []


def test_a_batch_over_the_limit_is_refused(db_client) -> None:
    headers, _ = signup(db_client)
    response = push(db_client, headers, *[rec(id=f"r{i}") for i in range(201)])
    assert response.status_code == 422


@pytest.mark.parametrize("cursor", [-1, "x"])
def test_a_bad_cursor_is_a_validation_error(db_client, cursor) -> None:
    headers, _ = signup(db_client)
    assert pull(db_client, headers, cursor=cursor).status_code == 422
