"""Blackbox frontdoor tests for standout_aspects and has_exact_date (US-0150, US-0160)."""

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
async def test_rich_watch_context_crud_bulk_vocabulary_and_filters(
    auth_client: httpx.AsyncClient,
    sam_headers: dict[str, str],
) -> None:
    # 1. Invalid standout_aspect rejected with 422
    bad_aspect = await auth_client.post(
        "/api/v1/library/watches",
        json={
            "tmdb_id": 693134,
            "rating": 4.5,
            "watched_at": "2026-12-20T12:00:00Z",
            "standout_aspects": ["cinematography-typo"],
        },
        headers=sam_headers,
    )
    assert bad_aspect.status_code == 422

    # 2. Log dated theatrical watch with canonicalized standout_aspects
    c1 = await auth_client.post(
        "/api/v1/library/watches",
        json={
            "tmdb_id": 693134,
            "rating": 4.5,
            "watched_at": "2026-12-20T12:00:00Z",
            "watch_format": "theater",
            "standout_aspects": ["score", "visuals", "visuals"],
            "has_exact_date": True,
        },
        headers=sam_headers,
    )
    assert c1.status_code == 201
    w1 = c1.json()["watches"][0]
    assert "watch_platform" not in w1
    assert w1["standout_aspects"] == ["visuals", "score"]
    assert w1["has_exact_date"] is True

    # 3. Log undated backfill
    c2 = await auth_client.post(
        "/api/v1/library/watches",
        json={
            "tmdb_id": 872585,
            "rating": 4.0,
            "watched_at": "2020-01-01T12:00:00Z",
            "watch_format": "home",
            "standout_aspects": ["direction", "acting"],
            "has_exact_date": False,
        },
        headers=sam_headers,
    )
    assert c2.status_code == 201
    w2 = c2.json()["watches"][0]
    assert w2["has_exact_date"] is False

    # 4. Vocabulary does not expose removed watch_platforms field
    vocab = await auth_client.get("/api/v1/library/vocabulary", headers=sam_headers)
    assert vocab.status_code == 200
    assert "watch_platforms" not in vocab.json()

    # 5. Feed filters: standout_aspect, has_exact_date
    by_aspect = await auth_client.get(
        "/api/v1/library/watches?standout_aspect=score", headers=sam_headers
    )
    assert by_aspect.status_code == 200
    assert by_aspect.json()["total"] == 1
    assert by_aspect.json()["items"][0]["watch_id"] == w1["id"]

    undated = await auth_client.get(
        "/api/v1/library/watches?has_exact_date=false", headers=sam_headers
    )
    assert undated.status_code == 200
    assert undated.json()["total"] == 1
    assert undated.json()["items"][0]["watch_id"] == w2["id"]

    # 6. Patch individual watch and bulk-patch both watches
    patched = await auth_client.patch(
        f"/api/v1/library/watches/{w1['id']}",
        json={"standout_aspects": ["ending"]},
        headers=sam_headers,
    )
    assert patched.status_code == 200
    pw1 = patched.json()["watches"][0]
    assert pw1["standout_aspects"] == ["ending"]

    bulk = await auth_client.patch(
        "/api/v1/library/watches/bulk",
        json={"watch_ids": [w1["id"], w2["id"]], "add_standout_aspects": ["vibe"]},
        headers=sam_headers,
    )
    assert bulk.status_code == 200
    assert bulk.json()["updated_count"] == 2


@pytest.mark.asyncio
async def test_alembic_0012_drops_watch_platform_and_preserves_rich_context(
    tmp_path: Path,
) -> None:
    db_file = tmp_path / "rich_ctx_mig.db"
    db_url = f"sqlite+aiosqlite:///{db_file}"
    cfg = make_alembic_config(db_url)

    await asyncio.to_thread(alembic_command.upgrade, cfg, "0009_half_star_ratings")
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
                    "VALUES ('e1', 'usr_1', 'm1', 4.5, 1, '2026-01-01T00:00:00Z', "
                    "'2026-01-01T00:00:00Z', 0, '[]', "
                    "'2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')"
                )
            )
            await session.execute(
                text(
                    "INSERT INTO watch_events "
                    "(id, library_entry_id, owner_id, watched_at, rating, source, "
                    "would_not_rewatch, watched_with, created_at, updated_at) "
                    "VALUES ('w1', 'e1', 'usr_1', '2026-01-01T00:00:00Z', 4.5, 'manual', "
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
            cols = [
                r[1]
                for r in (await session.execute(text("PRAGMA table_info(watch_events)"))).fetchall()
            ]
            assert "watch_platform" not in cols
            row = (
                await session.execute(
                    text(
                        "SELECT standout_aspects, has_exact_date FROM watch_events WHERE id = 'w1'"
                    )
                )
            ).one()
            assert row[0] == "[]"
            assert bool(row[1]) is True
    finally:
        await engine2.dispose()
