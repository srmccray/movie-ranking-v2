"""Shared blackbox test fixtures supporting SQLite and PostgreSQL 16."""

from __future__ import annotations

import asyncio
import os
from collections.abc import AsyncIterator
from pathlib import Path

import httpx
import pytest
from alembic.config import Config as AlembicConfig
from sqlalchemy import String, Text, event, inspect, text
from sqlalchemy.orm import Session

from alembic import command as alembic_command
from composition.app import create_app
from core.config import Settings
from core.database import create_engine_and_sessionmaker

REPO_ROOT = Path(__file__).resolve().parent.parent


def _enforce_string_lengths(session: Session, _flush_context: object, _instances: object) -> None:
    """Reject String(N) overflows during SQLite test flushes to mirror PostgreSQL VARCHAR(N)."""
    for obj in tuple(session.new) + tuple(session.dirty):
        mapper = inspect(type(obj))
        for prop in mapper.column_attrs:
            col = prop.columns[0]
            if isinstance(col.type, String) and not isinstance(col.type, Text) and col.type.length:
                val = getattr(obj, prop.key, None)
                if isinstance(val, str) and len(val) > col.type.length:
                    raise ValueError(
                        f"Column {col.table.name}.{col.name} length {len(val)} "
                        f"exceeds VARCHAR({col.type.length})"
                    )


event.listen(Session, "before_flush", _enforce_string_lengths)


def make_alembic_config(db_url: str) -> AlembicConfig:
    """Create an Alembic Config bound to db_url."""
    cfg = AlembicConfig(str(REPO_ROOT / "alembic.ini"))
    cfg.set_main_option("script_location", str(REPO_ROOT / "alembic"))
    cfg.set_main_option("sqlalchemy.url", db_url)
    return cfg


async def _reset_postgres_schema(db_url: str) -> None:
    settings = Settings(app_env="test", database_url=db_url)
    engine, _ = create_engine_and_sessionmaker(settings)
    async with engine.begin() as conn:
        await conn.execute(text("DROP SCHEMA IF EXISTS public CASCADE"))
        await conn.execute(text("CREATE SCHEMA public"))
    await engine.dispose()


@pytest.fixture
async def db_url(tmp_path: Path) -> AsyncIterator[str]:
    """Provide an isolated database URL (Postgres 16 when TEST_DATABASE_URL is set)."""
    pg_url = os.environ.get("TEST_DATABASE_URL", "").strip()
    if pg_url:
        await _reset_postgres_schema(pg_url)
        await asyncio.to_thread(alembic_command.upgrade, make_alembic_config(pg_url), "head")
        yield pg_url
        await _reset_postgres_schema(pg_url)
        return

    sqlite_path = tmp_path / "blackbox.db"
    url = f"sqlite+aiosqlite:///{sqlite_path}"
    await asyncio.to_thread(alembic_command.upgrade, make_alembic_config(url), "head")
    yield url


@pytest.fixture
def test_settings(db_url: str) -> Settings:
    """Provide test Settings bound to the isolated database."""
    return Settings(
        app_env="test",
        database_url=db_url,
        identity_issuer="https://id.offline.test",
        identity_client_id="movie-ranking-web",
        tmdb_mode="fake",
    )


@pytest.fixture
async def client(test_settings: Settings) -> AsyncIterator[httpx.AsyncClient]:
    """Provide an async HTTPX client wired to the FastAPI frontdoor."""
    app = create_app(test_settings)
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as async_client:
        yield async_client
    await app.state.engine.dispose()
