"""Blackbox frontdoor tests for watched-library search, filters, and rewatch picker (US-0028)."""

from __future__ import annotations

import httpx
import pytest
from identity_client.testing import LocalIssuer

from catalog.domain import CatalogMovie
from catalog.fake_adapter import FakeMovieMetadataAdapter
from catalog.ports import MovieMetadataPort
from composition.app import create_app
from core.config import Settings


@pytest.mark.asyncio
async def test_watched_library_search_filters_and_rewatch_picker(
    test_settings: Settings,
) -> None:
    issuer = LocalIssuer(
        issuer=test_settings.identity_issuer,
        audience=test_settings.identity_client_id,
    )
    app = create_app(test_settings, verifier=issuer.verifier())
    sam_headers = {"Authorization": f"Bearer {issuer.mint_token(sub='usr_sam')}"}
    bob_headers = {"Authorization": f"Bearer {issuer.mint_token(sub='usr_bob')}"}

    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    ) as client:
        # Empty library -> rewatch pick returns 404 RFC 7807
        empty_pick = await client.get("/api/v1/library/rewatch-pick", headers=sam_headers)
        assert empty_pick.status_code == 404

        # Sam logs Dune: Part Two (5 stars, Sci-Fi 878, Denis Villeneuve, Zendaya) twice
        r1 = await client.post(
            "/api/v1/library/watches",
            json={"tmdb_id": 693134, "rating": 5, "watched_at": "2025-01-10T12:00:00Z"},
            headers=sam_headers,
        )
        assert r1.status_code == 201
        r2 = await client.post(
            "/api/v1/library/watches",
            json={"tmdb_id": 693134, "rating": 5, "watched_at": "2026-12-10T12:00:00Z"},
            headers=sam_headers,
        )
        assert r2.status_code == 201

        # Sam logs Arrival (3 stars, Drama 18, Amy Adams)
        r3 = await client.post(
            "/api/v1/library/watches",
            json={"tmdb_id": 329865, "rating": 3, "watched_at": "2026-11-01T12:00:00Z"},
            headers=sam_headers,
        )
        assert r3.status_code == 201

        # Bob logs Arrival rated 5 -> isolated from Sam
        r_bob = await client.post(
            "/api/v1/library/watches",
            json={"tmdb_id": 329865, "rating": 5, "watched_at": "2026-11-02T12:00:00Z"},
            headers=bob_headers,
        )
        assert r_bob.status_code == 201

        # Filter by actor in top_cast
        by_cast = await client.get(
            "/api/v1/library/watches", params={"q": "Amy Adams"}, headers=sam_headers
        )
        assert by_cast.status_code == 200
        assert by_cast.json()["total"] == 1
        assert by_cast.json()["items"][0]["title"] == "Arrival"

        # Filter by director + min_rating + rewatches_only
        filtered = await client.get(
            "/api/v1/library/watches",
            params={"q": "Villeneuve", "min_rating": 5, "rewatches_only": "true"},
            headers=sam_headers,
        )
        assert filtered.status_code == 200
        assert filtered.json()["total"] == 2
        assert all(item["title"] == "Dune: Part Two" for item in filtered.json()["items"])

        # Filter by genre_id=18 (Drama -> Arrival)
        by_genre = await client.get(
            "/api/v1/library/watches", params={"genre_id": 18}, headers=sam_headers
        )
        assert by_genre.status_code == 200
        assert by_genre.json()["total"] == 1
        assert by_genre.json()["items"][0]["title"] == "Arrival"

        # Rewatch pick selects only qualifying 4-5 star movie for Sam (Dune: Part Two)
        pick = await client.get("/api/v1/library/rewatch-pick", headers=sam_headers)
        assert pick.status_code == 200
        assert pick.json()["title"] == "Dune: Part Two"

    await app.state.engine.dispose()


class _SpyMoviePort(MovieMetadataPort):
    def __init__(self) -> None:
        self._inner = FakeMovieMetadataAdapter()
        self.get_movie_calls = 0

    async def search(self, query: str) -> list[CatalogMovie]:
        return await self._inner.search(query)

    async def get_movie(self, tmdb_id: int) -> CatalogMovie | None:
        self.get_movie_calls += 1
        return await self._inner.get_movie(tmdb_id)


@pytest.mark.asyncio
async def test_movie_detail_drawer_db_only_and_rewatch_short_circuit(
    test_settings: Settings,
) -> None:
    issuer = LocalIssuer(
        issuer=test_settings.identity_issuer,
        audience=test_settings.identity_client_id,
    )
    spy_port = _SpyMoviePort()
    app = create_app(test_settings, verifier=issuer.verifier(), movie_metadata_port=spy_port)
    sam_headers = {"Authorization": f"Bearer {issuer.mint_token(sub='usr_sam')}"}
    bob_headers = {"Authorization": f"Bearer {issuer.mint_token(sub='usr_bob')}"}

    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    ) as client:
        first = await client.post(
            "/api/v1/library/watches",
            json={"tmdb_id": 693134, "rating": 5, "watched_at": "2025-01-10T12:00:00Z"},
            headers=sam_headers,
        )
        assert first.status_code == 201
        assert spy_port.get_movie_calls == 1
        movie_id = first.json()["movie_id"]

        # Rewatch of cached movie skips MovieMetadataPort.get_movie
        second = await client.post(
            "/api/v1/library/watches",
            json={"tmdb_id": 693134, "rating": 4, "watched_at": "2026-12-10T12:00:00Z"},
            headers=sam_headers,
        )
        assert second.status_code == 201
        assert spy_port.get_movie_calls == 1

        # Detail drawer reads strictly from Postgres (0 TMDB calls)
        detail = await client.get(f"/api/v1/library/movies/{movie_id}", headers=sam_headers)
        assert detail.status_code == 200
        payload = detail.json()
        assert payload["title"] == "Dune: Part Two"
        assert payload["director"] == "Denis Villeneuve"
        assert payload["imdb_url"] == "https://www.imdb.com/title/tt0693134/"
        assert payload["watch_count"] == 2
        assert len(payload["watches"]) == 2
        assert spy_port.get_movie_calls == 1

        # Owner isolation
        other = await client.get(f"/api/v1/library/movies/{movie_id}", headers=bob_headers)
        assert other.status_code == 404

    await app.state.engine.dispose()
