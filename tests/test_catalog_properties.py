"""Property and adapter tests for rich catalog metadata and non-destructive merging."""

from __future__ import annotations

import asyncio
import json

import httpx
import pytest
from hypothesis import given
from hypothesis import strategies as st

from catalog.domain import CatalogMovie, merge_catalog_metadata
from catalog.tmdb_adapter import TmdbMovieMetadataAdapter


@given(
    tmdb_id=st.integers(min_value=1, max_value=999_999),
    runtime=st.integers(min_value=30, max_value=300),
    budget=st.integers(min_value=1_000, max_value=500_000_000),
    director=st.text(min_size=1, max_size=40).filter(lambda s: s.strip() != ""),
)
def test_merge_catalog_metadata_never_clobbers_existing_details(
    tmdb_id: int, runtime: int, budget: int, director: str
) -> None:
    rich = CatalogMovie(
        tmdb_id=tmdb_id,
        title="Existing Film",
        year=2024,
        runtime_minutes=runtime,
        budget=budget,
        director=director,
        top_cast=("Actor One", "Actor Two"),
        imdb_id="tt1234567",
    )
    partial = CatalogMovie(
        tmdb_id=tmdb_id,
        title="Updated Film",
        year=2024,
        runtime_minutes=None,
        budget=None,
        director=None,
        top_cast=(),
        imdb_id=None,
    )
    merged = merge_catalog_metadata(rich, partial)
    assert merged.title == "Updated Film"
    assert merged.runtime_minutes == runtime
    assert merged.budget == budget
    assert merged.director == director
    assert merged.top_cast == ("Actor One", "Actor Two")
    assert merged.imdb_id == "tt1234567"


def test_merge_catalog_metadata_rejects_mismatched_tmdb_id() -> None:
    a = CatalogMovie(tmdb_id=1, title="A")
    b = CatalogMovie(tmdb_id=2, title="B")
    with pytest.raises(ValueError, match="Cannot merge different movies"):
        merge_catalog_metadata(a, b)


def test_tmdb_adapter_extracts_credits_and_treats_zero_financials_as_none() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.params.get("append_to_response") == "credits"
        payload = {
            "id": 693134,
            "title": "Dune: Part Two",
            "release_date": "2024-03-01",
            "poster_path": "/poster.jpg",
            "backdrop_path": "/backdrop.jpg",
            "genres": [{"id": 878, "name": "Science Fiction"}],
            "runtime": 166,
            "vote_average": 8.2,
            "vote_count": 5800,
            "original_language": "en",
            "overview": "Paul Atreides unites with Chani.",
            "tagline": "Long live the fighters.",
            "imdb_id": "tt15239678",
            "budget": 0,
            "revenue": 714444358,
            "credits": {
                "crew": [
                    {"job": "Producer", "name": "Mary Parent"},
                    {"job": "Director", "name": "Denis Villeneuve"},
                ],
                "cast": [
                    {"order": 2, "name": "Rebecca Ferguson"},
                    {"order": 0, "name": "Timothee Chalamet"},
                    {"order": 1, "name": "Zendaya"},
                ],
            },
        }
        return httpx.Response(200, content=json.dumps(payload))

    adapter = TmdbMovieMetadataAdapter("test-key", transport=httpx.MockTransport(handler))
    movie = asyncio.run(adapter.get_movie(693134))
    assert movie is not None
    assert movie.director == "Denis Villeneuve"
    assert movie.top_cast == ("Timothee Chalamet", "Zendaya", "Rebecca Ferguson")
    assert movie.budget is None
    assert movie.revenue == 714444358
    assert movie.imdb_id == "tt15239678"
    assert movie.backdrop_url == "https://image.tmdb.org/t/p/w780/backdrop.jpg"


@pytest.mark.asyncio
async def test_tmdb_adapter_reuses_pooled_client_and_closes_cleanly() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path.endswith("/search/movie"):
            return httpx.Response(
                200, json={"results": [{"id": 693134, "title": "Dune: Part Two"}]}
            )
        return httpx.Response(200, json={"id": 693134, "title": "Dune: Part Two"})

    adapter = TmdbMovieMetadataAdapter("test-key", transport=httpx.MockTransport(handler))
    found = await adapter.search_movies("Dune")
    first_client = adapter._owned_client
    detail = await adapter.get_movie(693134)
    assert len(found) == 1 and detail is not None
    assert first_client is not None
    assert adapter._owned_client is first_client
    assert not first_client.is_closed
    await adapter.aclose()
    assert first_client.is_closed
