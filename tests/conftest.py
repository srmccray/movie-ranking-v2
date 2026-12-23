"""Shared blackbox test fixtures supporting SQLite and PostgreSQL 16."""

from __future__ import annotations

import asyncio
import os
from collections.abc import AsyncIterator, Coroutine, Iterator
from contextlib import AsyncExitStack, asynccontextmanager
from pathlib import Path
from typing import Any, TypeVar

import httpx
import pytest
from alembic.config import Config as AlembicConfig
from identity_client.testing import LocalIssuer
from sqlalchemy import String, Text, event, inspect, text
from sqlalchemy.orm import Session

from alembic import command as alembic_command
from composition.app import create_app
from core.config import Settings
from core.database import create_engine_and_sessionmaker

REPO_ROOT = Path(__file__).resolve().parent.parent
_T = TypeVar("_T")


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
    try:
        async with engine.begin() as conn:
            await conn.execute(text("DROP SCHEMA IF EXISTS public CASCADE"))
            await conn.execute(text("CREATE SCHEMA public"))
    finally:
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
def issuer(test_settings: Settings) -> LocalIssuer:
    """Provide a shared offline EdDSA LocalIssuer matching test_settings."""
    return LocalIssuer(
        issuer=test_settings.identity_issuer,
        audience=test_settings.identity_client_id,
    )


def auth_headers_for(issuer: LocalIssuer, sub: str = "usr_sam") -> dict[str, str]:
    """Mint Bearer authorization headers for the given owner subject."""
    return {"Authorization": f"Bearer {issuer.mint_token(sub=sub)}"}


@pytest.fixture
def sam_headers(issuer: LocalIssuer) -> dict[str, str]:
    """Default Bearer headers for primary test owner Sam."""
    return auth_headers_for(issuer, "usr_sam")


@pytest.fixture
def bob_headers(issuer: LocalIssuer) -> dict[str, str]:
    """Bearer headers for secondary test owner Bob."""
    return auth_headers_for(issuer, "usr_bob")


@asynccontextmanager
async def open_auth_client(
    test_settings: Settings,
    issuer: LocalIssuer,
    *,
    follow_redirects: bool = True,
    **app_kwargs: Any,
) -> AsyncIterator[tuple[Any, httpx.AsyncClient]]:
    """Create a FastAPI app + HTTPX AsyncClient and guarantee engine disposal."""
    app = create_app(test_settings, verifier=issuer.verifier(), **app_kwargs)
    transport = httpx.ASGITransport(app=app)
    try:
        async with httpx.AsyncClient(
            transport=transport,
            base_url="http://testserver",
            follow_redirects=follow_redirects,
        ) as async_client:
            yield app, async_client
    finally:
        await app.state.engine.dispose()


@pytest.fixture
async def client(test_settings: Settings) -> AsyncIterator[httpx.AsyncClient]:
    """Provide an async HTTPX client wired to the FastAPI frontdoor."""
    app = create_app(test_settings)
    transport = httpx.ASGITransport(app=app)
    try:
        async with httpx.AsyncClient(
            transport=transport, base_url="http://testserver"
        ) as async_client:
            yield async_client
    finally:
        await app.state.engine.dispose()


@pytest.fixture
async def auth_client(
    test_settings: Settings, issuer: LocalIssuer
) -> AsyncIterator[httpx.AsyncClient]:
    """Provide an authenticated-ready HTTPX AsyncClient with guaranteed engine disposal."""
    async with open_auth_client(test_settings, issuer) as (_app, async_client):
        yield async_client


class SyncBddHarness:
    """Python 3.13+ asyncio.Runner wrapper for synchronous pytest-bdd step functions."""

    def __init__(self, runner: asyncio.Runner) -> None:
        self._runner = runner

    def run(self, coro: Coroutine[Any, Any, _T]) -> _T:
        """Execute an async coroutine on the scenario's dedicated event loop."""
        return self._runner.run(coro)


@pytest.fixture
def bdd_runner() -> Iterator[SyncBddHarness]:
    """Provide a dedicated Python 3.13+ asyncio.Runner for synchronous BDD steps."""
    with asyncio.Runner() as runner:
        yield SyncBddHarness(runner)


@pytest.fixture
def bdd_auth_ctx(
    test_settings: Settings,
    issuer: LocalIssuer,
    sam_headers: dict[str, str],
    bob_headers: dict[str, str],
    bdd_runner: SyncBddHarness,
) -> Iterator[dict[str, Any]]:
    """Synchronous BDD context holding an AsyncClient bound to bdd_runner."""
    stack = AsyncExitStack()
    app, async_client = bdd_runner.run(
        stack.enter_async_context(open_auth_client(test_settings, issuer))
    )
    try:
        yield {
            "app": app,
            "client": async_client,
            "issuer": issuer,
            "settings": test_settings,
            "headers": sam_headers,
            "sam_headers": sam_headers,
            "bob_headers": bob_headers,
            "run": bdd_runner.run,
        }
    finally:
        bdd_runner.run(stack.aclose())
