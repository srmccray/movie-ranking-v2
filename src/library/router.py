"""Library HTTP router for logging watches, rewatches, listing, editing, and deleting."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from catalog.models import MovieModel, upsert_from_catalog
from catalog.ports import MovieMetadataPort
from core.database import get_db_session
from core.errors import NotFoundProblem, ValidationProblem
from core.owner import OwnerId
from library.bulk_router import build_bulk_router
from library.detail_router import build_movie_detail_router
from library.domain import MissingDetailFilter, StandoutAspect, WatchFormat, normalize_rating
from library.export_router import build_export_router
from library.queries import (
    WatchFilterParams,
    WatchSortMode,
    pick_random_rewatch_candidate,
    query_owner_vocabulary,
    query_recommended_by_map,
    query_watch_events,
)
from library.ranking_router import build_ranking_router
from library.repository import (
    add_watch_to_library,
    delete_watch_from_library,
    update_watch_in_library,
)
from library.schemas import (
    EditWatchRequestDTO,
    LibraryEntryDTO,
    LibraryVocabularyDTO,
    LogWatchRequestDTO,
    VocabularyItemDTO,
    WatchFeedPageDTO,
    serialize_entry,
    serialize_watch_tile,
)
from library.vocabulary_router import build_vocabulary_router
from library.watchlist_repository import sync_watch_recommendation_provenance
from library.watchlist_router import build_watchlist_router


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
    router.include_router(build_watchlist_router(current_owner_dep))
    router.include_router(build_export_router(current_owner_dep))
    router.include_router(build_ranking_router(current_owner_dep))
    router.include_router(build_vocabulary_router(current_owner_dep))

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
                watch_platform=body.watch_platform,
                standout_aspects=body.standout_aspects,
                has_exact_date=body.has_exact_date,
                watched_with=body.watched_with,
                is_favorite=body.is_favorite,
                tags=body.tags,
            )
            recs = await sync_watch_recommendation_provenance(
                session,
                owner_id=owner_id,
                movie_id=movie_model.id,
                recommended_by=body.recommended_by,
                replace=False,
                fallback_recommended_at=watched_at,
            )
        except ValueError as exc:
            raise ValidationProblem(str(exc)) from exc
        await session.commit()
        return serialize_entry(entry, movie_model, recommended_by=recs)

    @router.get("/watches", response_model=WatchFeedPageDTO)
    async def list_watches_feed(
        page: int = Query(default=1, ge=1),
        page_size: int = Query(default=20, ge=1, le=100),
        sort: WatchSortMode = Query(default="recent"),
        q: str | None = Query(default=None, max_length=120),
        rating: float | None = Query(default=None, ge=0.5, le=5.0),
        min_rating: float | None = Query(default=None, ge=0.5, le=5.0),
        genre_id: int | None = Query(default=None, ge=1),
        rewatches_only: bool = Query(default=False),
        favorites_only: bool = Query(default=False),
        tag: str | None = Query(default=None, max_length=64),
        watched_with: str | None = Query(default=None, max_length=64),
        watch_format: WatchFormat | None = Query(default=None),
        watch_platform: str | None = Query(default=None, max_length=48),
        standout_aspect: StandoutAspect | None = Query(default=None),
        has_exact_date: bool | None = Query(default=None),
        missing: MissingDetailFilter | None = Query(default=None),
        exclude_would_not_rewatch: bool = Query(default=False),
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> WatchFeedPageDTO:
        try:
            norm_rating = normalize_rating(rating) if rating is not None else None
            norm_min_rating = normalize_rating(min_rating) if min_rating is not None else None
        except ValueError as exc:
            raise ValidationProblem(str(exc)) from exc
        rows, total = await query_watch_events(
            session,
            owner_id=owner_id,
            page=page,
            page_size=page_size,
            sort=sort,
            filters=WatchFilterParams(
                q=q,
                rating=norm_rating,
                min_rating=norm_min_rating,
                genre_id=genre_id,
                rewatches_only=rewatches_only,
                favorites_only=favorites_only,
                tag=tag,
                watched_with=watched_with,
                watch_format=watch_format,
                watch_platform=watch_platform,
                standout_aspect=standout_aspect,
                has_exact_date=has_exact_date,
                missing=missing,
                exclude_would_not_rewatch=exclude_would_not_rewatch,
            ),
        )
        rec_map = await query_recommended_by_map(
            session,
            owner_id=owner_id,
            movie_ids=[movie.id for _, _, movie, _ in rows],
        )
        return WatchFeedPageDTO(
            page=page,
            page_size=page_size,
            total=total,
            items=[
                serialize_watch_tile(
                    watch,
                    entry,
                    movie,
                    watch_num,
                    recommended_by=rec_map.get(movie.id, ()),
                )
                for watch, entry, movie, watch_num in rows
            ],
        )

    @router.get("/rewatch-pick", response_model=LibraryEntryDTO)
    async def get_rewatch_pick(
        min_rating: float = Query(default=4.0, ge=0.5, le=5.0),
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> LibraryEntryDTO:
        try:
            norm_min = normalize_rating(min_rating)
        except ValueError as exc:
            raise ValidationProblem(str(exc)) from exc
        picked = await pick_random_rewatch_candidate(
            session, owner_id=owner_id, min_rating=norm_min
        )
        if picked is None:
            raise NotFoundProblem("No qualifying high-rated movies found for a rewatch pick.")
        rec_map = await query_recommended_by_map(
            session, owner_id=owner_id, movie_ids=[picked[1].id]
        )
        return serialize_entry(picked[0], picked[1], recommended_by=rec_map.get(picked[1].id, ()))

    @router.get("/vocabulary", response_model=LibraryVocabularyDTO)
    async def get_library_vocabulary(
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> LibraryVocabularyDTO:
        tags, watched_with, wl_tags, wl_recs, watch_platforms = await query_owner_vocabulary(
            session, owner_id=owner_id
        )
        return LibraryVocabularyDTO(
            tags=[VocabularyItemDTO(value=v, count=c) for v, c in tags],
            watched_with=[VocabularyItemDTO(value=v, count=c) for v, c in watched_with],
            watchlist_tags=[VocabularyItemDTO(value=v, count=c) for v, c in wl_tags],
            recommended_by=[VocabularyItemDTO(value=v, count=c) for v, c in wl_recs],
            watch_platforms=[VocabularyItemDTO(value=v, count=c) for v, c in watch_platforms],
        )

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
                watch_platform=body.watch_platform,
                watch_platform_provided="watch_platform" in body.model_fields_set,
                standout_aspects=body.standout_aspects,
                has_exact_date=body.has_exact_date,
                watched_with=body.watched_with,
                is_favorite=body.is_favorite,
                tags=body.tags,
            )
        except ValueError as exc:
            raise ValidationProblem(str(exc)) from exc
        if pair is None:
            raise NotFoundProblem(f"Watch '{watch_id}' not found.")
        try:
            recs = await sync_watch_recommendation_provenance(
                session,
                owner_id=owner_id,
                movie_id=pair[1].id,
                recommended_by=(
                    body.recommended_by if "recommended_by" in body.model_fields_set else None
                ),
                replace=True,
                fallback_recommended_at=pair[0].first_watched_at,
            )
        except ValueError as exc:
            raise ValidationProblem(str(exc)) from exc
        await session.commit()
        return serialize_entry(pair[0], pair[1], recommended_by=recs)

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

    return router
