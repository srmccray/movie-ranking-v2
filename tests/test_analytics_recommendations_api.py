"""Blackbox HTTPX tests for Analytics Recommendations card & drilldowns (US-0140)."""

from __future__ import annotations

import httpx
import pytest


@pytest.mark.asyncio
async def test_analytics_dashboard_and_drilldown_recommendations(
    auth_client: httpx.AsyncClient,
    sam_headers: dict[str, str],
) -> None:
    # Add 2 watchlist recommendations: one from Maya & Sam, one from Maya
    first = await auth_client.post(
        "/api/v1/library/watchlist",
        headers=sam_headers,
        json={
            "tmdb_id": 693134,
            "recommended_at": "2026-12-10T12:00:00Z",
            "recommended_by": ["Maya", "Sam"],
            "tags": ["imax"],
        },
    )
    assert first.status_code == 201, first.text

    second = await auth_client.post(
        "/api/v1/library/watchlist",
        headers=sam_headers,
        json={
            "tmdb_id": 872585,
            "recommended_at": "2026-12-12T12:00:00Z",
            "recommended_by": ["Maya"],
            "tags": ["drama"],
        },
    )
    assert second.status_code == 201, second.text

    # Watch only the first movie (Dune: Part Two, rating=5)
    watch_resp = await auth_client.post(
        "/api/v1/library/watches",
        headers=sam_headers,
        json={
            "tmdb_id": 693134,
            "rating": 5,
            "watched_at": "2026-12-15T20:00:00Z",
        },
    )
    assert watch_resp.status_code == 201, watch_resp.text

    dash = await auth_client.get(
        "/api/v1/analytics/dashboard?scope=all&today=2026-12-20",
        headers=sam_headers,
    )
    assert dash.status_code == 200, dash.text
    rec = dash.json()["recommendations"]
    assert rec["total_recommended"] == 2
    assert rec["watched_count"] == 1
    assert rec["unwatched_count"] == 1
    assert rec["watched_pct"] == 50.0
    assert rec["unwatched_pct"] == 50.0
    assert rec["watched_avg_rating"] == 5.0
    assert [r["name"] for r in rec["recommenders"]] == ["Maya", "Sam"]
    maya = rec["recommenders"][0]
    assert maya["total_recommended"] == 2
    assert maya["watched_count"] == 1
    assert maya["unwatched_count"] == 1
    assert maya["hit_rate_pct"] == 50.0
    assert maya["watched_avg_rating"] == 5.0

    # Drilldown by recommender=Maya -> 1 watched item + 1 Still on Your Watchlist item
    maya_dd = await auth_client.get(
        "/api/v1/analytics/drilldown?kind=recommender&value=Maya&scope=all&today=2026-12-20",
        headers=sam_headers,
    )
    assert maya_dd.status_code == 200, maya_dd.text
    dd_body = maya_dd.json()
    assert dd_body["label"] == "Recommended by Maya"
    assert len(dd_body["items"]) == 1
    assert dd_body["items"][0]["title"] == "Dune: Part Two"
    assert dd_body["secondary_label"] == "Still on Your Watchlist"
    assert len(dd_body["secondary_items"]) == 1
    assert dd_body["secondary_items"][0]["title"] == "Oppenheimer"
    assert dd_body["secondary_items"][0]["watches"] == 0

    # Drilldown by recommendation=__unwatched__
    unwatched_dd = await auth_client.get(
        "/api/v1/analytics/drilldown?kind=recommendation&value=__unwatched__&scope=all&today=2026-12-20",
        headers=sam_headers,
    )
    assert unwatched_dd.status_code == 200, unwatched_dd.text
    unwatched_body = unwatched_dd.json()
    assert unwatched_body["items"] == []
    assert len(unwatched_body["secondary_items"]) == 1
    assert unwatched_body["secondary_items"][0]["title"] == "Oppenheimer"
