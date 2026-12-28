"""Blackbox frontdoor tests for 0.5–5.0 half-star ratings and Alembic 0009 (US-0146)."""

from __future__ import annotations

import asyncio
from pathlib import Path

import httpx
import pytest
from sqlalchemy import text

from alembic import command as alembic_command
from core.config import Settings
from core.database import create_engine_and_sessionmaker
from tests.conftest import make_alembic_config


@pytest.mark.asyncio
async def test_half_star_watch_log_edit_filter_and_validation(
    auth_client: httpx.AsyncClient,
    sam_headers: dict[str, str],
) -> None:
    created = await auth_client.post(
        "/api/v1/library/watches",
        json={
            "tmdb_id": 693134,
            "rating": 4.5,
            "watched_at": "2026-12-20T12:00:00Z",
        },
        headers=sam_headers,
    )
    assert created.status_code == 201
    entry = created.json()
    assert entry["current_rating"] == 4.5
    watch_id = entry["watches"][0]["id"]
    assert entry["watches"][0]["rating"] == 4.5

    # Exact & min_rating half-star feed filtering
    exact = await auth_client.get("/api/v1/library/watches?rating=4.5", headers=sam_headers)
    assert exact.status_code == 200
    assert exact.json()["total"] == 1

    min_filtered = await auth_client.get(
        "/api/v1/library/watches?min_rating=4.5", headers=sam_headers
    )
    assert min_filtered.status_code == 200
    assert min_filtered.json()["total"] == 1

    # Edit down to 0.5 stars
    edited = await auth_client.patch(
        f"/api/v1/library/watches/{watch_id}",
        json={"rating": 0.5},
        headers=sam_headers,
    )
    assert edited.status_code == 200
    assert edited.json()["current_rating"] == 0.5

    # Invalid step increments rejected with 422
    bad_post = await auth_client.post(
        "/api/v1/library/watches",
        json={"tmdb_id": 872585, "rating": 3.3, "watched_at": "2026-12-21T12:00:00Z"},
        headers=sam_headers,
    )
    assert bad_post.status_code == 422

    bad_filter = await auth_client.get("/api/v1/library/watches?rating=3.3", headers=sam_headers)
    assert bad_filter.status_code == 422


@pytest.mark.asyncio
async def test_alembic_0009_half_star_migration_preserves_existing_integers(tmp_path: Path) -> None:
    db_file = tmp_path / "half_star_mig.db"
    db_url = f"sqlite+aiosqlite:///{db_file}"
    cfg = make_alembic_config(db_url)

    await asyncio.to_thread(alembic_command.upgrade, cfg, "0008_watchlist_entries")
    engine, sessionmaker = create_engine_and_sessionmaker(
        Settings(app_env="test", database_url=db_url)
    )
    try:
        async with sessionmaker() as session:
            await session.execute(
                text(
                    "INSERT INTO movies "
                    "(id, tmdb_id, title, genre_ids, top_cast, created_at, updated_at) "
                    "VALUES ('m1', 693134, 'Dune: Part Two', '[]', '[]', "
                    "'2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')"
                )
            )
            await session.execute(
                text(
                    "INSERT INTO library_entries "
                    "(id, owner_id, movie_id, current_rating, watch_count, first_watched_at, "
                    "last_watched_at, is_favorite, tags, created_at, updated_at) "
                    "VALUES ('e1', 'usr_1', 'm1', 4, 1, '2026-01-01T00:00:00Z', "
                    "'2026-01-01T00:00:00Z', 0, '[]', "
                    "'2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')"
                )
            )
            await session.execute(
                text(
                    "INSERT INTO watch_events "
                    "(id, library_entry_id, owner_id, watched_at, rating, source, "
                    "would_not_rewatch, watched_with, created_at, updated_at) "
                    "VALUES ('w1', 'e1', 'usr_1', '2026-01-01T00:00:00Z', 4, 'manual', "
                    "0, '[]', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')"
                )
            )
            await session.commit()
    finally:
        await engine.dispose()

    await asyncio.to_thread(alembic_command.upgrade, cfg, "head")
    engine2, sessionmaker2 = create_engine_and_sessionmaker(
        Settings(app_env="test", database_url=db_url)
    )
    try:
        async with sessionmaker2() as session:
            rating = await session.scalar(
                text("SELECT current_rating FROM library_entries WHERE id = 'e1'")
            )
            assert rating == 4.0
    finally:
        await engine2.dispose()
