"""Blackbox tests for filtered Watchlist feed, derived watched status, picker, and detail."""

from __future__ import annotations

import httpx
import pytest
from identity_client.testing import LocalIssuer

from catalog.domain import CatalogMovie
from catalog.fake_adapter import FakeMovieMetadataAdapter
from catalog.ports import MovieMetadataPort
from core.config import Settings
from tests.conftest import open_auth_client


@pytest.mark.asyncio
async def test_watchlist_feed_derived_watched_status_filters_and_sorts(
    auth_client: httpx.AsyncClient,
    sam_headers: dict[str, str],
    bob_headers: dict[str, str],
) -> None:
    # Seed two Watchlist entries for Sam:
    # 1) Dune: Part Two (tmdb_id=693134, Sci-Fi 878, Denis Villeneuve, 2024, 166m)
    # 2) Arrival (tmdb_id=329865, Drama 18, Denis Villeneuve, Amy Adams, 2016, 116m)
    r_dune = await auth_client.post(
        "/api/v1/library/watchlist",
        json={
            "tmdb_id": 693134,
            "recommended_at": "2026-12-10T12:00:00Z",
            "recommended_by": ["Alice"],
            "tags": ["sci-fi", "imax"],
            "notes": "See in IMAX",
        },
        headers=sam_headers,
    )
    assert r_dune.status_code == 201

    r_arrival = await auth_client.post(
        "/api/v1/library/watchlist",
        json={
            "tmdb_id": 329865,
            "recommended_at": "2026-12-20T12:00:00Z",
            "recommended_by": ["Bob"],
            "tags": ["mind-bender"],
            "notes": "Linguistics masterpiece",
        },
        headers=sam_headers,
    )
    assert r_arrival.status_code == 201

    # Bob's Watchlist is isolated from Sam
    assert (
        await auth_client.post(
            "/api/v1/library/watchlist",
            json={"tmdb_id": 329865, "recommended_by": ["Mallory"]},
            headers=bob_headers,
        )
    ).status_code == 201

    # Default status=unwatched returns both in recent order
    default_feed = await auth_client.get("/api/v1/library/watchlist", headers=sam_headers)
    assert default_feed.status_code == 200
    d_json = default_feed.json()
    assert d_json["total"] == 2
    assert d_json["unwatched_total"] == 2
    assert d_json["watched_total"] == 0
    assert [i["title"] for i in d_json["items"]] == ["Arrival", "Dune: Part Two"]

    # Sort modes: oldest, runtime, title, year, tmdb_rating
    for sort_mode, expected_first in (
        ("oldest", "Dune: Part Two"),
        ("runtime", "Arrival"),
        ("title", "Arrival"),
        ("year", "Dune: Part Two"),
        ("tmdb_rating", "Dune: Part Two"),
    ):
        res = await auth_client.get(
            "/api/v1/library/watchlist", params={"sort": sort_mode}, headers=sam_headers
        )
        assert res.status_code == 200
        assert res.json()["items"][0]["title"] == expected_first

    # Filters: q (notes/cast/title), genre_id, tag, recommended_by
    assert (
        await auth_client.get(
            "/api/v1/library/watchlist", params={"q": "Linguistics"}, headers=sam_headers
        )
    ).json()["items"][0]["title"] == "Arrival"
    assert (
        await auth_client.get(
            "/api/v1/library/watchlist", params={"q": "Amy Adams"}, headers=sam_headers
        )
    ).json()["items"][0]["title"] == "Arrival"
    assert (
        await auth_client.get(
            "/api/v1/library/watchlist", params={"genre_id": 18}, headers=sam_headers
        )
    ).json()["total"] == 1
    assert (
        await auth_client.get(
            "/api/v1/library/watchlist", params={"tag": "mind-bender"}, headers=sam_headers
        )
    ).json()["items"][0]["title"] == "Arrival"
    assert (
        await auth_client.get(
            "/api/v1/library/watchlist", params={"recommended_by": "alice"}, headers=sam_headers
        )
    ).json()["items"][0]["title"] == "Dune: Part Two"

    # Log a watch for Dune: Part Two -> auto-marks it watched on Watchlist
    logged = await auth_client.post(
        "/api/v1/library/watches",
        json={"tmdb_id": 693134, "rating": 5, "watched_at": "2026-12-27T12:00:00Z"},
        headers=sam_headers,
    )
    assert logged.status_code == 201
    watch_id = logged.json()["watches"][0]["id"]

    # Default feed (unwatched) now has only Arrival; status=watched has Dune with rating 5
    unwatched_after = await auth_client.get("/api/v1/library/watchlist", headers=sam_headers)
    assert unwatched_after.json()["total"] == 1
    assert unwatched_after.json()["unwatched_total"] == 1
    assert unwatched_after.json()["watched_total"] == 1
    assert unwatched_after.json()["items"][0]["title"] == "Arrival"

    watched_feed = await auth_client.get(
        "/api/v1/library/watchlist", params={"status": "watched"}, headers=sam_headers
    )
    assert watched_feed.json()["total"] == 1
    w_item = watched_feed.json()["items"][0]
    assert w_item["title"] == "Dune: Part Two"
    assert w_item["is_watched"] is True
    assert w_item["current_rating"] == 5

    # Pick endpoint ignores watched Dune and picks Arrival; 404 when filtered to Alice
    pick = await auth_client.get("/api/v1/library/watchlist/pick", headers=sam_headers)
    assert pick.status_code == 200
    assert pick.json()["title"] == "Arrival"

    empty_pick = await auth_client.get(
        "/api/v1/library/watchlist/pick", params={"recommended_by": "Alice"}, headers=sam_headers
    )
    assert empty_pick.status_code == 404

    # Deleting the only watch restores Dune: Part Two back to Unwatched
    assert (
        await auth_client.delete(f"/api/v1/library/watches/{watch_id}", headers=sam_headers)
    ).status_code == 204
    restored = await auth_client.get("/api/v1/library/watchlist", headers=sam_headers)
    assert restored.json()["unwatched_total"] == 2
    assert restored.json()["watched_total"] == 0


