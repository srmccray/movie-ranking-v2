"""Hexagonal port for movie metadata lookup."""

from __future__ import annotations

from typing import Protocol

from catalog.domain import CatalogMovie


class MovieMetadataPort(Protocol):
    """Port abstracting external movie catalog providers (TMDB or fixture fake)."""

    async def search_movies(self, query: str, page: int = 1) -> list[CatalogMovie]:
        """Search movies by title query."""

    async def get_movie(self, tmdb_id: int) -> CatalogMovie | None:
        """Fetch detailed movie metadata by TMDB ID."""
