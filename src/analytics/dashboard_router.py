"""HTTP router for single-query M1-M7 time-scoped Bento analytics dashboard."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from datetime import UTC, date, datetime

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from analytics.dashboard import compute_dashboard_report
from analytics.dashboard_dtos import DashboardResponseDTO, report_to_dto
from analytics.dashboard_models import DashboardScope, DashboardWatchSample
from catalog.domain import TMDB_GENRE_NAMES
from catalog.models import MovieModel
from core.database import get_db_session
from core.owner import OwnerId
from library.models import LibraryEntryModel, WatchEventModel


async def load_dashboard_samples(
    session: AsyncSession, owner_id: OwnerId
) -> list[DashboardWatchSample]:
    """Load owner-scoped watch samples joined with cached MovieModel & LibraryEntry columns."""
    stmt = (
        select(
            MovieModel.id,
            MovieModel.title,
            MovieModel.year,
            MovieModel.poster_url,
            WatchEventModel.watched_at,
            WatchEventModel.rating,
            MovieModel.genre_ids,
            MovieModel.runtime_minutes,
            MovieModel.director,
            MovieModel.top_cast,
            MovieModel.vote_average,
            MovieModel.original_language,
            WatchEventModel.watch_format,
            LibraryEntryModel.is_favorite,
            LibraryEntryModel.tags,
            WatchEventModel.watched_with,
            MovieModel.budget,
            MovieModel.revenue,
        )
        .join(LibraryEntryModel, LibraryEntryModel.id == WatchEventModel.library_entry_id)
        .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
        .where(WatchEventModel.owner_id == owner_id.value)
    )
    rows = (await session.execute(stmt)).all()
    return [
        DashboardWatchSample(
            movie_id=str(r[0]),
            title=str(r[1]),
            year=int(r[2]) if r[2] is not None else None,
            poster_url=str(r[3]) if r[3] is not None else None,
            watched_at=r[4],
            rating=int(r[5]),
            genre_ids=tuple(int(g) for g in (r[6] or ())),
            runtime_minutes=int(r[7]) if r[7] is not None else None,
            director=str(r[8]) if r[8] is not None else None,
            top_cast=tuple(str(c) for c in (r[9] or ())),
            vote_average=float(r[10]) if r[10] is not None else None,
            original_language=str(r[11]) if r[11] is not None else None,
            watch_format=str(r[12]) if r[12] is not None else None,
            is_favorite=bool(r[13]),
            tags=tuple(str(t) for t in (r[14] or ())),
            watched_with=tuple(str(w) for w in (r[15] or ())),
            budget=int(r[16]) if r[16] is not None else None,
            revenue=int(r[17]) if r[17] is not None else None,
        )
        for r in rows
    ]


def build_dashboard_router(current_owner_dep: Callable[..., Awaitable[OwnerId]]) -> APIRouter:
    """Create the consolidated /api/v1/analytics/dashboard router."""
    router = APIRouter()

    @router.get("/dashboard", response_model=DashboardResponseDTO)
    async def get_dashboard(
        scope: DashboardScope = Query(default="all"),
        year: int | None = Query(default=None, ge=1900, le=2100),
        today: date | None = Query(default=None),
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> DashboardResponseDTO:
        ref_date = today or datetime.now(UTC).date()
        samples = await load_dashboard_samples(session, owner_id)
        report = compute_dashboard_report(
            samples,
            scope=scope,
            requested_year=year,
            reference_date=ref_date,
            genre_names_map=TMDB_GENRE_NAMES,
        )
        return report_to_dto(report)

    return router
