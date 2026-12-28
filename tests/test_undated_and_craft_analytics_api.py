"""Blackbox API tests for undated rhythm exclusion and Platforms & Standout Craft Analytics."""

from __future__ import annotations

import httpx
import pytest


@pytest.mark.asyncio
async def test_analytics_dashboard_drilldown_and_wrapped_handle_platforms_aspects_and_undated(
    auth_client: httpx.AsyncClient,
    sam_headers: dict[str, str],
) -> None:
    dated = await auth_client.post(
        "/api/v1/library/watches",
        json={
            "tmdb_id": 693134,
            "rating": 4.5,
            "watched_at": "2026-12-10T12:00:00Z",
            "watch_format": "theater",
            "watch_platform": "IMAX",
            "standout_aspects": ["visuals", "score"],
            "has_exact_date": True,
        },
        headers=sam_headers,
    )
    assert dated.status_code == 201

    undated = await auth_client.post(
        "/api/v1/library/watches",
        json={
            "tmdb_id": 872585,
            "rating": 5.0,
            "watched_at": "2020-05-01T12:00:00Z",
            "watch_format": "home",
            "watch_platform": "Criterion",
            "standout_aspects": ["visuals", "direction"],
            "has_exact_date": False,
        },
        headers=sam_headers,
    )
    assert undated.status_code == 201

    dash = await auth_client.get(
        "/api/v1/analytics/dashboard?scope=all&today=2026-12-15", headers=sam_headers
    )
    assert dash.status_code == 200
    body = dash.json()
    assert body["hero"]["total_watches"] == 2
    assert len(body["activity_days"]) == 1
    assert body["activity_days"][0]["date"] == "2026-12-10"
    assert sum(m["watches"] for m in body["monthly_pace"]) == 1
    assert sum(w["watches"] for w in body["weekday_cadence"]) == 1
    assert {p["platform"]: p["watches"] for p in body["platforms"]} == {
        "IMAX": 1,
        "Criterion": 1,
    }
    assert {a["aspect"]: a["watches"] for a in body["standout_aspects"]} == {
        "visuals": 2,
        "direction": 1,
        "score": 1,
    }

    dd_plat = await auth_client.get(
        "/api/v1/analytics/drilldown?kind=platform&value=IMAX&scope=all",
        headers=sam_headers,
    )
    assert dd_plat.status_code == 200
    assert dd_plat.json()["total_watches"] == 1
    assert dd_plat.json()["label"] == "IMAX Watches"

    dd_aspect = await auth_client.get(
        "/api/v1/analytics/drilldown?kind=aspect&value=visuals&scope=all",
        headers=sam_headers,
    )
    assert dd_aspect.status_code == 200
    assert dd_aspect.json()["total_watches"] == 2
    assert dd_aspect.json()["label"] == "Standout: Visuals"

    wrapped_2020 = await auth_client.get(
        "/api/v1/analytics/wrapped?scope=year&year=2020", headers=sam_headers
    )
    assert wrapped_2020.status_code == 200
    assert wrapped_2020.json()["total_watches"] == 0
