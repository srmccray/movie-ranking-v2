"""Catalog HTTP router for searching movies via MovieMetadataPort."""

from __future__ import annotations

from collections.abc import Awaitable, Callable

from fastapi import APIRouter, Depends, Query, Request
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from catalog.ports import LibraryOverlayLookup, LibrarySearchOverlay, MovieMetadataPort
from core.database import get_db_session
from core.owner import OwnerId


class MovieSearchResultDTO(BaseModel):
    """Search result enriched with the caller's existing library summary."""

    tmdb_id: int
    title: str
    year: int | None
    poster_url: str | None
    genre_ids: list[int]
    genre_names: list[str]
    runtime_minutes: int | None
    vote_average: float | None
    vote_count: int | None = None
    overview: str | None = None
    director: str | None = None
    library_entry_id: str | None = None
    current_rating: float | None = None
    watch_count: int = 0
    watchlist_id: str | None = None
    on_watchlist: bool = False


class MovieSearchResponseDTO(BaseModel):
    """Paginated search response payload."""

    query: str
    page: int
    results: list[MovieSearchResultDTO]


def build_catalog_router(current_owner_dep: Callable[..., Awaitable[OwnerId]]) -> APIRouter:
    """Create the catalog search router."""
    router = APIRouter(prefix="/api/v1/movies", tags=["catalog"])

    @router.get("/search", response_model=MovieSearchResponseDTO)
    async def search_movies(
        request: Request,
        q: str = Query(min_length=1, max_length=200),
        page: int = Query(default=1, ge=1, le=50),
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> MovieSearchResponseDTO:
        port: MovieMetadataPort = request.app.state.movie_metadata_port
        movies = await port.search_movies(q, page=page)
        tmdb_ids = [m.tmdb_id for m in movies]

        existing_by_tmdb: dict[int, LibrarySearchOverlay] = {}
        overlay_lookup: LibraryOverlayLookup | None = getattr(
            request.app.state, "library_overlay_lookup", None
        )
        if tmdb_ids and overlay_lookup is not None:
            existing_by_tmdb = await overlay_lookup(session, owner_id, tmdb_ids)

        results = []
        for movie in movies:
            entry = existing_by_tmdb.get(movie.tmdb_id)
            results.append(
                MovieSearchResultDTO(
                    tmdb_id=movie.tmdb_id,
                    title=movie.title,
                    year=movie.year,
                    poster_url=movie.poster_url,
                    genre_ids=list(movie.genre_ids),
                    genre_names=list(movie.genre_names()),
                    runtime_minutes=movie.runtime_minutes,
                    vote_average=movie.vote_average,
                    vote_count=movie.vote_count,
                    overview=movie.overview,
                    director=movie.director,
                    library_entry_id=entry.entry_id if entry else None,
                    current_rating=entry.current_rating if entry else None,
                    watch_count=entry.watch_count if entry else 0,
                    watchlist_id=entry.watchlist_id if entry else None,
                    on_watchlist=entry.on_watchlist if entry else False,
                )
            )
        return MovieSearchResponseDTO(query=q, page=page, results=results)

    return router
