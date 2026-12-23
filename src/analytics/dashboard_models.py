"""Pure domain models for the time-scoped Bento analytics dashboard."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, date, datetime
from typing import Literal

from analytics.domain import GenreStat

DashboardScope = Literal["all", "rolling_12m", "year"]


@dataclass(frozen=True, slots=True)
class DashboardWatchSample:
    """Pure projection of a watch event joined with cached MovieModel & LibraryEntry columns."""

    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    watched_at: datetime
    rating: int
    genre_ids: tuple[int, ...] = ()
    runtime_minutes: int | None = None
    director: str | None = None
    top_cast: tuple[str, ...] = ()
    vote_average: float | None = None
    original_language: str | None = None
    watch_format: str | None = None
    is_favorite: bool = False
    tags: tuple[str, ...] = ()
    watched_with: tuple[str, ...] = ()
    budget: int | None = None
    revenue: int | None = None

    @property
    def watched_date(self) -> date:
        """Return UTC calendar date of the watch."""
        dt = self.watched_at
        utc_dt = dt.replace(tzinfo=UTC) if dt.tzinfo is None else dt.astimezone(UTC)
        return utc_dt.date()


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
    rating_mode: int | None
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
    user_rating: int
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

    rating: int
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
