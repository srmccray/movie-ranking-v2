"""Frontdoor tests for TASK-0168: read-only steady-state ranking GETs & v1-migration gate."""

from __future__ import annotations

import httpx
import pytest
from identity_client.testing import LocalIssuer
from sqlalchemy import event

from composition.app import create_app
from core.config import Settings
from tests.conftest import open_auth_client


@pytest.mark.asyncio
async def test_v1_migration_route_disabled_by_default_in_production(
    db_url: str,
    issuer: LocalIssuer,
) -> None:
    prod_settings = Settings(
        app_env="production",
        database_url=db_url,
        identity_issuer="https://auth.example.com",
        identity_client_id="movie-ranking-web",
        public_base_url="https://movies.example.com",
        bff_state_signing_key="test-prod-bff-signing-key-32-chars",
        tmdb_mode="fake",
    )
    assert prod_settings.enable_v1_migration is False

    app = create_app(prod_settings, verifier=issuer.verifier())
    try:
        openapi_paths = app.openapi()["paths"]
        assert "/api/v1/imports/v1-migration" not in openapi_paths
        assert "/api/v1/imports/v1-migration/verify" not in openapi_paths
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="https://movies.example.com"
        ) as client:
            resp = await client.post("/api/v1/imports/v1-migration", json={})
            assert resp.status_code == 404
    finally:
        await app.state.engine.dispose()


@pytest.mark.asyncio
async def test_v1_migration_route_mounts_when_explicitly_enabled_in_production(
    db_url: str,
    issuer: LocalIssuer,
    sam_headers: dict[str, str],
) -> None:
    prod_settings = Settings(
        app_env="production",
        enable_v1_migration=True,
        database_url=db_url,
        identity_issuer="https://auth.example.com",
        identity_client_id="movie-ranking-web",
        public_base_url="https://movies.example.com",
        bff_state_signing_key="test-prod-bff-signing-key-32-chars",
        tmdb_mode="fake",
    )
    async with open_auth_client(prod_settings, issuer) as (_app, client):
        resp = await client.post("/api/v1/imports/v1-migration", headers=sam_headers, json={})
        assert resp.status_code != 404


@pytest.mark.asyncio
async def test_steady_state_ranking_gets_perform_zero_commits(
    test_settings: Settings,
    issuer: LocalIssuer,
    sam_headers: dict[str, str],
) -> None:
    async with open_auth_client(test_settings, issuer) as (app, client):
        for tmdb_id in (693134, 329865):
            res = await client.post(
                "/api/v1/library/watches",
                headers=sam_headers,
                json={"tmdb_id": tmdb_id, "rating": 4.5},
            )
            assert res.status_code == 201

        commits = 0

        def _on_commit(_conn: object) -> None:
            nonlocal commits
            commits += 1

        event.listen(app.state.engine.sync_engine, "commit", _on_commit)
        try:
            first = await client.get("/api/v1/library/rankings", headers=sam_headers)
            assert first.status_code == 200
            assert first.json()["total_ranked"] == 2
            assert commits == 1

            commits = 0
            second = await client.get("/api/v1/library/rankings", headers=sam_headers)
            assert second.status_code == 200
            assert second.json()["total_ranked"] == 2
            assert commits == 0

            duel = await client.get("/api/v1/library/rankings/next-duel", headers=sam_headers)
            assert duel.status_code == 200
            assert duel.json()["pair"] is not None
            assert commits == 0
        finally:
            event.remove(app.state.engine.sync_engine, "commit", _on_commit)
