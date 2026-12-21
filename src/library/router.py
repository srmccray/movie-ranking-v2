"""Library HTTP router for logging watches, rewatches, listing, editing, and deleting."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Query, Request, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from catalog.domain import TMDB_GENRE_NAMES
from catalog.models import MovieModel, upsert_from_catalog
from catalog.ports import MovieMetadataPort
from core.database import get_db_session
from core.errors import NotFoundProblem
from core.owner import OwnerId
from library.domain import normalize_utc
from library.models import LibraryEntryModel, WatchEventModel
from library.queries import WatchFilterParams, pick_random_rewatch_candidate
from library.repository import (
    SortMode,
    WatchSortMode,
    add_watch_to_library,
    delete_watch_from_library,
    get_entry_by_id,
    list_library_entries,
    list_watch_events,
    update_watch_in_library,
)


class LogWatchRequestDTO(BaseModel):
    """Request body for POST /api/v1/library/watches."""

    tmdb_id: int = Field(ge=1)
    rating: int = Field(ge=1, le=5)
    watched_at: datetime | None = None


class EditWatchRequestDTO(BaseModel):
    """Request body for PATCH /api/v1/library/watches/{watch_id}."""

    rating: int | None = Field(default=None, ge=1, le=5)
    watched_at: datetime | None = None


class WatchEventDTO(BaseModel):
    """Serialized watch/rewatch event."""

    id: str
    watched_at: datetime
    rating: int
    source: str


class LibraryEntryDTO(BaseModel):
    """Serialized movie library entry with newest-first watch history."""

    id: str
    movie_id: str
    tmdb_id: int
    title: str
    year: int | None
    poster_url: str | None
    genre_names: list[str]
    runtime_minutes: int | None = None
    director: str | None = None
    top_cast: list[str] = Field(default_factory=list)
    overview: str | None = None
    vote_average: float | None = None
    vote_count: int | None = None
    imdb_id: str | None = None
    budget: int | None = None
    revenue: int | None = None
    current_rating: int
    watch_count: int
    first_watched_at: datetime
    last_watched_at: datetime
    watches: list[WatchEventDTO]


class LibraryPageDTO(BaseModel):
    """Paginated library response."""

    page: int
    page_size: int
    total: int
    items: list[LibraryEntryDTO]


class WatchTileDTO(BaseModel):
    """Serialized per-watch feed tile for home feed rendering and inline editing."""

    watch_id: str
    entry_id: str
    movie_id: str
    tmdb_id: int
    title: str
    year: int | None
    poster_url: str | None
    genre_names: list[str]
    runtime_minutes: int | None = None
    director: str | None = None
    rating: int
    watched_at: datetime
    source: str
    watch_number: int
    total_watches: int


class WatchFeedPageDTO(BaseModel):
    """Paginated per-watch feed response."""

    page: int
    page_size: int
    total: int
    items: list[WatchTileDTO]


def _serialize_watch_tile(
    watch: WatchEventModel,
    entry: LibraryEntryModel,
    movie: MovieModel,
    watch_number: int,
) -> WatchTileDTO:
    return WatchTileDTO(
        watch_id=watch.id,
        entry_id=entry.id,
        movie_id=movie.id,
        tmdb_id=movie.tmdb_id,
        title=movie.title,
        year=movie.year,
        poster_url=movie.poster_url,
        genre_names=[TMDB_GENRE_NAMES.get(g, f"Genre {g}") for g in movie.genre_ids],
        runtime_minutes=movie.runtime_minutes,
        director=movie.director,
        rating=watch.rating,
        watched_at=normalize_utc(watch.watched_at),
        source=watch.source,
        watch_number=watch_number,
        total_watches=entry.watch_count,
    )


def _serialize_entry(entry: LibraryEntryModel, movie: MovieModel) -> LibraryEntryDTO:
    ordered_watches = sorted(
        entry.watches, key=lambda w: (normalize_utc(w.watched_at), w.id), reverse=True
    )
    return LibraryEntryDTO(
        id=entry.id,
        movie_id=movie.id,
        tmdb_id=movie.tmdb_id,
        title=movie.title,
        year=movie.year,
        poster_url=movie.poster_url,
        genre_names=[TMDB_GENRE_NAMES.get(g, f"Genre {g}") for g in movie.genre_ids],
        runtime_minutes=movie.runtime_minutes,
        director=movie.director,
        top_cast=list(movie.top_cast or []),
        overview=movie.overview,
        vote_average=movie.vote_average,
        vote_count=movie.vote_count,
        imdb_id=movie.imdb_id,
        budget=movie.budget,
        revenue=movie.revenue,
        current_rating=entry.current_rating,
        watch_count=entry.watch_count,
        first_watched_at=normalize_utc(entry.first_watched_at),
        last_watched_at=normalize_utc(entry.last_watched_at),
        watches=[
            WatchEventDTO(
                id=w.id,
                watched_at=normalize_utc(w.watched_at),
                rating=w.rating,
                source=w.source,
            )
            for w in ordered_watches
        ],
    )


def build_library_router(current_owner_dep: Callable[..., Awaitable[OwnerId]]) -> APIRouter:
    """Create the owner-scoped library and watch-event router."""
    router = APIRouter(prefix="/api/v1/library", tags=["library"])

    @router.post("/watches", response_model=LibraryEntryDTO, status_code=status.HTTP_201_CREATED)
    async def log_watch(
        request: Request,
        body: LogWatchRequestDTO,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> LibraryEntryDTO:
        port: MovieMetadataPort = request.app.state.movie_metadata_port
        catalog_movie = await port.get_movie(body.tmdb_id)
        if catalog_movie is None:
            raise NotFoundProblem(f"Movie tmdb_id={body.tmdb_id} not found in catalog.")
        movie_model = await upsert_from_catalog(session, catalog_movie)
        watched_at = body.watched_at or datetime.now(UTC)
        entry = await add_watch_to_library(
            session,
            owner_id=owner_id,
            movie=movie_model,
            rating=body.rating,
            watched_at=watched_at,
        )
        await session.commit()
        pair = await get_entry_by_id(session, owner_id, entry.id)
        assert pair is not None
        return _serialize_entry(pair[0], pair[1])

    @router.get("", response_model=LibraryPageDTO)
    async def list_library(
        page: int = Query(default=1, ge=1),
        page_size: int = Query(default=20, ge=1, le=100),
        sort: SortMode = Query(default="recent"),
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> LibraryPageDTO:
        rows, total = await list_library_entries(
            session, owner_id=owner_id, page=page, page_size=page_size, sort=sort
        )
        return LibraryPageDTO(
            page=page,
            page_size=page_size,
            total=total,
            items=[_serialize_entry(entry, movie) for entry, movie in rows],
        )

    @router.get("/watches", response_model=WatchFeedPageDTO)
    async def list_watches_feed(
        page: int = Query(default=1, ge=1),
        page_size: int = Query(default=20, ge=1, le=100),
        sort: WatchSortMode = Query(default="recent"),
        q: str | None = Query(default=None, max_length=120),
        rating: int | None = Query(default=None, ge=1, le=5),
        min_rating: int | None = Query(default=None, ge=1, le=5),
        genre_id: int | None = Query(default=None, ge=1),
        rewatches_only: bool = Query(default=False),
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> WatchFeedPageDTO:
        rows, total = await list_watch_events(
            session,
            owner_id=owner_id,
            page=page,
            page_size=page_size,
            sort=sort,
            filters=WatchFilterParams(
                q=q,
                rating=rating,
                min_rating=min_rating,
                genre_id=genre_id,
                rewatches_only=rewatches_only,
            ),
        )
        return WatchFeedPageDTO(
            page=page,
            page_size=page_size,
            total=total,
            items=[
                _serialize_watch_tile(watch, entry, movie, watch_num)
                for watch, entry, movie, watch_num in rows
            ],
        )

    @router.get("/rewatch-pick", response_model=LibraryEntryDTO)
    async def get_rewatch_pick(
        min_rating: int = Query(default=4, ge=1, le=5),
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> LibraryEntryDTO:
        picked = await pick_random_rewatch_candidate(
            session, owner_id=owner_id, min_rating=min_rating
        )
        if picked is None:
            raise NotFoundProblem("No qualifying high-rated movies found for a rewatch pick.")
        return _serialize_entry(picked[0], picked[1])

    @router.get("/{entry_id}", response_model=LibraryEntryDTO)
    async def get_library_entry(
        entry_id: str,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> LibraryEntryDTO:
        pair = await get_entry_by_id(session, owner_id, entry_id)
        if pair is None:
            raise NotFoundProblem(f"Library entry '{entry_id}' not found.")
        return _serialize_entry(pair[0], pair[1])

    @router.patch("/watches/{watch_id}", response_model=LibraryEntryDTO)
    async def edit_watch(
        watch_id: str,
        body: EditWatchRequestDTO,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> LibraryEntryDTO:
        pair = await update_watch_in_library(
            session,
            owner_id=owner_id,
            watch_id=watch_id,
            rating=body.rating,
            watched_at=body.watched_at,
        )
        if pair is None:
            raise NotFoundProblem(f"Watch '{watch_id}' not found.")
        await session.commit()
        refreshed = await get_entry_by_id(session, owner_id, pair[0].id)
        assert refreshed is not None
        return _serialize_entry(refreshed[0], refreshed[1])

    @router.delete("/watches/{watch_id}", status_code=status.HTTP_204_NO_CONTENT)
    async def delete_watch(
        watch_id: str,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> None:
        deleted = await delete_watch_from_library(session, owner_id=owner_id, watch_id=watch_id)
        if not deleted:
            raise NotFoundProblem(f"Watch '{watch_id}' not found.")
        await session.commit()

    @router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
    async def delete_library_entry(
        entry_id: str,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> None:
        pair = await get_entry_by_id(session, owner_id, entry_id)
        if pair is None:
            raise NotFoundProblem(f"Library entry '{entry_id}' not found.")
        await session.delete(pair[0])
        await session.commit()

    return router
