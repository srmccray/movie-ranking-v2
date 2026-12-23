"""Pydantic response DTOs and mapper for /api/v1/analytics/dashboard."""

from __future__ import annotations

from dataclasses import asdict
from datetime import date
from typing import Literal

from pydantic import BaseModel

from analytics.dashboard_models import DashboardReport, DashboardScope
from analytics.router import ActivityDayDTO, GenreStatDTO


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
    higher_pct: float
    aligned_pct: float
    lower_pct: float
    underrated_gem: CalibrationHighlightDTO | None
    hot_take: CalibrationHighlightDTO | None
    consensus_favorite: CalibrationHighlightDTO | None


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
    average_rating: float


class TagCountDTO(BaseModel):
    tag: str
    watches: int


class CompanionAnalyticsDTO(BaseModel):
    solo_watches: int
    crew_watches: int
    solo_pct: float
    crew_pct: float
    solo_avg_rating: float
    crew_avg_rating: float
    companions: list[AnchoredPersonDTO]


class BudgetTierStatDTO(BaseModel):
    tier_key: Literal["indie", "mid", "tentpole", "mega"]
    label: str
    watches: int
    share_pct: float
    average_rating: float


class BudgetScaleAnalyticsDTO(BaseModel):
    tiers: list[BudgetTierStatDTO]
    lowest_budget_gem: AnchoredMovieDTO | None
    biggest_box_office: AnchoredMovieDTO | None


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
    companions: CompanionAnalyticsDTO
    budget_scale: BudgetScaleAnalyticsDTO


def report_to_dto(report: DashboardReport) -> DashboardResponseDTO:
    """Convert pure DashboardReport dataclass into DashboardResponseDTO."""
    cal = report.critic_calibration
    comp = report.companions
    scale = report.budget_scale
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
            mean_delta=cal.mean_delta,
            compared_count=cal.compared_count,
            higher_pct=cal.higher_pct,
            aligned_pct=cal.aligned_pct,
            lower_pct=cal.lower_pct,
            underrated_gem=(
                CalibrationHighlightDTO(**asdict(cal.underrated_gem))
                if cal.underrated_gem
                else None
            ),
            hot_take=CalibrationHighlightDTO(**asdict(cal.hot_take)) if cal.hot_take else None,
            consensus_favorite=(
                CalibrationHighlightDTO(**asdict(cal.consensus_favorite))
                if cal.consensus_favorite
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
        companions=CompanionAnalyticsDTO(
            solo_watches=comp.solo_watches,
            crew_watches=comp.crew_watches,
            solo_pct=comp.solo_pct,
            crew_pct=comp.crew_pct,
            solo_avg_rating=comp.solo_avg_rating,
            crew_avg_rating=comp.crew_avg_rating,
            companions=[AnchoredPersonDTO(**asdict(p)) for p in comp.companions],
        ),
        budget_scale=BudgetScaleAnalyticsDTO(
            tiers=[BudgetTierStatDTO(**asdict(t)) for t in scale.tiers],
            lowest_budget_gem=(
                AnchoredMovieDTO(**asdict(scale.lowest_budget_gem))
                if scale.lowest_budget_gem
                else None
            ),
            biggest_box_office=(
                AnchoredMovieDTO(**asdict(scale.biggest_box_office))
                if scale.biggest_box_office
                else None
            ),
        ),
    )
