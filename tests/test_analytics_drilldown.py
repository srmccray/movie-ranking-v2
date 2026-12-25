"""FastAPI frontdoor & owner-isolation tests for time-scoped analytics drill-down (US-0052)."""

from __future__ import annotations

import httpx
import pytest


@pytest.mark.asyncio
async def test_analytics_drilldown_endpoint_scopes_and_owner_isolation(
    auth_client: httpx.AsyncClient,
    sam_headers: dict[str, str],
    bob_headers: dict[str, str],
) -> None:
    for payload in [
        {
            "tmdb_id": 693134,
            "rating": 5,
            "watched_at": "2026-12-01T20:00:00Z",
            "watch_format": "home",
            "tags": ["sci-fi"],
            "watched_with": ["Alice"],
        },
        {
            "tmdb_id": 329865,
            "rating": 4,
            "watched_at": "2025-02-01T20:00:00Z",
            "tags": ["sci-fi"],
        },
    ]:
        assert (
            await auth_client.post("/api/v1/library/watches", json=payload, headers=sam_headers)
        ).status_code == 201
    assert (
        await auth_client.post(
            "/api/v1/library/watches",
            json={"tmdb_id": 693134, "rating": 1, "tags": ["bob-tag"]},
            headers=bob_headers,
        )
    ).status_code == 201

    all_dir = await auth_client.get(
        "/api/v1/analytics/drilldown",
        params={"kind": "director", "value": "Denis Villeneuve", "scope": "all"},
        headers=sam_headers,
    )
    assert all_dir.status_code == 200
    assert all_dir.json()["unique_movies"] == 2

    yr_dir = await auth_client.get(
        "/api/v1/analytics/drilldown",
        params={
            "kind": "director",
            "value": "Denis Villeneuve",
            "scope": "year",
            "year": 2026,
        },
        headers=sam_headers,
    )
    assert yr_dir.status_code == 200
    assert yr_dir.json()["unique_movies"] == 1
    assert yr_dir.json()["items"][0]["title"] == "Dune: Part Two"

    for params, expected_label in [
        ({"kind": "genre", "value": "878"}, "Science Fiction"),
        ({"kind": "cast", "value": "Amy Adams"}, "Amy Adams"),
        ({"kind": "decade", "value": "2020"}, "2020s"),
        ({"kind": "tag", "value": "sci-fi"}, "#sci-fi"),
        ({"kind": "day", "value": "2026-12-01"}, "Dec 1, 2026"),
        ({"kind": "rating", "value": "5"}, "5 ★ Watches"),
        ({"kind": "month", "value": "2026-12"}, "Dec 2026"),
        ({"kind": "weekday", "value": "1"}, "Tuesdays"),
        ({"kind": "format", "value": "home"}, "Home Watches"),
        ({"kind": "runtime", "value": "150m+"}, "Runtime: 150m+"),
        ({"kind": "language", "value": "en"}, "Language: EN"),
        ({"kind": "companion", "value": "__solo__"}, "Solo Watches"),
        ({"kind": "companion", "value": "__crew__"}, "With Crew"),
        ({"kind": "kpi", "value": "watches"}, "Watch Log"),
        ({"kind": "kpi", "value": "watch_time"}, "Watch Time & Runtimes"),
        ({"kind": "kpi", "value": "avg_rating"}, "Rating Leaderboard"),
        ({"kind": "kpi", "value": "streak"}, "Best Viewing Streak"),
    ]:
        resp = await auth_client.get(
            "/api/v1/analytics/drilldown", params=params, headers=sam_headers
        )
        assert resp.status_code == 200
        assert resp.json()["label"] == expected_label
        assert resp.json()["unique_movies"] >= 1

    wt_resp = await auth_client.get(
        "/api/v1/analytics/drilldown",
        params={"kind": "kpi", "value": "watch_time"},
        headers=sam_headers,
    )
    wt_body = wt_resp.json()
    assert len(wt_body["summary_kpis"]) == 3
    assert wt_body["items"][0]["detail_meta"] is not None

    iso = await auth_client.get(
        "/api/v1/analytics/drilldown",
        params={"kind": "tag", "value": "bob-tag"},
        headers=sam_headers,
    )
    assert iso.status_code == 200
    assert iso.json()["total_watches"] == 0
