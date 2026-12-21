"""HTTP router for owner-scoped Year-in-Review (Wrapped) analytics."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from analytics.router import GenreStatDTO
from analytics.wrapped import WrappedScope, WrappedWatchSample, compute_wrapped_report
from catalog.domain import TMDB_GENRE_NAMES
from catalog.models import MovieModel
from core.database import get_db_session
from core.owner import OwnerId
from library.models import LibraryEntryModel, WatchEventModel


class PeakMonthDTO(BaseModel):
    month: int
    month_name: str
    watch_count: int


class CinephileArchetypeDTO(BaseModel):
    title: str
    tagline: str


class PersonStatDTO(BaseModel):
    name: str
    watch_count: int
    average_rating: float


class EraSpanDTO(BaseModel):
    oldest_year: int
    oldest_title: str
    newest_year: int
    newest_title: str


class MovieHighlightDTO(BaseModel):
    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    metric_label: str


class FormatCountDTO(BaseModel):
    watch_format: str
    count: int


class PodiumMovieDTO(BaseModel):
    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    rating: int
    is_favorite: bool
    watch_count: int


class WrappedResponseDTO(BaseModel):
    """Year-in-Review Wrapped payload."""

    selected_year: int | None
    scope: WrappedScope
    available_years: list[int]
    total_watches: int
    unique_movies: int
    total_rewatches: int
    total_runtime_minutes: int
    total_hours: float
    average_rating: float
    longest_streak_days: int
    peak_month: PeakMonthDTO | None
    genres: list[GenreStatDTO]
    archetype: CinephileArchetypeDTO
    top_directors: list[PersonStatDTO]
    top_cast: list[PersonStatDTO]
    era_span: EraSpanDTO | None
    biggest_blockbuster: MovieHighlightDTO | None
    hidden_gem: MovieHighlightDTO | None
    format_breakdown: list[FormatCountDTO]
    podium: list[PodiumMovieDTO]
    slides_available: list[str]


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
        return WrappedResponseDTO(
            selected_year=report.selected_year,
            scope=report.scope,
            available_years=list(report.available_years),
            total_watches=report.total_watches,
            unique_movies=report.unique_movies,
            total_rewatches=report.total_rewatches,
            total_runtime_minutes=report.total_runtime_minutes,
            total_hours=report.total_hours,
            average_rating=report.average_rating,
            longest_streak_days=report.longest_streak_days,
            peak_month=(
                PeakMonthDTO(
                    month=report.peak_month.month,
                    month_name=report.peak_month.month_name,
                    watch_count=report.peak_month.watch_count,
                )
                if report.peak_month
                else None
            ),
            genres=[
                GenreStatDTO(
                    genre_id=g.genre_id,
                    genre_name=g.genre_name,
                    watch_count=g.watch_count,
                    average_rating=g.average_rating,
                )
                for g in report.genres
            ],
            archetype=CinephileArchetypeDTO(
                title=report.archetype.title,
                tagline=report.archetype.tagline,
            ),
            top_directors=[
                PersonStatDTO(
                    name=p.name, watch_count=p.watch_count, average_rating=p.average_rating
                )
                for p in report.top_directors
            ],
            top_cast=[
                PersonStatDTO(
                    name=p.name, watch_count=p.watch_count, average_rating=p.average_rating
                )
                for p in report.top_cast
            ],
            era_span=(
                EraSpanDTO(
                    oldest_year=report.era_span.oldest_year,
                    oldest_title=report.era_span.oldest_title,
                    newest_year=report.era_span.newest_year,
                    newest_title=report.era_span.newest_title,
                )
                if report.era_span
                else None
            ),
            biggest_blockbuster=(
                MovieHighlightDTO(
                    movie_id=report.biggest_blockbuster.movie_id,
                    title=report.biggest_blockbuster.title,
                    year=report.biggest_blockbuster.year,
                    poster_url=report.biggest_blockbuster.poster_url,
                    metric_label=report.biggest_blockbuster.metric_label,
                )
                if report.biggest_blockbuster
                else None
            ),
            hidden_gem=(
                MovieHighlightDTO(
                    movie_id=report.hidden_gem.movie_id,
                    title=report.hidden_gem.title,
                    year=report.hidden_gem.year,
                    poster_url=report.hidden_gem.poster_url,
                    metric_label=report.hidden_gem.metric_label,
                )
                if report.hidden_gem
                else None
            ),
            format_breakdown=[
                FormatCountDTO(watch_format=f.watch_format, count=f.count)
                for f in report.format_breakdown
            ],
            podium=[
                PodiumMovieDTO(
                    movie_id=m.movie_id,
                    title=m.title,
                    year=m.year,
                    poster_url=m.poster_url,
                    rating=m.rating,
                    is_favorite=m.is_favorite,
                    watch_count=m.watch_count,
                )
                for m in report.podium
            ],
            slides_available=list(report.slides_available),
        )

    return router
