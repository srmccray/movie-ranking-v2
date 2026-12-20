"""BDD frontdoor tests for v1 migration with live TMDB enrichment (US-0007, US-0017)."""

from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator
from datetime import UTC, datetime

import httpx
import pytest
from identity_client.testing import LocalIssuer
from pytest_bdd import given, scenarios, then, when

from composition.app import create_app
from core.config import Settings
from imports.domain import V1RankingRecord, compute_v1_checksum

scenarios("features/imports_migration.feature")


@pytest.fixture
async def imp_ctx(test_settings: Settings) -> AsyncIterator[dict[str, object]]:
    issuer = LocalIssuer(
        issuer=test_settings.identity_issuer,
        audience=test_settings.identity_client_id,
    )
    app = create_app(test_settings, verifier=issuer.verifier())
    token = issuer.mint_token(sub="usr_sam")
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    ) as client:
        yield {"client": client, "headers": {"Authorization": f"Bearer {token}"}}
    await app.state.engine.dispose()


@given(
    "a valid versioned v1 export bundle of 2 movies and 2 rankings",
    target_fixture="v1_ctx",
)
def given_v1_bundle(imp_ctx: dict[str, object]) -> dict[str, object]:
    r1 = V1RankingRecord(tmdb_id=238, rating=5, rated_at=datetime(2024, 1, 15, 18, 0, tzinfo=UTC))
    r2 = V1RankingRecord(tmdb_id=603, rating=4, rated_at=datetime(2024, 2, 20, 20, 0, tzinfo=UTC))
    checksum = compute_v1_checksum([r1, r2])
    imp_ctx["checksum"] = checksum
    imp_ctx["bundle"] = {
        "manifest": {
            "version": "1.0",
            "movie_count": 2,
            "ranking_count": 2,
            "sha256_checksum": checksum,
        },
        "movies": [
            {"tmdb_id": 238, "title": "The Godfather", "year": 1972, "genre_ids": [18, 80]},
            {"tmdb_id": 603, "title": "The Matrix", "year": 1999, "genre_ids": [28, 878]},
        ],
        "rankings": [
            {"tmdb_id": 238, "rating": 5, "rated_at": r1.rated_at.isoformat()},
            {"tmdb_id": 603, "rating": 4, "rated_at": r2.rated_at.isoformat()},
        ],
    }
    return imp_ctx


@when("Sam submits the bundle twice to POST /api/v1/imports/v1-migration")
def when_submit_v1_twice(v1_ctx: dict[str, object]) -> None:
    client = v1_ctx["client"]
    headers = v1_ctx["headers"]
    bundle = v1_ctx["bundle"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(headers, dict)
    loop = asyncio.get_event_loop()
    v1_ctx["res1"] = loop.run_until_complete(
        client.post("/api/v1/imports/v1-migration", json=bundle, headers=headers)
    ).json()
    v1_ctx["res2"] = loop.run_until_complete(
        client.post("/api/v1/imports/v1-migration", json=bundle, headers=headers)
    ).json()


@then(
    "the first import creates 2 watches, enriches 2 movies from TMDB, "
    "and the second skips 2 duplicates"
)
def then_v1_idempotent(v1_ctx: dict[str, object]) -> None:
    res1 = v1_ctx["res1"]
    res2 = v1_ctx["res2"]
    assert isinstance(res1, dict) and isinstance(res2, dict)
    assert res1["watches_created"] == 2 and res1["duplicates_skipped"] == 0
    assert res1["movies_enriched_from_tmdb"] == 2
    assert res2["watches_created"] == 0 and res2["duplicates_skipped"] == 2


@then("GET /api/v1/imports/v1-migration/verify matches the export manifest counts and checksum")
def then_verify_parity(v1_ctx: dict[str, object]) -> None:
    client = v1_ctx["client"]
    headers = v1_ctx["headers"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(headers, dict)
    verify = (
        asyncio.get_event_loop()
        .run_until_complete(client.get("/api/v1/imports/v1-migration/verify", headers=headers))
        .json()
    )
    assert verify == {
        "movie_count": 2,
        "ranking_count": 2,
        "sha256_checksum": v1_ctx["checksum"],
    }
