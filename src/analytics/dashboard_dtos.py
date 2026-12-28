"""Pydantic response DTOs and mapper for /api/v1/analytics/dashboard."""

from __future__ import annotations

from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, model_validator

from analytics.dashboard_models import DashboardReport, DashboardScope


class _AnalyticsDTO(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class ActivityDayDTO(_AnalyticsDTO):
    date: date
    count: int

    @model_validator(mode="before")
    @classmethod
    def _from_pair(cls, value: object) -> object:
        if isinstance(value, tuple) and len(value) == 2:
            return {"date": value[0], "count": value[1]}
        return value


class GenreStatDTO(_AnalyticsDTO):
    genre_id: int
    genre_name: str
    watch_count: int
    average_rating: float


class AnchoredMovieDTO(_AnalyticsDTO):
    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    watches: int
    average_rating: float


class AnchoredPersonDTO(_AnalyticsDTO):
    name: str
    watches: int
    average_rating: float
    anchor_movie_id: str
    anchor_title: str
    anchor_poster_url: str | None


class HeroSummaryDTO(_AnalyticsDTO):
    total_watches: int
    unique_movies: int
    total_hours: float
    average_runtime_minutes: int
    average_rating: float
    rating_mode: float | None
    total_rewatches: int
    rewatch_rate: float
    current_streak_days: int
    longest_streak_days: int
    favorites_count: int
    most_rewatched_movie: AnchoredMovieDTO | None


class DecadeStatDTO(_AnalyticsDTO):
    decade: int
    label: str
    watches: int
    unique_movies: int
    average_rating: float


class CalibrationHighlightDTO(_AnalyticsDTO):
    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    user_rating: float
    tmdb_five_star: float
    delta: float


class CriticCalibrationDTO(_AnalyticsDTO):
    mean_delta: float | None
    compared_count: int
    higher_pct: float
    aligned_pct: float
    lower_pct: float
    underrated_gem: CalibrationHighlightDTO | None
    hot_take: CalibrationHighlightDTO | None
    consensus_favorite: CalibrationHighlightDTO | None


class MonthlyPaceDTO(_AnalyticsDTO):
    month_key: str
    label: str
    watches: int


class WeekdayPointDTO(_AnalyticsDTO):
    weekday_index: int
    label: str
    watches: int


class RatingDistPointDTO(_AnalyticsDTO):
    rating: float
    count: int
    share_pct: float


class FormatBreakdownDTO(_AnalyticsDTO):
    watch_format: str
    watches: int
    share_pct: float
    average_rating: float


class PlatformBreakdownDTO(_AnalyticsDTO):
    platform: str
    watches: int
    share_pct: float
    average_rating: float


class StandoutAspectPointDTO(_AnalyticsDTO):
    aspect: str
    label: str
    watches: int
    share_pct: float
    average_rating: float


class RuntimeBucketDTO(_AnalyticsDTO):
    label: str
    watches: int
    share_pct: float
    average_rating: float


class LanguagePointDTO(_AnalyticsDTO):
    language: str
    watches: int
    share_pct: float
    average_rating: float


class TagCountDTO(_AnalyticsDTO):
    tag: str
    watches: int


class CompanionAnalyticsDTO(_AnalyticsDTO):
    solo_watches: int
    crew_watches: int
    solo_pct: float
    crew_pct: float
    solo_avg_rating: float
    crew_avg_rating: float
    companions: list[AnchoredPersonDTO]


class BudgetTierStatDTO(_AnalyticsDTO):
    tier_key: Literal["indie", "mid", "tentpole", "mega"]
    label: str
    watches: int
    share_pct: float
    average_rating: float


class BudgetScaleAnalyticsDTO(_AnalyticsDTO):
    tiers: list[BudgetTierStatDTO]
    lowest_budget_gem: AnchoredMovieDTO | None
    biggest_box_office: AnchoredMovieDTO | None


class RecommenderStatDTO(_AnalyticsDTO):
    name: str
    total_recommended: int
    watched_count: int
    unwatched_count: int
    hit_rate_pct: float
    watched_avg_rating: float | None
    top_movie: AnchoredMovieDTO | None


class RecommendationsAnalyticsDTO(_AnalyticsDTO):
    total_recommended: int = 0
    watched_count: int = 0
    unwatched_count: int = 0
    watched_pct: float = 0.0
    unwatched_pct: float = 0.0
    watched_avg_rating: float | None = None
    recommenders: list[RecommenderStatDTO] = []


class DashboardResponseDTO(_AnalyticsDTO):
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
    platforms: list[PlatformBreakdownDTO] = []
    standout_aspects: list[StandoutAspectPointDTO] = []
    recommendations: RecommendationsAnalyticsDTO = RecommendationsAnalyticsDTO()


def report_to_dto(report: DashboardReport) -> DashboardResponseDTO:
    """Convert pure DashboardReport dataclass into DashboardResponseDTO."""
    if report.recommendations is None:
        payload = {
            f: getattr(report, f) for f in report.__dataclass_fields__ if f != "recommendations"
        }
        payload["recommendations"] = RecommendationsAnalyticsDTO()
        return DashboardResponseDTO.model_validate(payload)
    return DashboardResponseDTO.model_validate(report)
