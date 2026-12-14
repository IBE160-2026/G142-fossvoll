import asyncio

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app import db, main
from app.config import Settings
from app.main import create_app


def set_revision(client: TestClient, *versions: str) -> None:
    async def write() -> None:
        async with client.app.state.engine.begin() as connection:
            await connection.execute(text("CREATE TABLE alembic_version (version_num TEXT)"))
            for version in versions:
                await connection.execute(
                    text("INSERT INTO alembic_version VALUES (:version)"), {"version": version}
                )

    asyncio.run(write())


def assert_unavailable(response) -> None:
    assert response.status_code == 503
    assert response.json() == {
        "error": {"code": "database_unavailable", "message": "The database cannot be reached."}
    }


def test_health_reports_the_database_and_its_revision(db_client: TestClient) -> None:
    set_revision(db_client, "abc123")
    response = db_client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "db": "ok", "revision": "abc123"}


def test_health_of_a_database_that_was_never_migrated(db_client: TestClient) -> None:
    response = db_client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "db": "ok", "revision": None}


@pytest.mark.parametrize(
    "url",
    [
        "sqlite+aiosqlite:////no/such/directory/app.db",
        "postgresql://someone:hunter2secret@127.0.0.1:1/reproute",
    ],
)
def test_health_without_a_database_is_503_and_logs_no_url(url: str, capsys) -> None:
    client = TestClient(create_app(Settings(app_env="test", database_url=url)))
    assert_unavailable(client.get("/api/health"))
    logged = capsys.readouterr().out
    assert "database unreachable" in logged
    for private in ("hunter2secret", "someone", "127.0.0.1", "/no/such/directory"):
        assert private not in logged


def test_health_does_not_wait_for_a_hung_database(monkeypatch, client: TestClient) -> None:
    async def never_answers(engine: object) -> None:
        await asyncio.sleep(30)

    monkeypatch.setattr(db, "database_revision", never_answers)
    monkeypatch.setattr(main, "HEALTH_DB_TIMEOUT_SECONDS", 0.05)
    assert_unavailable(client.get("/api/health"))


def test_a_slow_check_is_left_running_and_shared(monkeypatch) -> None:
    """Else a database that is slow to connect to would look unreachable for good."""
    started = []

    async def slow(engine: object) -> str:
        started.append(engine)
        await asyncio.sleep(0.1)
        return "abc123"

    async def ask() -> None:
        probe = db.DatabaseProbe(engine=None)
        for _ in range(2):
            with pytest.raises(TimeoutError):
                await probe.revision(0.01)
        assert await probe.revision(5) == "abc123"
        assert len(started) == 1
        assert await probe.revision(5) == "abc123"
        assert len(started) == 2

    monkeypatch.setattr(db, "database_revision", slow)
    asyncio.run(ask())


def test_a_check_that_hangs_is_given_up_and_a_new_one_started(monkeypatch) -> None:
    answers = iter([30.0, 0.0])

    async def check(engine: object) -> str:
        await asyncio.sleep(next(answers))
        return "abc123"

    async def ask() -> None:
        probe = db.DatabaseProbe(engine=None)
        with pytest.raises(TimeoutError):
            await probe.revision(5)
        assert await probe.revision(5) == "abc123"

    monkeypatch.setattr(db, "database_revision", check)
    monkeypatch.setattr(db, "PROBE_GIVE_UP_SECONDS", 0.05)
    asyncio.run(ask())


def test_unknown_api_path_uses_error_shape(client: TestClient) -> None:
    response = client.get("/api/nope")
    assert response.status_code == 404
    body = response.json()
    assert body["error"]["code"] == "not_found"
    assert isinstance(body["error"]["message"], str)
    assert body["error"]["message"]
    assert set(body) == {"error"}
    assert set(body["error"]) == {"code", "message"}


def test_wrong_method_uses_error_shape(client: TestClient) -> None:
    response = client.post("/api/health")
    assert response.status_code == 405
    assert response.json()["error"]["code"] == "method_not_allowed"
    assert "GET" in response.headers["allow"]


def test_unhandled_error_uses_error_shape() -> None:
    app = create_app(Settings(app_env="test"))

    @app.get("/api/boom")
    async def boom() -> None:
        raise RuntimeError("boom")

    client = TestClient(app, raise_server_exceptions=False)
    response = client.get("/api/boom")
    assert response.status_code == 500
    assert response.json()["error"]["code"] == "internal_error"
    assert set(response.json()["error"]) == {"code", "message"}
