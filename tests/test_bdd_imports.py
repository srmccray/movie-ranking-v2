"""BDD frontdoor tests for Prime CSV import and v1 migration (US-0006, US-0007)."""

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


@given("an authenticated owner Sam", target_fixture="ctx")
def given_owner(imp_ctx: dict[str, object]) -> dict[str, object]:
    return imp_ctx


@when("Sam previews a Prime Video CSV containing 2 movies and 1 TV episode")
def when_preview_prime(ctx: dict[str, object]) -> None:
    client = ctx["client"]
    headers = ctx["headers"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(headers, dict)
    csv_bytes = (
        b"Date Watched,Type,Title,Episode Title\n"
        b"2025-05-01,Movie,Arrival,\n"
        b"2025-05-02,Movie,Parasite,\n"
        b"2025-05-03,TV Series,Fallout,Ep 1\n"
    )
    resp = asyncio.get_event_loop().run_until_complete(
        client.post(
            "/api/v1/imports/prime/preview",
            files={"file": ("prime.csv", csv_bytes, "text/csv")},
            headers=headers,
        )
    )
    assert resp.status_code == 200
    ctx["preview"] = resp.json()


@then("preview proposes 2 matches and filters 1 TV show")
def then_preview_matches(ctx: dict[str, object]) -> None:
    p = ctx["preview"]
    assert isinstance(p, dict)
    assert p["movies_found"] == 2
    assert p["tv_shows_filtered"] == 1
    assert p["items"][0]["proposed_tmdb_id"] == 329865


@when("Sam commits 1 movie and skips the other, then re-commits the same item")
def when_commit_and_recommit(ctx: dict[str, object]) -> None:
    client = ctx["client"]
    headers = ctx["headers"]
    p = ctx["preview"]
    assert (
        isinstance(client, httpx.AsyncClient) and isinstance(headers, dict) and isinstance(p, dict)
    )
    items = p["items"]
    payload = {
        "items": [
            {
                "tmdb_id": items[0]["proposed_tmdb_id"],
                "rating": 5,
                "watched_at": items[0]["watched_at"],
                "fingerprint": items[0]["fingerprint"],
                "action": "add",
            },
            {
                "tmdb_id": items[1]["proposed_tmdb_id"],
                "rating": 4,
                "watched_at": items[1]["watched_at"],
                "fingerprint": items[1]["fingerprint"],
                "action": "skip",
            },
        ]
    }
    loop = asyncio.get_event_loop()
    ctx["commit1"] = loop.run_until_complete(
        client.post("/api/v1/imports/prime/commit", json=payload, headers=headers)
    ).json()
    ctx["commit2"] = loop.run_until_complete(
        client.post(
            "/api/v1/imports/prime/commit", json={"items": [payload["items"][0]]}, headers=headers
        )
    ).json()


@then("1 watch is added, 1 is skipped, and the duplicate commit adds 0")
def then_commit_counts(ctx: dict[str, object]) -> None:
    c1 = ctx["commit1"]
    c2 = ctx["commit2"]
    assert isinstance(c1, dict) and isinstance(c2, dict)
    assert c1 == {"added_count": 1, "skipped_count": 1, "duplicate_count": 0}
    assert c2 == {"added_count": 0, "skipped_count": 0, "duplicate_count": 1}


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