class _SpyMoviePort(MovieMetadataPort):
    def __init__(self) -> None:
        self._inner = FakeMovieMetadataAdapter()
        self.get_movie_calls = 0

    async def search_movies(self, query: str, page: int = 1) -> list[CatalogMovie]:
        return await self._inner.search_movies(query, page=page)

    async def get_movie(self, tmdb_id: int) -> CatalogMovie | None:
        self.get_movie_calls += 1
        return await self._inner.get_movie(tmdb_id)


@pytest.mark.asyncio
async def test_movie_detail_serves_unwatched_watchlist_and_provenance_db_only(
    test_settings: Settings,
    issuer: LocalIssuer,
    sam_headers: dict[str, str],
    bob_headers: dict[str, str],
) -> None:
    spy_port = _SpyMoviePort()
    async with open_auth_client(test_settings, issuer, movie_metadata_port=spy_port) as (
        _app,
        client,
    ):
        wl = await client.post(
            "/api/v1/library/watchlist",
            json={
                "tmdb_id": 693134,
                "recommended_at": "2026-12-18T12:00:00Z",
                "recommended_by": ["Alice"],
                "tags": ["sci-fi"],
                "notes": "Recommended for weekend",
            },
            headers=sam_headers,
        )
        assert wl.status_code == 201
        assert spy_port.get_movie_calls == 1
        movie_id = wl.json()["movie_id"]

        # Unwatched Watchlist movie detail served from Postgres with 0 extra TMDB calls
        unwatched_detail = await client.get(
            f"/api/v1/library/movies/{movie_id}", headers=sam_headers
        )
        assert unwatched_detail.status_code == 200
        u_json = unwatched_detail.json()
        assert u_json["entry_id"] is None
        assert u_json["watch_count"] == 0
        assert u_json["watches"] == []
        assert u_json["watchlist_id"] == wl.json()["id"]
        assert u_json["recommended_by"] == ["Alice"]
        assert u_json["recommendation_notes"] == "Recommended for weekend"
        assert u_json["tags"] == ["sci-fi"]
        assert spy_port.get_movie_calls == 1

        # Owner isolation
        assert (
            await client.get(f"/api/v1/library/movies/{movie_id}", headers=bob_headers)
        ).status_code == 404

        # After logging a watch, detail includes both watches and recommendation provenance
        logged = await client.post(
            "/api/v1/library/watches",
            json={"tmdb_id": 693134, "rating": 5, "watched_at": "2026-12-27T12:00:00Z"},
            headers=sam_headers,
        )
        assert logged.status_code == 201
        watched_detail = await client.get(f"/api/v1/library/movies/{movie_id}", headers=sam_headers)
        assert watched_detail.status_code == 200
        w_json = watched_detail.json()
        assert w_json["entry_id"] is not None
        assert w_json["watch_count"] == 1
        assert w_json["current_rating"] == 5
        assert w_json["watchlist_id"] == wl.json()["id"]
        assert w_json["recommended_by"] == ["Alice"]
        assert spy_port.get_movie_calls == 1
