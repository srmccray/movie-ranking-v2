"""BDD frontdoor tests for viewing analytics endpoints (US-0005)."""

from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator

import httpx
import pytest
from identity_client.testing import LocalIssuer
from pytest_bdd import given, scenarios, then, when

from composition.app import create_app
from core.config import Settings

scenarios("features/viewing_analytics.feature")


@pytest.fixture
async def an_ctx(test_settings: Settings) -> AsyncIterator[dict[str, object]]:
    issuer = LocalIssuer(
        issuer=test_settings.identity_issuer,
        audience=test_settings.identity_client_id,
    )
    app = create_app(test_settings, verifier=issuer.verifier())
    sam_token = issuer.mint_token(sub="usr_sam")
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    ) as client:
        yield {
            "client": client,
            "headers": {"Authorization": f"Bearer {sam_token}"},
        }
    await app.state.engine.dispose()


def _fetch_all_analytics(client: httpx.AsyncClient, headers: dict[str, str]) -> dict[str, object]:
    loop = asyncio.get_event_loop()
    stats = loop.run_until_complete(client.get("/api/v1/analytics/stats", headers=headers))
    activity = loop.run_until_complete(
        client.get("/api/v1/analytics/activity", params={"today": "2026-12-20"}, headers=headers)
    )
    genres = loop.run_until_complete(client.get("/api/v1/analytics/genres", headers=headers))
    ratings = loop.run_until_complete(client.get("/api/v1/analytics/ratings", headers=headers))
    return {"stats": stats, "activity": activity, "genres": genres, "ratings": ratings}


@given("an authenticated owner with no watched movies", target_fixture="ctx")
def given_empty_owner(an_ctx: dict[str, object]) -> dict[str, object]:
    return an_ctx


@when("the owner requests stats, activity, genres, and ratings analytics")
def when_empty_analytics(ctx: dict[str, object]) -> None:
    client = ctx["client"]
    headers = ctx["headers"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(headers, dict)
    ctx["res"] = _fetch_all_analytics(client, headers)


@then("all endpoints return 200 with zeroed aggregates and 5 rating buckets")
def then_zero_states(ctx: dict[str, object]) -> None:
    res = ctx["res"]
    assert isinstance(res, dict)
    stats = res["stats"]
    activity = res["activity"]
    genres = res["genres"]
    ratings = res["ratings"]
    assert isinstance(stats, httpx.Response) and stats.status_code == 200
    assert stats.json()["unique_movies"] == 0
    assert stats.json()["total_watches"] == 0
    assert isinstance(activity, httpx.Response) and activity.json()["activity"] == []
    assert isinstance(genres, httpx.Response) and genres.json()["genres"] == []
    assert isinstance(ratings, httpx.Response)
    buckets = ratings.json()["distribution"]
    assert len(buckets) == 5
    assert all(b["count"] == 0 for b in buckets)


@given(
    "Sam logged Dune: Part Two twice and Parasite once across known dates",
    target_fixture="seeded_ctx",
)
def given_seeded_analytics(an_ctx: dict[str, object]) -> dict[str, object]:
    client = an_ctx["client"]
    headers = an_ctx["headers"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(headers, dict)
    loop = asyncio.get_event_loop()
    for payload in [
        {"tmdb_id": 693134, "rating": 5, "watched_at": "2026-12-01T20:00:00Z"},
        {"tmdb_id": 693134, "rating": 4, "watched_at": "2026-12-02T20:00:00Z"},
        {"tmdb_id": 496243, "rating": 5, "watched_at": "2026-12-02T22:00:00Z"},
    ]:
        r = loop.run_until_complete(
            client.post("/api/v1/library/watches", json=payload, headers=headers)
        )
        assert r.status_code == 201
    return an_ctx


@when("Sam requests stats, activity, genres, and ratings analytics")
def when_seeded_analytics(seeded_ctx: dict[str, object]) -> None:
    client = seeded_ctx["client"]
    headers = seeded_ctx["headers"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(headers, dict)
    seeded_ctx["res"] = _fetch_all_analytics(client, headers)


@then("stats show 2 unique_movies, 3 total_watches, and 1 total_rewatches")
def then_seeded_stats(seeded_ctx: dict[str, object]) -> None:
    res = seeded_ctx["res"]
    assert isinstance(res, dict)
    stats_resp = res["stats"]
    act_resp = res["activity"]
    assert isinstance(stats_resp, httpx.Response) and isinstance(act_resp, httpx.Response)
    stats = stats_resp.json()
    assert stats["unique_movies"] == 2
    assert stats["total_watches"] == 3
    assert stats["total_rewatches"] == 1
    assert stats["longest_streak_days"] == 2
    days = {item["date"]: item["count"] for item in act_resp.json()["activity"]}
    assert days["2026-12-01"] == 1
    assert days["2026-12-02"] == 2


@then("genre breakdown and rating distribution reflect all 3 WatchEvents")
def then_seeded_genres_ratings(seeded_ctx: dict[str, object]) -> None:
    res = seeded_ctx["res"]
    assert isinstance(res, dict)
    genres_resp = res["genres"]
    ratings_resp = res["ratings"]
    assert isinstance(genres_resp, httpx.Response) and isinstance(ratings_resp, httpx.Response)
    genres = {g["genre_name"]: g["watch_count"] for g in genres_resp.json()["genres"]}
    assert genres["Science Fiction"] == 2
    assert genres["Drama"] == 1
    dist = {b["rating"]: b["count"] for b in ratings_resp.json()["distribution"]}
    assert dist[5] == 2 and dist[4] == 1 and dist[3] == 0


@when("Sam queries GET /api/v1/analytics/drilldown for genre 878")
def when_sam_drilldown_genre(seeded_ctx: dict[str, object]) -> None:
    client = seeded_ctx["client"]
    headers = seeded_ctx["headers"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(headers, dict)
    resp = asyncio.get_event_loop().run_until_complete(
        client.get(
            "/api/v1/analytics/drilldown",
            params={"kind": "genre", "value": "878"},
            headers=headers,
        )
    )
    assert resp.status_code == 200
    seeded_ctx["drilldown"] = resp.json()


@then("the drill-down response lists Dune: Part Two with 2 watches and average rating 4.5")
def then_drilldown_matches(seeded_ctx: dict[str, object]) -> None:
    dd = seeded_ctx["drilldown"]
    assert isinstance(dd, dict)
    assert dd["label"] == "Science Fiction"
    assert dd["unique_movies"] == 1
    assert dd["items"][0]["title"] == "Dune: Part Two"
    assert dd["items"][0]["watches"] == 2
    assert dd["items"][0]["average_rating"] == 4.5
