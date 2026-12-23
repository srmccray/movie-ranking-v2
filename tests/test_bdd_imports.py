"""BDD frontdoor tests for v1 migration with live TMDB enrichment (US-0007, US-0017)."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

import httpx
from pytest_bdd import given, scenarios, then, when

from imports.domain import V1RankingRecord, compute_v1_checksum

scenarios("features/imports_migration.feature")


@given(
    "a valid versioned v1 export bundle of 2 movies and 2 rankings",
    target_fixture="v1_ctx",
)
def given_v1_bundle(bdd_auth_ctx: dict[str, Any]) -> dict[str, Any]:
    r1 = V1RankingRecord(tmdb_id=238, rating=5, rated_at=datetime(2024, 1, 15, 18, 0, tzinfo=UTC))
    r2 = V1RankingRecord(tmdb_id=603, rating=4, rated_at=datetime(2024, 2, 20, 20, 0, tzinfo=UTC))
    checksum = compute_v1_checksum([r1, r2])
    bdd_auth_ctx["checksum"] = checksum
    bdd_auth_ctx["bundle"] = {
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
    return bdd_auth_ctx


@when("Sam submits the bundle twice to POST /api/v1/imports/v1-migration")
def when_submit_v1_twice(v1_ctx: dict[str, Any]) -> None:
    client = v1_ctx["client"]
    headers = v1_ctx["headers"]
    bundle = v1_ctx["bundle"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(headers, dict)
    v1_ctx["res1"] = v1_ctx["run"](
        client.post("/api/v1/imports/v1-migration", json=bundle, headers=headers)
    ).json()
    v1_ctx["res2"] = v1_ctx["run"](
        client.post("/api/v1/imports/v1-migration", json=bundle, headers=headers)
    ).json()


@then(
    "the first import creates 2 watches, enriches 2 movies from TMDB, "
    "and the second skips 2 duplicates"
)
def then_v1_idempotent(v1_ctx: dict[str, Any]) -> None:
    res1 = v1_ctx["res1"]
    res2 = v1_ctx["res2"]
    assert isinstance(res1, dict) and isinstance(res2, dict)
    assert res1["watches_created"] == 2 and res1["duplicates_skipped"] == 0
    assert res1["movies_enriched_from_tmdb"] == 2
    assert res2["watches_created"] == 0 and res2["duplicates_skipped"] == 2


@then("GET /api/v1/imports/v1-migration/verify matches the export manifest counts and checksum")
def then_verify_parity(v1_ctx: dict[str, Any]) -> None:
    client = v1_ctx["client"]
    headers = v1_ctx["headers"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(headers, dict)
    verify = v1_ctx["run"](
        client.get("/api/v1/imports/v1-migration/verify", headers=headers)
    ).json()
    assert verify == {
        "movie_count": 2,
        "ranking_count": 2,
        "sha256_checksum": v1_ctx["checksum"],
    }
