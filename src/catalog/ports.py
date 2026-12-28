"""Hexagonal ports for movie metadata lookup and library search overlay."""

from __future__ import annotations

from collections.abc import Awaitable, Callable, Sequence
from dataclasses import dataclass
from typing import Protocol

from sqlalchemy.ext.asyncio import AsyncSession

from catalog.domain import CatalogMovie
from core.owner import OwnerId


@dataclass(frozen=True, slots=True)
class LibrarySearchOverlay:
    """Owner library and watchlist summary attached to catalog search results."""

    entry_id: str | None = None
    current_rating: float | None = None
    watch_count: int = 0
    watchlist_id: str | None = None
    on_watchlist: bool = False


LibraryOverlayLookup = Callable[
    [AsyncSession, OwnerId, Sequence[int]],
    Awaitable[dict[int, LibrarySearchOverlay]],
]


class MovieMetadataPort(Protocol):
    """Port abstracting external movie catalog providers (TMDB or fixture fake)."""

    async def search_movies(self, query: str, page: int = 1) -> list[CatalogMovie]:
        """Search movies by title query."""

    async def get_movie(self, tmdb_id: int) -> CatalogMovie | None:
        """Fetch detailed movie metadata by TMDB ID."""
