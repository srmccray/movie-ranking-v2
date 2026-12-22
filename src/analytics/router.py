"""HTTP router for owner-scoped viewing analytics."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from datetime import UTC, date, datetime

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from analytics.domain import (
    WatchAnalyticsSample,
    compute_activity_days,
    compute_genre_breakdown,
    compute_rating_distribution,
    compute_summary_stats,
    rolling_year_bounds,
)
from catalog.domain import TMDB_GENRE_NAMES
from catalog.models import MovieModel
from core.database import get_db_session
from core.owner import OwnerId
from library.models import LibraryEntryModel, WatchEventModel


class StatsResponseDTO(BaseModel):
    """Overall viewing summary payload."""

    unique_movies: int
    total_watches: int
    total_rewatches: int
    average_rating: float
    total_runtime_minutes: int
    longest_streak_days: int


class ActivityDayDTO(BaseModel):
    """Single day count in the rolling-year activity heatmap."""

    date: date
    count: int


class ActivityResponseDTO(BaseModel):
    """Rolling-year daily watch activity payload."""

    start_date: date
    end_date: date
    activity: list[ActivityDayDTO]


class GenreStatDTO(BaseModel):
    """Per-genre watch count and average rating."""

    genre_id: int
    genre_name: str
    watch_count: int
    average_rating: float


class GenreResponseDTO(BaseModel):
    """Genre breakdown payload."""

    genres: list[GenreStatDTO]


class RatingBucketDTO(BaseModel):
    """Single 1..5 rating bucket."""

    rating: int
    count: int


class RatingDistributionResponseDTO(BaseModel):
    """Rating distribution payload across ratings 1..5."""

    distribution: list[RatingBucketDTO]


async def _load_owner_samples(
    session: AsyncSession, owner_id: OwnerId
) -> list[WatchAnalyticsSample]:
    stmt = (
        select(
            LibraryEntryModel.movie_id,
            WatchEventModel.watched_at,
            WatchEventModel.rating,
            MovieModel.genre_ids,
            MovieModel.runtime_minutes,
        )
        .join(LibraryEntryModel, LibraryEntryModel.id == WatchEventModel.library_entry_id)
        .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
        .where(WatchEventModel.owner_id == owner_id.value)
    )
    rows = (await session.execute(stmt)).all()
    return [
        WatchAnalyticsSample(
            movie_id=row[0],
            watched_at=row[1],
            rating=row[2],
            genre_ids=tuple(int(g) for g in (row[3] or [])),
            runtime_minutes=row[4],
        )
        for row in rows
    ]


def build_analytics_router(current_owner_dep: Callable[..., Awaitable[OwnerId]]) -> APIRouter:
    """Create the viewing analytics router."""
    router = APIRouter(prefix="/api/v1/analytics", tags=["analytics"])

    @router.get("/stats", response_model=StatsResponseDTO)
    async def get_stats(
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> StatsResponseDTO:
        samples = await _load_owner_samples(session, owner_id)
        stats = compute_summary_stats(samples)
        return StatsResponseDTO(
            unique_movies=stats.unique_movies,
            total_watches=stats.total_watches,
            total_rewatches=stats.total_rewatches,
            average_rating=stats.average_rating,
            total_runtime_minutes=stats.total_runtime_minutes,
            longest_streak_days=stats.longest_streak_days,
        )

    @router.get("/activity", response_model=ActivityResponseDTO)
    async def get_activity(
        today: date | None = Query(default=None),
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> ActivityResponseDTO:
        ref_date = today or datetime.now(UTC).date()
        start_date, end_date = rolling_year_bounds(ref_date)
        samples = await _load_owner_samples(session, owner_id)
        days = compute_activity_days(samples, start_date=start_date, end_date=end_date)
        return ActivityResponseDTO(
            start_date=start_date,
            end_date=end_date,
            activity=[ActivityDayDTO(date=d, count=c) for d, c in days],
        )

    @router.get("/genres", response_model=GenreResponseDTO)
    async def get_genres(
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> GenreResponseDTO:
        samples = await _load_owner_samples(session, owner_id)
        genres = compute_genre_breakdown(samples, TMDB_GENRE_NAMES)
        return GenreResponseDTO(
            genres=[
                GenreStatDTO(
                    genre_id=g.genre_id,
                    genre_name=g.genre_name,
                    watch_count=g.watch_count,
                    average_rating=g.average_rating,
                )
                for g in genres
            ]
        )

    @router.get("/ratings", response_model=RatingDistributionResponseDTO)
    async def get_ratings(
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> RatingDistributionResponseDTO:
        samples = await _load_owner_samples(session, owner_id)
        dist = compute_rating_distribution(samples)
        return RatingDistributionResponseDTO(
            distribution=[RatingBucketDTO(rating=r, count=c) for r, c in dist]
        )

    from analytics.dashboard_router import build_dashboard_router
    from analytics.drilldown_router import build_drilldown_router
    from analytics.wrapped_router import build_wrapped_router

    router.include_router(build_dashboard_router(current_owner_dep))
    router.include_router(build_drilldown_router(current_owner_dep))
    router.include_router(build_wrapped_router(current_owner_dep))
    return router
