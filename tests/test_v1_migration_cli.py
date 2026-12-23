"""Tests for sole-user v1 Neon export, manual resolution, and migration CLI."""

from __future__ import annotations

import asyncio
import sqlite3
from pathlib import Path

import httpx
import pytest
from identity_client.testing import LocalIssuer

from catalog.fake_adapter import FakeMovieMetadataAdapter
from composition.app import create_app
from core.config import Settings
from scripts.export_v1_ratings import export_v1_bundle
from scripts.migrate_v1_to_v2 import run_migration


def _seed_v1_sqlite(db_path: Path, *, include_manual: bool = False) -> str:
    with sqlite3.connect(db_path) as conn:
        conn.execute("CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT NOT NULL)")
        conn.execute(
            """
            CREATE TABLE movies (
                id TEXT PRIMARY KEY,
                tmdb_id INTEGER,
                title TEXT NOT NULL,
                year INTEGER,
                poster_url TEXT,
                genre_ids TEXT,
                runtime INTEGER,
                vote_average REAL,
                vote_count INTEGER,
                release_date TEXT,
                original_language TEXT
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE rankings (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                movie_id TEXT NOT NULL,
                rating INTEGER NOT NULL,
                rated_at TIMESTAMP NOT NULL
            )
            """
        )
        conn.execute("INSERT INTO users VALUES ('u1', 'sam@example.com')")
        conn.execute(
            "INSERT INTO movies VALUES "
            "('m1', 238, 'The Godfather', 1972, NULL, '[18, 80]', 175, 8.7, 20400, "
            "'1972-03-24', 'en')"
        )
        conn.execute(
            "INSERT INTO rankings VALUES ('r1', 'u1', 'm1', 5, '2024-01-15T18:00:00+00:00')"
        )
        if include_manual:
            conn.execute(
                "INSERT INTO movies VALUES "
                "('m2', NULL, 'Parasite', 2019, NULL, '[]', NULL, NULL, NULL, NULL, NULL)"
            )
            conn.execute(
                "INSERT INTO rankings VALUES ('r2', 'u1', 'm2', 5, '2024-02-01T18:00:00+00:00')"
            )
    return f"sqlite+aiosqlite:///{db_path}"


def test_export_auto_selects_sole_user_and_resolves_manual_movie(tmp_path: Path) -> None:
    v1_url = _seed_v1_sqlite(tmp_path / "v1.db", include_manual=True)
    bundle = asyncio.run(
        export_v1_bundle(database_url=v1_url, metadata_port=FakeMovieMetadataAdapter())
    )
    assert bundle["source_user"]["email"] == "sam@example.com"
    assert bundle["unresolved_manual_movies"] == []
    assert bundle["manifest"]["movie_count"] == 2
    assert bundle["manifest"]["ranking_count"] == 2


def test_export_flags_unresolved_manual_movie_when_strict(tmp_path: Path) -> None:
    v1_url = _seed_v1_sqlite(tmp_path / "v1_strict.db", include_manual=True)
    with pytest.raises(ValueError, match="manual v1 movie"):
        asyncio.run(export_v1_bundle(database_url=v1_url, strict=True))


def test_migrate_v1_to_v2_dry_run_and_apply_with_live_enrichment(
    tmp_path: Path, test_settings: Settings
) -> None:
    v1_url = _seed_v1_sqlite(tmp_path / "v1_apply.db", include_manual=False)
    issuer = LocalIssuer(
        issuer=test_settings.identity_issuer,
        audience=test_settings.identity_client_id,
    )
    app = create_app(test_settings, verifier=issuer.verifier())
    token = issuer.mint_token(sub="usr_sam_new")

    async def _run() -> None:
        dry = await run_migration(
            v1_database_url=v1_url,
            bundle_path=None,
            email=None,
            user_id=None,
            tmdb_api_key=None,
            v2_base_url="http://testserver",
            token=None,
            apply=False,
            skip_unresolved=False,
            save_bundle=None,
        )
        assert dry["mode"] == "dry_run"
        assert dry["bundle"]["manifest"]["ranking_count"] == 1

        applied = await run_migration(
            v1_database_url=v1_url,
            bundle_path=None,
            email=None,
            user_id=None,
            tmdb_api_key=None,
            v2_base_url="http://testserver",
            token=token,
            apply=True,
            skip_unresolved=False,
            save_bundle=None,
            transport=httpx.ASGITransport(app=app),
        )
        assert applied["import_result"]["watches_created"] == 1
        assert applied["import_result"]["movies_enriched_from_tmdb"] == 1
        assert applied["verify_result"]["ranking_count"] == 1

        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://testserver"
        ) as client:
            watches = (
                await client.get(
                    "/api/v1/library/watches", headers={"Authorization": f"Bearer {token}"}
                )
            ).json()
            movie_id = watches["items"][0]["movie_id"]
            detail = (
                await client.get(
                    f"/api/v1/library/movies/{movie_id}",
                    headers={"Authorization": f"Bearer {token}"},
                )
            ).json()
        assert detail["director"] == "Francis Ford Coppola"
        assert detail["budget"] == 6_000_000

    try:
        asyncio.run(_run())
    finally:
        asyncio.run(app.state.engine.dispose())


def test_migrate_v1_to_v2_direct_asgi_with_v2_database_url(tmp_path: Path) -> None:
    v1_url = _seed_v1_sqlite(tmp_path / "v1_direct.db", include_manual=False)
    v2_db = tmp_path / "v2_direct.db"
    v2_url = f"sqlite+aiosqlite:///{v2_db}"

    from alembic.config import Config

    from alembic import command

    cfg = Config("alembic.ini")
    cfg.set_main_option("sqlalchemy.url", v2_url)
    command.upgrade(cfg, "head")

    result = asyncio.run(
        run_migration(
            v1_database_url=v1_url,
            bundle_path=None,
            email=None,
            user_id=None,
            tmdb_api_key=None,
            v2_base_url="http://migration.local",
            v2_database_url=v2_url,
            owner_id="usr_direct",
            token=None,
            apply=True,
            skip_unresolved=False,
            save_bundle=None,
            summary_only=True,
        )
    )
    assert result["mode"] == "apply"
    assert "bundle" not in result
    assert result["import_result"]["watches_created"] == 1
    assert result["verify_result"]["ranking_count"] == 1
