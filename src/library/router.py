"""Library HTTP router for logging watches, rewatches, listing, editing, and deleting."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from catalog.models import MovieModel, upsert_from_catalog
from catalog.ports import MovieMetadataPort
from core.database import get_db_session
from core.errors import NotFoundProblem
from core.owner import OwnerId
from library.bulk_router import build_bulk_router
from library.detail_router import build_movie_detail_router
from library.domain import WatchFormat
from library.queries import (
    WatchFilterParams,
    pick_random_rewatch_candidate,
    query_owner_vocabulary,
)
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
from library.schemas import (
    EditWatchRequestDTO,
    LibraryEntryDTO,
    LibraryPageDTO,
    LibraryVocabularyDTO,
    LogWatchRequestDTO,
    VocabularyItemDTO,
    WatchFeedPageDTO,
    serialize_entry,
    serialize_watch_tile,
)


def _has_rich_metadata(movie: MovieModel | None) -> bool:
    return (
        movie is not None
        and movie.runtime_minutes is not None
        and movie.director is not None
        and movie.overview is not None
    )


def build_library_router(current_owner_dep: Callable[..., Awaitable[OwnerId]]) -> APIRouter:
    """Create the owner-scoped library and watch-event router."""
    router = APIRouter(prefix="/api/v1/library", tags=["library"])
    router.include_router(build_bulk_router(current_owner_dep))
    router.include_router(build_movie_detail_router(current_owner_dep))

    @router.post("/watches", response_model=LibraryEntryDTO, status_code=status.HTTP_201_CREATED)
    async def log_watch(
        request: Request,
        body: LogWatchRequestDTO,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> LibraryEntryDTO:
        existing_movie = await session.scalar(
            select(MovieModel).where(MovieModel.tmdb_id == body.tmdb_id)
        )
        if _has_rich_metadata(existing_movie):
            assert existing_movie is not None
            movie_model = existing_movie
        else:
            port: MovieMetadataPort = request.app.state.movie_metadata_port
            catalog_movie = await port.get_movie(body.tmdb_id)
            if catalog_movie is None:
                raise NotFoundProblem(f"Movie tmdb_id={body.tmdb_id} not found in catalog.")
            movie_model = await upsert_from_catalog(session, catalog_movie)

        watched_at = body.watched_at or datetime.now(UTC)
        try:
            entry = await add_watch_to_library(
                session,
                owner_id=owner_id,
                movie=movie_model,
                rating=body.rating,
                watched_at=watched_at,
                notes=body.notes,
                would_not_rewatch=body.would_not_rewatch,
                watch_format=body.watch_format,
                watched_with=body.watched_with,
                is_favorite=body.is_favorite,
                tags=body.tags,
            )
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
            ) from exc
        await session.commit()
        pair = await get_entry_by_id(session, owner_id, entry.id)
        assert pair is not None
        return serialize_entry(pair[0], pair[1])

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
            items=[serialize_entry(entry, movie) for entry, movie in rows],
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
        favorites_only: bool = Query(default=False),
        tag: str | None = Query(default=None, max_length=64),
        watched_with: str | None = Query(default=None, max_length=64),
        watch_format: WatchFormat | None = Query(default=None),
        exclude_would_not_rewatch: bool = Query(default=False),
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
                favorites_only=favorites_only,
                tag=tag,
                watched_with=watched_with,
                watch_format=watch_format,
                exclude_would_not_rewatch=exclude_would_not_rewatch,
            ),
        )
        return WatchFeedPageDTO(
            page=page,
            page_size=page_size,
            total=total,
            items=[
                serialize_watch_tile(watch, entry, movie, watch_num)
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
        return serialize_entry(picked[0], picked[1])

    @router.get("/vocabulary", response_model=LibraryVocabularyDTO)
    async def get_library_vocabulary(
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> LibraryVocabularyDTO:
        tags, watched_with = await query_owner_vocabulary(session, owner_id=owner_id)
        return LibraryVocabularyDTO(
            tags=[VocabularyItemDTO(value=v, count=c) for v, c in tags],
            watched_with=[VocabularyItemDTO(value=v, count=c) for v, c in watched_with],
        )

    @router.get("/{entry_id}", response_model=LibraryEntryDTO)
    async def get_library_entry(
        entry_id: str,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> LibraryEntryDTO:
        pair = await get_entry_by_id(session, owner_id, entry_id)
        if pair is None:
            raise NotFoundProblem(f"Library entry '{entry_id}' not found.")
        return serialize_entry(pair[0], pair[1])

    @router.patch("/watches/{watch_id}", response_model=LibraryEntryDTO)
    async def edit_watch(
        watch_id: str,
        body: EditWatchRequestDTO,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> LibraryEntryDTO:
        try:
            pair = await update_watch_in_library(
                session,
                owner_id=owner_id,
                watch_id=watch_id,
                rating=body.rating,
                watched_at=body.watched_at,
                notes=body.notes,
                notes_provided="notes" in body.model_fields_set,
                would_not_rewatch=body.would_not_rewatch,
                watch_format=body.watch_format,
                watch_format_provided="watch_format" in body.model_fields_set,
                watched_with=body.watched_with,
                is_favorite=body.is_favorite,
                tags=body.tags,
            )
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
            ) from exc
        if pair is None:
            raise NotFoundProblem(f"Watch '{watch_id}' not found.")
        await session.commit()
        refreshed = await get_entry_by_id(session, owner_id, pair[0].id)
        assert refreshed is not None
        return serialize_entry(refreshed[0], refreshed[1])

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
