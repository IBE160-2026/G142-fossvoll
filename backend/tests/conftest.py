import asyncio
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.db import Base
from app.main import create_app
from app.modules.identity import models as _identity_models  # noqa: F401
from app.modules.push import models as _push_models  # noqa: F401
from app.modules.sync import models as _sync_models  # noqa: F401

TEST_SECRET = "test-secret-with-at-least-thirty-two-characters"


@pytest.fixture
def client() -> TestClient:
    return TestClient(create_app(Settings(app_env="test")))


@pytest.fixture
def db_client(tmp_path: Path):
    """An app on a throwaway SQLite database with every table, for module tests."""
    url = f"sqlite+aiosqlite:///{tmp_path}/app.db"
    app = create_app(Settings(app_env="test", jwt_secret=TEST_SECRET, database_url=url))

    async def create_tables() -> None:
        async with app.state.engine.begin() as connection:
            await connection.run_sync(Base.metadata.create_all)

    asyncio.run(create_tables())
    with TestClient(app) as test_client:
        yield test_client
