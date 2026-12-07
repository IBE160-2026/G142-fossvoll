import json
import os
import subprocess
import sys
from pathlib import Path

import pytest

from app.config import (
    DEV_JWT_SECRET,
    ConfigError,
    Settings,
    check_production_settings,
)
from app.main import create_app

BACKEND_DIR = Path(__file__).resolve().parent.parent
STRONG_SECRET = "s" * 48
PROD_DATABASE_URL = "postgresql://user:pass@db.example.com:5432/reproute"


def test_local_starts_with_dev_default(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("APP_ENV", raising=False)
    monkeypatch.delenv("JWT_SECRET", raising=False)
    settings = Settings()
    assert settings.app_env == "local"
    assert settings.jwt_secret == DEV_JWT_SECRET
    check_production_settings(settings)
    create_app(settings)


@pytest.mark.parametrize(
    "secret",
    [DEV_JWT_SECRET, "too-short-secret", ""],
    ids=["default", "short", "empty"],
)
def test_production_rejects_weak_secret(secret: str) -> None:
    with pytest.raises(ConfigError):
        create_app(
            Settings(app_env="production", jwt_secret=secret, database_url=PROD_DATABASE_URL)
        )


def test_production_rejects_missing_secret(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.delenv("JWT_SECRET", raising=False)
    monkeypatch.setenv("DATABASE_URL", PROD_DATABASE_URL)
    with pytest.raises(ConfigError, match="JWT_SECRET"):
        check_production_settings(Settings())


def test_production_accepts_strong_secret() -> None:
    create_app(
        Settings(app_env="production", jwt_secret=STRONG_SECRET, database_url=PROD_DATABASE_URL)
    )


def test_production_rejects_dev_database_url() -> None:
    with pytest.raises(ConfigError, match="DATABASE_URL"):
        check_production_settings(Settings(app_env="production", jwt_secret=STRONG_SECRET))


def test_async_database_url_adds_driver() -> None:
    settings = Settings(database_url="postgresql://u:p@host:5432/db")
    assert settings.async_database_url == "postgresql+asyncpg://u:p@host:5432/db"


def _import_app(env: dict[str, str]) -> subprocess.CompletedProcess[str]:
    base = {k: v for k, v in os.environ.items() if k not in {"APP_ENV", "JWT_SECRET"}}
    return subprocess.run(
        [sys.executable, "-c", "import app.main"],
        cwd=BACKEND_DIR,
        env={**base, "DATABASE_URL": PROD_DATABASE_URL, **env},
        capture_output=True,
        text=True,
        timeout=60,
    )


@pytest.mark.parametrize(
    "env",
    [
        {"APP_ENV": "production"},
        {"APP_ENV": "production", "JWT_SECRET": DEV_JWT_SECRET},
        {"APP_ENV": "production", "JWT_SECRET": "short-but-secret-value"},
    ],
    ids=["missing", "default", "short"],
)
def test_production_process_exits_with_one_json_error_line(env: dict[str, str]) -> None:
    result = _import_app(env)
    assert result.returncode == 1
    lines = [line for line in result.stdout.splitlines() if line.strip()]
    assert len(lines) == 1, result.stdout + result.stderr
    entry = json.loads(lines[0])
    assert entry["level"] == "error"
    assert "JWT_SECRET" in entry["reason"]
    assert result.stderr == ""
    if secret := env.get("JWT_SECRET"):
        assert secret not in result.stdout
