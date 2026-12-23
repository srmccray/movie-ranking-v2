"""Deterministic fixture-backed fake implementation of MovieMetadataPort."""

from __future__ import annotations

from catalog.domain import CatalogMovie
from catalog.fixtures import DEFAULT_FIXTURES, make_svg_poster_data_uri

__all__ = ["FakeMovieMetadataAdapter", "make_svg_poster_data_uri"]


class FakeMovieMetadataAdapter:
    """Offline fixture-backed implementation of MovieMetadataPort."""

    def __init__(self, fixtures: tuple[CatalogMovie, ...] = DEFAULT_FIXTURES) -> None:
        self._by_id = {m.tmdb_id: m for m in fixtures}
        self._all = list(fixtures)

    async def search_movies(self, query: str, page: int = 1) -> list[CatalogMovie]:
        cleaned = query.strip().lower()
        if not cleaned:
            return []
        matches = [m for m in self._all if cleaned in m.title.lower()]
        page_size = 20
        start = max(0, (page - 1) * page_size)
        return matches[start : start + page_size]

    async def get_movie(self, tmdb_id: int) -> CatalogMovie | None:
        return self._by_id.get(tmdb_id)
