"""HTTP router for owner-scoped Year-in-Review (Wrapped) analytics."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from analytics.wrapped import WrappedScope, WrappedWatchSample, compute_wrapped_report
from analytics.wrapped_dtos import WrappedResponseDTO, wrapped_report_to_dto
from catalog.domain import TMDB_GENRE_NAMES
from catalog.models import MovieModel
from core.database import get_db_session
from core.owner import OwnerId
from library.models import LibraryEntryModel, WatchEventModel


async def _load_wrapped_samples(
    session: AsyncSession, owner_id: OwnerId
) -> list[WrappedWatchSample]:
    stmt = (
        select(
            LibraryEntryModel.movie_id,
            MovieModel.title,
            MovieModel.year,
            MovieModel.poster_url,
            WatchEventModel.watched_at,
            WatchEventModel.rating,
            MovieModel.runtime_minutes,
            MovieModel.genre_ids,
            MovieModel.director,
            MovieModel.top_cast,
            MovieModel.budget,
            MovieModel.vote_count,
            WatchEventModel.watch_format,
            LibraryEntryModel.is_favorite,
            MovieModel.vote_average,
            MovieModel.original_language,
            WatchEventModel.would_not_rewatch,
            WatchEventModel.watched_with,
            LibraryEntryModel.tags,
        )
        .join(LibraryEntryModel, LibraryEntryModel.id == WatchEventModel.library_entry_id)
        .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
        .where(WatchEventModel.owner_id == owner_id.value)
    )
    rows = (await session.execute(stmt)).all()
    return [
        WrappedWatchSample(
            movie_id=row[0],
            title=row[1],
            year=row[2],
            poster_url=row[3],
            watched_at=row[4],
            rating=row[5],
            runtime_minutes=row[6],
            genre_ids=tuple(int(g) for g in (row[7] or [])),
            director=row[8],
            top_cast=tuple(str(c) for c in (row[9] or [])),
            budget=row[10],
            vote_count=row[11],
            watch_format=row[12],
            is_favorite=bool(row[13]),
            vote_average=float(row[14]) if row[14] is not None else None,
            original_language=str(row[15]) if row[15] is not None else None,
            would_not_rewatch=bool(row[16]),
            watched_with=tuple(str(w) for w in (row[17] or [])),
            tags=tuple(str(t) for t in (row[18] or [])),
        )
        for row in rows
    ]


def build_wrapped_router(current_owner_dep: Callable[..., Awaitable[OwnerId]]) -> APIRouter:
    """Create the Year-in-Review Wrapped router."""
    router = APIRouter()

    @router.get("/wrapped", response_model=WrappedResponseDTO)
    async def get_wrapped(
        year: int | None = Query(default=None, ge=1900, le=2100),
        scope: WrappedScope = Query(default="year"),
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> WrappedResponseDTO:
        samples = await _load_wrapped_samples(session, owner_id)
        report = compute_wrapped_report(
            samples,
            requested_year=year,
            scope=scope,
            genre_names_map=TMDB_GENRE_NAMES,
            default_year=datetime.now(UTC).year,
        )
        return wrapped_report_to_dto(report)

    return router
