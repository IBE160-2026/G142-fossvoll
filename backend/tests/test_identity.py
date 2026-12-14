import asyncio
import logging
import sqlite3
from datetime import UTC, datetime
from pathlib import Path

import jwt
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.db import Base
from app.main import create_app
from app.modules.identity import models as _models  # noqa: F401  (registers the table)

SECRET = "test-secret-with-at-least-thirty-two-characters"
EMAIL = "john@example.no"
PASSWORD = "correct horse battery"


@pytest.fixture
def db_path(tmp_path: Path) -> Path:
    return tmp_path / "identity.db"


@pytest.fixture
def client(db_path: Path):
    settings = Settings(
        app_env="test", jwt_secret=SECRET, database_url=f"sqlite+aiosqlite:///{db_path}"
    )
    app = create_app(settings)

    async def create_tables() -> None:
        async with app.state.engine.begin() as connection:
            await connection.run_sync(Base.metadata.create_all)

    asyncio.run(create_tables())
    with TestClient(app) as test_client:
        yield test_client


def register(client: TestClient, email: str = EMAIL, password: str = PASSWORD):
    return client.post("/api/identity/register", json={"email": email, "password": password})


def rows(db_path: Path) -> list[tuple[str, str]]:
    with sqlite3.connect(db_path) as connection:
        return connection.execute("select email, password_hash from users").fetchall()


def test_register_creates_the_account_and_returns_a_30_day_token(client, db_path) -> None:
    response = register(client, email="  John@Example.no ")
    assert response.status_code == 201
    body = response.json()
    assert body["user"]["email"] == "john@example.no"

    claims = jwt.decode(body["token"], SECRET, algorithms=["HS256"])
    assert claims["sub"] == body["user"]["id"]
    lifetime = datetime.fromtimestamp(claims["exp"], UTC) - datetime.fromtimestamp(
        claims["iat"], UTC
    )
    assert lifetime.days == 30

    [(email, password_hash)] = rows(db_path)
    assert email == "john@example.no"
    assert password_hash.startswith("$2")
    assert PASSWORD not in password_hash
    assert PASSWORD not in response.text


def test_the_token_is_signed_with_the_secret(client) -> None:
    token = register(client).json()["token"]
    with pytest.raises(jwt.InvalidSignatureError):
        jwt.decode(token, "another-secret-with-at-least-32-characters", algorithms=["HS256"])


@pytest.mark.parametrize("second", ["john@example.no", "JOHN@EXAMPLE.NO", " John@example.no "])
def test_a_duplicate_email_is_email_taken_in_any_letter_case(client, db_path, second) -> None:
    assert register(client).status_code == 201
    response = register(client, email=second, password="another password")
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "email_taken"
    assert len(rows(db_path)) == 1


@pytest.mark.parametrize(
    ("email", "password"),
    [
        ("john@", PASSWORD),
        ("john example.no", PASSWORD),
        ("john@example", PASSWORD),
        ("", PASSWORD),
        (EMAIL, "short"),
        (EMAIL, "1234567"),
        (EMAIL, "a" * 73),
        (EMAIL, "æ" * 37),  # 74 bytes
    ],
)
def test_invalid_input_is_a_validation_error(client, db_path, email, password) -> None:
    response = register(client, email=email, password=password)
    assert response.status_code == 422
    assert response.json() == {
        "error": {"code": "validation_error", "message": "The request is not valid."}
    }
    assert password not in response.text or password == ""
    assert rows(db_path) == []


def test_missing_fields_are_a_validation_error(client) -> None:
    response = client.post("/api/identity/register", json={"email": EMAIL})
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"


def test_the_longest_password_bcrypt_keeps_is_accepted(client) -> None:
    assert register(client, password="a" * 72).status_code == 201


def test_logs_never_contain_the_password_token_or_email(client, caplog) -> None:
    # At the level the app runs at (INFO). The SQLite test driver logs bound values at DEBUG;
    # production uses asyncpg, which does not.
    caplog.set_level(logging.INFO)
    body = register(client).json()
    register(client, password="x" * 12)  # email_taken
    register(client, email="bad", password="y" * 12)  # validation error
    logged = " ".join(f"{record.getMessage()} {vars(record)}" for record in caplog.records)
    for secret in (PASSWORD, "x" * 12, "y" * 12, body["token"], EMAIL):
        assert secret not in logged
