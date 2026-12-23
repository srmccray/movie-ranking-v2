"""Blackbox frontdoor HTTP tests for GET /api/v1/analytics/wrapped (US-0032)."""

from __future__ import annotations

import httpx
import pytest


@pytest.mark.asyncio
async def test_wrapped_api_default_latest_year_all_time_and_owner_isolation(
    auth_client: httpx.AsyncClient,
    sam_headers: dict[str, str],
    bob_headers: dict[str, str],
) -> None:
    # Empty library
    empty = await auth_client.get("/api/v1/analytics/wrapped", headers=sam_headers)
    assert empty.status_code == 200
    assert empty.json()["total_watches"] == 0
    assert empty.json()["slides_available"] == []

    # Sam logs 2025 Arrival & 2026 Dune: Part Two (with theater + favorite)
    await auth_client.post(
        "/api/v1/library/watches",
        json={"tmdb_id": 329865, "rating": 5, "watched_at": "2025-05-10T12:00:00Z"},
        headers=sam_headers,
    )
    await auth_client.post(
        "/api/v1/library/watches",
        json={
            "tmdb_id": 693134,
            "rating": 5,
            "watched_at": "2026-08-14T12:00:00Z",
            "watch_format": "theater",
            "is_favorite": True,
            "watched_with": ["Alice"],
            "tags": ["imax"],
        },
        headers=sam_headers,
    )

    # Default picks latest active year (2026) and handles sparse 1-watch year cleanly
    latest = await auth_client.get("/api/v1/analytics/wrapped", headers=sam_headers)
    assert latest.status_code == 200
    l_body = latest.json()
    assert l_body["selected_year"] == 2026
    assert l_body["available_years"] == [2026, 2025]
    assert l_body["total_watches"] == 1
    assert l_body["era_span"] is None
    assert l_body["first_watch"]["title"] == "Dune: Part Two"
    assert l_body["latest_watch"]["title"] == "Dune: Part Two"
    assert len(l_body["opening_posters"]) == 1
    assert len(l_body["top_genre_posters"]) >= 1
    assert l_body["genres"][0]["representative_title"] == "Dune: Part Two"
    assert len(l_body["top_directors"][0]["sample_movies"]) >= 1
    assert l_body["hits"]["five_star_count"] == 1
    assert l_body["crew"]["top_companion"]["name"] == "Alice"
    assert l_body["world_passport"]["language_count"] >= 1
    assert l_body["format_breakdown"] == [{"watch_format": "theater", "count": 1}]

    # All-Time spans both 2016 (Arrival) and 2024 (Dune: Part Two)
    all_time = await auth_client.get(
        "/api/v1/analytics/wrapped", params={"scope": "all"}, headers=sam_headers
    )
    assert all_time.status_code == 200
    a_body = all_time.json()
    assert a_body["selected_year"] is None
    assert a_body["total_watches"] == 2
    assert a_body["era_span"]["oldest_year"] == 2016
    assert a_body["era_span"]["newest_year"] == 2024

    # Owner isolation for Bob
    bob_wrapped = await auth_client.get("/api/v1/analytics/wrapped", headers=bob_headers)
    assert bob_wrapped.status_code == 200
    assert bob_wrapped.json()["total_watches"] == 0
