"""Blackbox frontdoor tests for direct Recommended by attribution on watch log/edit (US-0149)."""

from __future__ import annotations

import httpx
import pytest


@pytest.mark.asyncio
async def test_direct_recommender_attribution_on_log_and_edit_syncs_analytics(
    auth_client: httpx.AsyncClient,
    sam_headers: dict[str, str],
) -> None:
    created = await auth_client.post(
        "/api/v1/library/watches",
        json={
            "tmdb_id": 693134,
            "rating": 4.5,
            "watched_at": "2026-12-20T12:00:00Z",
            "recommended_by": ["Neena", "Dad"],
        },
        headers=sam_headers,
    )
    assert created.status_code == 201
    entry = created.json()
    assert entry["recommended_by"] == ["Neena", "Dad"]
    movie_id = entry["movie_id"]
    watch_id = entry["watches"][0]["id"]

    feed = await auth_client.get("/api/v1/library/watches", headers=sam_headers)
    assert feed.status_code == 200
    assert feed.json()["items"][0]["recommended_by"] == ["Neena", "Dad"]

    detail = await auth_client.get(f"/api/v1/library/movies/{movie_id}", headers=sam_headers)
    assert detail.status_code == 200
    assert detail.json()["recommended_by"] == ["Neena", "Dad"]

    dashboard = await auth_client.get("/api/v1/analytics/dashboard", headers=sam_headers)
    assert dashboard.status_code == 200
    recs = dashboard.json()["recommendations"]["recommenders"]
    by_name = {r["name"]: r for r in recs}
    assert by_name["Neena"]["watched_count"] == 1
    assert by_name["Dad"]["watched_count"] == 1

    edited = await auth_client.patch(
        f"/api/v1/library/watches/{watch_id}",
        json={"recommended_by": ["Sam"]},
        headers=sam_headers,
    )
    assert edited.status_code == 200
    assert edited.json()["recommended_by"] == ["Sam"]

    feed_after = await auth_client.get("/api/v1/library/watches", headers=sam_headers)
    assert feed_after.status_code == 200
    assert feed_after.json()["items"][0]["recommended_by"] == ["Sam"]

    detail_after = await auth_client.get(f"/api/v1/library/movies/{movie_id}", headers=sam_headers)
    assert detail_after.status_code == 200
    assert detail_after.json()["recommended_by"] == ["Sam"]


@pytest.mark.asyncio
async def test_logging_watch_for_existing_watchlist_item_merges_or_preserves_recommenders(
    auth_client: httpx.AsyncClient,
    sam_headers: dict[str, str],
) -> None:
    wl = await auth_client.post(
        "/api/v1/library/watchlist",
        json={"tmdb_id": 872585, "recommended_by": ["Alice"]},
        headers=sam_headers,
    )
    assert wl.status_code == 201

    first_watch = await auth_client.post(
        "/api/v1/library/watches",
        json={
            "tmdb_id": 872585,
            "rating": 4.0,
            "watched_at": "2026-12-21T12:00:00Z",
        },
        headers=sam_headers,
    )
    assert first_watch.status_code == 201
    assert first_watch.json()["recommended_by"] == ["Alice"]

    feed = await auth_client.get("/api/v1/library/watches", headers=sam_headers)
    assert feed.status_code == 200
    assert feed.json()["items"][0]["recommended_by"] == ["Alice"]

    rewatch = await auth_client.post(
        "/api/v1/library/watches",
        json={
            "tmdb_id": 872585,
            "rating": 4.5,
            "watched_at": "2026-12-22T12:00:00Z",
            "recommended_by": ["Bob"],
        },
        headers=sam_headers,
    )
    assert rewatch.status_code == 201
    assert rewatch.json()["recommended_by"] == ["Alice", "Bob"]
