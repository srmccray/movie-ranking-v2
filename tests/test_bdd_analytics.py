"""BDD frontdoor tests for viewing analytics endpoints (US-0005)."""

from __future__ import annotations

from typing import Any

import httpx
from pytest_bdd import given, scenarios, then, when

scenarios("features/viewing_analytics.feature")


def _fetch_dashboard(ctx: dict[str, Any]) -> httpx.Response:
    client = ctx["client"]
    headers = ctx["headers"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(headers, dict)
    return ctx["run"](
        client.get(
            "/api/v1/analytics/dashboard",
            params={"today": "2026-12-20"},
            headers=headers,
        )
    )


@given("an authenticated owner with no watched movies", target_fixture="ctx")
def given_empty_owner(bdd_auth_ctx: dict[str, Any]) -> dict[str, Any]:
    return bdd_auth_ctx


@when("the owner requests GET /api/v1/analytics/dashboard")
def when_empty_analytics(ctx: dict[str, Any]) -> None:
    ctx["dash_resp"] = _fetch_dashboard(ctx)


@then("the dashboard returns 200 with zeroed aggregates and 5 rating buckets")
def then_zero_states(ctx: dict[str, Any]) -> None:
    resp = ctx["dash_resp"]
    assert isinstance(resp, httpx.Response) and resp.status_code == 200
    body = resp.json()
    assert body["hero"]["unique_movies"] == 0
    assert body["hero"]["total_watches"] == 0
    assert body["activity_days"] == []
    assert body["genres"] == []
    buckets = body["rating_distribution"]
    assert len(buckets) == 10
    assert all(b["count"] == 0 for b in buckets)


@given(
    "Sam logged Dune: Part Two twice and Parasite once across known dates",
    target_fixture="seeded_ctx",
)
def given_seeded_analytics(bdd_auth_ctx: dict[str, Any]) -> dict[str, Any]:
    client = bdd_auth_ctx["client"]
    headers = bdd_auth_ctx["headers"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(headers, dict)
    for payload in [
        {"tmdb_id": 693134, "rating": 5, "watched_at": "2026-12-01T20:00:00Z"},
        {"tmdb_id": 693134, "rating": 4, "watched_at": "2026-12-02T20:00:00Z"},
        {"tmdb_id": 496243, "rating": 5, "watched_at": "2026-12-02T22:00:00Z"},
    ]:
        r = bdd_auth_ctx["run"](
            client.post("/api/v1/library/watches", json=payload, headers=headers)
        )
        assert r.status_code == 201
    return bdd_auth_ctx


@when("Sam requests GET /api/v1/analytics/dashboard")
def when_seeded_analytics(seeded_ctx: dict[str, Any]) -> None:
    seeded_ctx["dash_resp"] = _fetch_dashboard(seeded_ctx)


@then("hero shows 2 unique_movies, 3 total_watches, and 1 total_rewatches")
def then_seeded_stats(seeded_ctx: dict[str, Any]) -> None:
    resp = seeded_ctx["dash_resp"]
    assert isinstance(resp, httpx.Response) and resp.status_code == 200
    body = resp.json()
    hero = body["hero"]
    assert hero["unique_movies"] == 2
    assert hero["total_watches"] == 3
    assert hero["total_rewatches"] == 1
    assert hero["longest_streak_days"] == 2
    days = {item["date"]: item["count"] for item in body["activity_days"]}
    assert days["2026-12-01"] == 1
    assert days["2026-12-02"] == 2


@then("genre breakdown and rating distribution reflect all 3 WatchEvents")
def then_seeded_genres_ratings(seeded_ctx: dict[str, Any]) -> None:
    resp = seeded_ctx["dash_resp"]
    assert isinstance(resp, httpx.Response)
    body = resp.json()
    genres = {g["genre_name"]: g["watch_count"] for g in body["genres"]}
    assert genres["Science Fiction"] == 2
    assert genres["Drama"] == 1
    dist = {b["rating"]: b["count"] for b in body["rating_distribution"]}
    assert dist[5] == 2 and dist[4] == 1 and dist[3] == 0


@when("Sam queries GET /api/v1/analytics/drilldown for genre 878")
def when_sam_drilldown_genre(seeded_ctx: dict[str, Any]) -> None:
    client = seeded_ctx["client"]
    headers = seeded_ctx["headers"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(headers, dict)
    resp = seeded_ctx["run"](
        client.get(
            "/api/v1/analytics/drilldown",
            params={"kind": "genre", "value": "878"},
            headers=headers,
        )
    )
    assert resp.status_code == 200
    seeded_ctx["drilldown"] = resp.json()


@then("the drill-down response lists Dune: Part Two with 2 watches and average rating 4.5")
def then_drilldown_matches(seeded_ctx: dict[str, Any]) -> None:
    dd = seeded_ctx["drilldown"]
    assert isinstance(dd, dict)
    assert dd["label"] == "Science Fiction"
    assert dd["unique_movies"] == 1
    assert dd["items"][0]["title"] == "Dune: Part Two"
    assert dd["items"][0]["watches"] == 2
    assert dd["items"][0]["average_rating"] == 4.5
