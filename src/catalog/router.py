"""Catalog HTTP router for searching movies via MovieMetadataPort."""

from __future__ import annotations

from collections.abc import Awaitable, Callable

from fastapi import APIRouter, Depends, Query, Request
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from catalog.models import MovieModel
from catalog.ports import MovieMetadataPort
from core.database import get_db_session
from core.owner import OwnerId
from library.models import LibraryEntryModel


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
    current_rating: int | None = None
    watch_count: int = 0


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

        existing_by_tmdb: dict[int, LibraryEntryModel] = {}
        if tmdb_ids:
            stmt = (
                select(MovieModel.tmdb_id, LibraryEntryModel)
                .join(LibraryEntryModel, LibraryEntryModel.movie_id == MovieModel.id)
                .where(
                    LibraryEntryModel.owner_id == owner_id.value,
                    MovieModel.tmdb_id.in_(tmdb_ids),
                )
            )
            rows = (await session.execute(stmt)).all()
            existing_by_tmdb = {tmdb_id: entry for tmdb_id, entry in rows}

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
                    library_entry_id=entry.id if entry else None,
                    current_rating=entry.current_rating if entry else None,
                    watch_count=entry.watch_count if entry else 0,
                )
            )
        return MovieSearchResponseDTO(query=q, page=page, results=results)

    return router
