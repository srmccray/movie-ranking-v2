"""Pure domain models for the time-scoped Bento analytics dashboard."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date
from typing import TYPE_CHECKING, Literal

if TYPE_CHECKING:
    from analytics.dashboard_recommendations import RecommendationsAnalytics

from analytics.domain import AnalyticsWatchSample, GenreStat

DashboardScope = Literal["all", "rolling_12m", "year"]
DashboardWatchSample = AnalyticsWatchSample


@dataclass(frozen=True, slots=True)
class AnchoredMovieStat:
    """Movie highlight or most-rewatched item anchored by movie_id and cached poster_url."""

    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    watches: int
    average_rating: float


@dataclass(frozen=True, slots=True)
class AnchoredPersonStat:
    """Director or cast leader anchored to a representative watched movie poster."""

    name: str
    watches: int
    average_rating: float
    anchor_movie_id: str
    anchor_title: str
    anchor_poster_url: str | None


@dataclass(frozen=True, slots=True)
class HeroSummary:
    """M2 6-KPI hero metrics computed over the active time scope."""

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
    most_rewatched_movie: AnchoredMovieStat | None


@dataclass(frozen=True, slots=True)
class DecadeStat:
    """Release decade breakdown."""

    decade: int
    label: str
    watches: int
    unique_movies: int
    average_rating: float


@dataclass(frozen=True, slots=True)
class CalibrationHighlight:
    """Underrated Gem or Hot Take comparing user rating to TMDB score."""

    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    user_rating: float
    tmdb_five_star: float
    delta: float


@dataclass(frozen=True, slots=True)
class CriticCalibration:
    """M4 user-vs-TMDB rating calibration."""

    mean_delta: float | None
    compared_count: int
    higher_pct: float
    aligned_pct: float
    lower_pct: float
    underrated_gem: CalibrationHighlight | None
    hot_take: CalibrationHighlight | None
    consensus_favorite: CalibrationHighlight | None


@dataclass(frozen=True, slots=True)
class MonthlyPacePoint:
    """Monthly watch count over a 12-month window."""

    month_key: str
    label: str
    watches: int


@dataclass(frozen=True, slots=True)
class WeekdayPoint:
    """Mon-Sun weekday watch cadence."""

    weekday_index: int
    label: str
    watches: int


@dataclass(frozen=True, slots=True)
class RatingDistributionPoint:
    """Rating bell-curve bucket (1..5 stars)."""

    rating: float
    count: int
    share_pct: float


@dataclass(frozen=True, slots=True)
class FormatBreakdownPoint:
    """Viewing venue format summary (theater, home, airplane)."""

    watch_format: str
    watches: int
    share_pct: float
    average_rating: float


@dataclass(frozen=True, slots=True)
class PlatformBreakdownPoint:
    """Streaming service or theatrical format summary."""

    platform: str
    watches: int
    share_pct: float
    average_rating: float


@dataclass(frozen=True, slots=True)
class StandoutAspectPoint:
    """Curated craft/vibe standout aspect summary."""

    aspect: str
    label: str
    watches: int
    share_pct: float
    average_rating: float


@dataclass(frozen=True, slots=True)
class RuntimeBucketPoint:
    """Runtime sweet-spot bucket."""

    label: str
    watches: int
    share_pct: float
    average_rating: float


@dataclass(frozen=True, slots=True)
class LanguagePoint:
    """World cinema original_language breakdown."""

    language: str
    watches: int
    share_pct: float
    average_rating: float = 0.0


@dataclass(frozen=True, slots=True)
class CompanionAnalytics:
    """Solo vs. Viewing Companions breakdown."""

    solo_watches: int
    crew_watches: int
    solo_pct: float
    crew_pct: float
    solo_avg_rating: float
    crew_avg_rating: float
    companions: tuple[AnchoredPersonStat, ...]


@dataclass(frozen=True, slots=True)
class BudgetTierStat:
    """Production budget tier breakdown."""

    tier_key: Literal["indie", "mid", "tentpole", "mega"]
    label: str
    watches: int
    share_pct: float
    average_rating: float


@dataclass(frozen=True, slots=True)
class BudgetScaleAnalytics:
    """Indie vs. Blockbuster production scale breakdown."""

    tiers: tuple[BudgetTierStat, ...]
    lowest_budget_gem: AnchoredMovieStat | None
    biggest_box_office: AnchoredMovieStat | None


@dataclass(frozen=True, slots=True)
class TagCountPoint:
    """Top library tag count."""

    tag: str
    watches: int


@dataclass(frozen=True, slots=True)
class DashboardReport:
    """Complete deterministic M1-M7 analytics dashboard report."""

    scope: DashboardScope
    selected_year: int | None
    available_years: tuple[int, ...]
    hero: HeroSummary
    activity_start_date: date
    activity_end_date: date
    activity_days: tuple[tuple[date, int], ...]
    monthly_pace: tuple[MonthlyPacePoint, ...]
    weekday_cadence: tuple[WeekdayPoint, ...]
    genres: tuple[GenreStat, ...]
    rating_distribution: tuple[RatingDistributionPoint, ...]
    decades: tuple[DecadeStat, ...]
    golden_decade: DecadeStat | None
    critic_calibration: CriticCalibration
    top_directors: tuple[AnchoredPersonStat, ...]
    top_cast: tuple[AnchoredPersonStat, ...]
    top_rewatched: tuple[AnchoredMovieStat, ...]
    formats: tuple[FormatBreakdownPoint, ...]
    runtime_buckets: tuple[RuntimeBucketPoint, ...]
    languages: tuple[LanguagePoint, ...]
    top_tags: tuple[TagCountPoint, ...]
    companions: CompanionAnalytics
    budget_scale: BudgetScaleAnalytics
    platforms: tuple[PlatformBreakdownPoint, ...] = ()
    standout_aspects: tuple[StandoutAspectPoint, ...] = ()
    recommendations: RecommendationsAnalytics | None = field(default=None)
