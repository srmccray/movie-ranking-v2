"""HTTP router for single-query M1-M7 time-scoped Bento analytics dashboard."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from dataclasses import asdict
from datetime import UTC, date, datetime

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from analytics.dashboard import compute_dashboard_report
from analytics.dashboard_models import DashboardScope, DashboardWatchSample
from analytics.router import ActivityDayDTO, GenreStatDTO
from catalog.domain import TMDB_GENRE_NAMES
from catalog.models import MovieModel
from core.database import get_db_session
from core.owner import OwnerId
from library.models import LibraryEntryModel, WatchEventModel


class AnchoredMovieDTO(BaseModel):
    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    watches: int
    average_rating: float


class AnchoredPersonDTO(BaseModel):
    name: str
    watches: int
    average_rating: float
    anchor_movie_id: str
    anchor_title: str
    anchor_poster_url: str | None


class HeroSummaryDTO(BaseModel):
    total_watches: int
    unique_movies: int
    total_hours: float
    average_runtime_minutes: int
    average_rating: float
    rating_mode: int | None
    total_rewatches: int
    rewatch_rate: float
    current_streak_days: int
    longest_streak_days: int
    favorites_count: int
    most_rewatched_movie: AnchoredMovieDTO | None


class DecadeStatDTO(BaseModel):
    decade: int
    label: str
    watches: int
    unique_movies: int
    average_rating: float


class CalibrationHighlightDTO(BaseModel):
    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    user_rating: int
    tmdb_five_star: float
    delta: float


class CriticCalibrationDTO(BaseModel):
    mean_delta: float | None
    compared_count: int
    underrated_gem: CalibrationHighlightDTO | None
    hot_take: CalibrationHighlightDTO | None


class MonthlyPaceDTO(BaseModel):
    month_key: str
    label: str
    watches: int


class WeekdayPointDTO(BaseModel):
    weekday_index: int
    label: str
    watches: int


class RatingDistPointDTO(BaseModel):
    rating: int
    count: int
    share_pct: float


class FormatBreakdownDTO(BaseModel):
    watch_format: str
    watches: int
    share_pct: float
    average_rating: float


class RuntimeBucketDTO(BaseModel):
    label: str
    watches: int
    share_pct: float
    average_rating: float


class LanguagePointDTO(BaseModel):
    language: str
    watches: int
    share_pct: float


class TagCountDTO(BaseModel):
    tag: str
    watches: int


class DashboardResponseDTO(BaseModel):
    """Consolidated M1-M7 Bento analytics payload."""

    scope: DashboardScope
    selected_year: int | None
    available_years: list[int]
    hero: HeroSummaryDTO
    activity_start_date: date
    activity_end_date: date
    activity_days: list[ActivityDayDTO]
    monthly_pace: list[MonthlyPaceDTO]
    weekday_cadence: list[WeekdayPointDTO]
    genres: list[GenreStatDTO]
    rating_distribution: list[RatingDistPointDTO]
    decades: list[DecadeStatDTO]
    golden_decade: DecadeStatDTO | None
    critic_calibration: CriticCalibrationDTO
    top_directors: list[AnchoredPersonDTO]
    top_cast: list[AnchoredPersonDTO]
    top_rewatched: list[AnchoredMovieDTO]
    formats: list[FormatBreakdownDTO]
    runtime_buckets: list[RuntimeBucketDTO]
    languages: list[LanguagePointDTO]
    top_tags: list[TagCountDTO]


async def _load_dashboard_samples(
    session: AsyncSession, owner_id: OwnerId
) -> list[DashboardWatchSample]:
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
        samples = await _load_dashboard_samples(session, owner_id)
        report = compute_dashboard_report(
            samples,
            scope=scope,
            requested_year=year,
            reference_date=ref_date,
            genre_names_map=TMDB_GENRE_NAMES,
        )
        return DashboardResponseDTO(
            scope=report.scope,
            selected_year=report.selected_year,
            available_years=list(report.available_years),
            hero=HeroSummaryDTO(
                total_watches=report.hero.total_watches,
                unique_movies=report.hero.unique_movies,
                total_hours=report.hero.total_hours,
                average_runtime_minutes=report.hero.average_runtime_minutes,
                average_rating=report.hero.average_rating,
                rating_mode=report.hero.rating_mode,
                total_rewatches=report.hero.total_rewatches,
                rewatch_rate=report.hero.rewatch_rate,
                current_streak_days=report.hero.current_streak_days,
                longest_streak_days=report.hero.longest_streak_days,
                favorites_count=report.hero.favorites_count,
                most_rewatched_movie=(
                    AnchoredMovieDTO(**asdict(report.hero.most_rewatched_movie))
                    if report.hero.most_rewatched_movie
                    else None
                ),
            ),
            activity_start_date=report.activity_start_date,
            activity_end_date=report.activity_end_date,
            activity_days=[ActivityDayDTO(date=d, count=c) for d, c in report.activity_days],
            monthly_pace=[MonthlyPaceDTO(**asdict(p)) for p in report.monthly_pace],
            weekday_cadence=[WeekdayPointDTO(**asdict(w)) for w in report.weekday_cadence],
            genres=[
                GenreStatDTO(
                    genre_id=g.genre_id,
                    genre_name=g.genre_name,
                    watch_count=g.watch_count,
                    average_rating=g.average_rating,
                )
                for g in report.genres
            ],
            rating_distribution=[
                RatingDistPointDTO(**asdict(r)) for r in report.rating_distribution
            ],
            decades=[DecadeStatDTO(**asdict(d)) for d in report.decades],
            golden_decade=(
                DecadeStatDTO(**asdict(report.golden_decade)) if report.golden_decade else None
            ),
            critic_calibration=CriticCalibrationDTO(
                mean_delta=report.critic_calibration.mean_delta,
                compared_count=report.critic_calibration.compared_count,
                underrated_gem=(
                    CalibrationHighlightDTO(**asdict(report.critic_calibration.underrated_gem))
                    if report.critic_calibration.underrated_gem
                    else None
                ),
                hot_take=(
                    CalibrationHighlightDTO(**asdict(report.critic_calibration.hot_take))
                    if report.critic_calibration.hot_take
                    else None
                ),
            ),
            top_directors=[AnchoredPersonDTO(**asdict(p)) for p in report.top_directors],
            top_cast=[AnchoredPersonDTO(**asdict(p)) for p in report.top_cast],
            top_rewatched=[AnchoredMovieDTO(**asdict(m)) for m in report.top_rewatched],
            formats=[FormatBreakdownDTO(**asdict(f)) for f in report.formats],
            runtime_buckets=[RuntimeBucketDTO(**asdict(r)) for r in report.runtime_buckets],
            languages=[LanguagePointDTO(**asdict(lang)) for lang in report.languages],
            top_tags=[TagCountDTO(**asdict(t)) for t in report.top_tags],
        )

    return router
