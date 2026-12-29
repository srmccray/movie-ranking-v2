"""Alembic migration round-trip and revision ID invariants."""

from __future__ import annotations

import os
import sqlite3
from pathlib import Path

from alembic.script import ScriptDirectory

from alembic import command as alembic_command
from tests.conftest import make_alembic_config

MAX_REVISION_ID_LEN = 32


def test_alembic_single_head_and_revision_id_limits() -> None:
    cfg = make_alembic_config("sqlite+aiosqlite:///:memory:")
    script_dir = ScriptDirectory.from_config(cfg)
    heads = script_dir.get_heads()
    assert len(heads) == 1
    revisions = list(script_dir.walk_revisions())
    assert revisions
    for rev in revisions:
        assert 1 <= len(rev.revision) <= MAX_REVISION_ID_LEN
        assert callable(getattr(rev.module, "upgrade", None))
        assert callable(getattr(rev.module, "downgrade", None))


def test_alembic_upgrade_downgrade_upgrade_round_trip(tmp_path: Path) -> None:
    pg_url = os.environ.get("TEST_DATABASE_URL", "").strip()
    if pg_url:
        cfg = make_alembic_config(pg_url)
        alembic_command.upgrade(cfg, "head")
        alembic_command.downgrade(cfg, "base")
        alembic_command.upgrade(cfg, "head")
        return

    db_path = tmp_path / "roundtrip.db"
    cfg = make_alembic_config(f"sqlite+aiosqlite:///{db_path}")
    alembic_command.upgrade(cfg, "head")
    with sqlite3.connect(db_path) as conn:
        tables = {r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        movie_cols = {r[1] for r in conn.execute("PRAGMA table_info(movies)")}
    assert "processed_webhook_events" in tables
    assert "watchlist_entries" in tables
    expected_cols = {
        "vote_count",
        "overview",
        "director",
        "top_cast",
        "imdb_id",
        "budget",
        "revenue",
    }
    assert expected_cols <= movie_cols

    alembic_command.downgrade(cfg, "base")
    with sqlite3.connect(db_path) as conn:
        tables = {r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
    assert "processed_webhook_events" not in tables

    alembic_command.upgrade(cfg, "head")
    with sqlite3.connect(db_path) as conn:
        tables = {r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
    assert "processed_webhook_events" in tables
    assert "watchlist_entries" in tables


def test_alembic_0005_normalizes_legacy_watch_formats(tmp_path: Path) -> None:
    db_path = tmp_path / "formats.db"
    cfg = make_alembic_config(f"sqlite+aiosqlite:///{db_path}")
    alembic_command.upgrade(cfg, "0004_watch_enrichment")
    ts = "2026-01-01T12:00:00Z"
    with sqlite3.connect(db_path) as conn:
        conn.execute(
            "INSERT INTO movies (id, tmdb_id, title, genre_ids, top_cast, created_at, updated_at) "
            "VALUES ('m1', 1, 'Dune', '[]', '[]', ?, ?)",
            (ts, ts),
        )
        conn.execute(
            "INSERT INTO library_entries "
            "(id, owner_id, movie_id, watch_count, current_rating, "
            "first_watched_at, last_watched_at, created_at, updated_at) "
            "VALUES ('e1', 'u1', 'm1', 3, 5, ?, ?, ?, ?)",
            (ts, ts, ts, ts),
        )
        for wid, fmt in (("w1", "imax"), ("w2", "streaming"), ("w3", "airplane")):
            conn.execute(
                "INSERT INTO watch_events "
                "(id, library_entry_id, owner_id, watched_at, rating, source, watch_format, "
                "created_at, updated_at) VALUES (?, 'e1', 'u1', ?, 5, 'manual', ?, ?, ?)",
                (wid, ts, fmt, ts, ts),
            )
        conn.commit()

    alembic_command.upgrade(cfg, "head")
    with sqlite3.connect(db_path) as conn:
        rows = dict(conn.execute("SELECT id, watch_format FROM watch_events").fetchall())
    assert rows == {"w1": "theater", "w2": "home", "w3": "airplane"}


def test_alembic_env_registers_all_orm_tables() -> None:
    import importlib.util

    from alembic.config import Config

    from core.database import Base

    spec = importlib.util.spec_from_file_location(
        "alembic_env_check", Path(__file__).resolve().parent.parent / "alembic" / "env.py"
    )
    assert spec is not None and spec.loader is not None
    # Import ORM modules as alembic/env.py does and confirm Base.metadata is complete.
    import catalog.models  # noqa: F401
    import composition.webhooks  # noqa: F401
    import library.rankings.models  # noqa: F401
    import library.watches.models  # noqa: F401
    import library.watchlist.models  # noqa: F401

    assert {
        "processed_webhook_events",
        "movies",
        "library_entries",
        "watch_events",
        "watchlist_entries",
        "movie_ranks",
        "movie_duels",
    } <= set(Base.metadata.tables)
    env_text = (Path(__file__).resolve().parent.parent / "alembic" / "env.py").read_text(
        encoding="utf-8"
    )
    assert "catalog.models" in env_text
    assert "composition.webhooks" in env_text
    assert "library.watches.models" in env_text
    assert "library.rankings.models" in env_text
    assert "library.watchlist.models" in env_text
    _ = Config


def test_sqlite_engine_enforces_foreign_keys_and_0007_constraints(tmp_path: Path) -> None:
    import asyncio
    from datetime import UTC, datetime

    from sqlalchemy import text
    from sqlalchemy.exc import IntegrityError

    from catalog.domain import CatalogMovie
    from catalog.models import upsert_from_catalog
    from core.config import Settings
    from core.database import create_engine_and_sessionmaker

    db_path = tmp_path / "constraints.db"
    cfg = make_alembic_config(f"sqlite+aiosqlite:///{db_path}")
    alembic_command.upgrade(cfg, "head")

    with sqlite3.connect(db_path) as conn:
        indexes = {r[1] for r in conn.execute("PRAGMA index_list(watch_events)").fetchall()}
        assert "ix_watch_events_owner_watched_id" in indexes
        assert "ix_watch_events_owner_external_key" in indexes

    async def _verify() -> None:
        settings = Settings(app_env="test", database_url=f"sqlite+aiosqlite:///{db_path}")
        engine, session_factory = create_engine_and_sessionmaker(settings)
        try:
            async with session_factory() as session:
                fk_state = await session.scalar(text("PRAGMA foreign_keys"))
                assert fk_state == 1

                now = datetime.now(UTC)
                with __import__("pytest").raises(IntegrityError):
                    await session.execute(
                        text(
                            "INSERT INTO library_entries "
                            "(id, owner_id, movie_id, current_rating, watch_count, "
                            "first_watched_at, last_watched_at, is_favorite, tags, "
                            "created_at, updated_at) "
                            "VALUES ('e_bad', 'u1', 'missing_movie', 5, 1, :ts, :ts, 0, '[]', "
                            ":ts, :ts)"
                        ),
                        {"ts": now.isoformat()},
                    )
                await session.rollback()

                movie = await upsert_from_catalog(
                    session, CatalogMovie(tmdb_id=555555, title="Arrival", year=2016)
                )
                await session.commit()
                # Verify idempotent upsert even when movie already exists.
                merged = await upsert_from_catalog(
                    session,
                    CatalogMovie(
                        tmdb_id=555555,
                        title="Arrival",
                        year=2016,
                        director="Denis Villeneuve",
                    ),
                )
                assert merged.id == movie.id
                assert merged.director == "Denis Villeneuve"
        finally:
            await engine.dispose()

    asyncio.run(_verify())
