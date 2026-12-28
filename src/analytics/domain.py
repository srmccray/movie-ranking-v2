"""Pure viewing analytics domain calculations over WatchEvent samples."""

from __future__ import annotations

from collections import Counter
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, datetime, timedelta

from core.time import utc_date


@dataclass(frozen=True, slots=True)
class AnalyticsWatchSample:
    """Canonical pure projection of a watch event joined with movie & entry metadata."""

    movie_id: str
    watched_at: datetime
    rating: float
    genre_ids: tuple[int, ...] = ()
    runtime_minutes: int | None = None
    title: str = ""
    year: int | None = None
    poster_url: str | None = None
    director: str | None = None
    top_cast: tuple[str, ...] = ()
    vote_average: float | None = None
    vote_count: int | None = None
    original_language: str | None = None
    watch_format: str | None = None
    watch_platform: str | None = None
    standout_aspects: tuple[str, ...] = ()
    has_exact_date: bool = True
    would_not_rewatch: bool = False
    is_favorite: bool = False
    tags: tuple[str, ...] = ()
    watched_with: tuple[str, ...] = ()
    budget: int | None = None
    revenue: int | None = None

    @property
    def watched_date(self) -> date:
        """Return UTC calendar date of the watch."""
        return utc_date(self.watched_at)


WatchAnalyticsSample = AnalyticsWatchSample


@dataclass(frozen=True, slots=True)
class SummaryStats:
    """Overall viewing summary including rewatch counts and streaks."""

    unique_movies: int
    total_watches: int
    total_rewatches: int
    average_rating: float
    total_runtime_minutes: int
    longest_streak_days: int


@dataclass(frozen=True, slots=True)
class GenreStat:
    """Aggregated watch count and average rating for a single genre."""

    genre_id: int
    genre_name: str
    watch_count: int
    average_rating: float


def rolling_year_bounds(today: date) -> tuple[date, date]:
    """Return [start_date, end_date] covering the rolling year through end of month."""
    rolling_start = date(today.year - 1, today.month, 1)
    start_date = rolling_start - timedelta(days=(rolling_start.weekday() + 1) % 7)
    if today.month == 12:
        end_date = date(today.year + 1, 1, 1) - timedelta(days=1)
    else:
        end_date = date(today.year, today.month + 1, 1) - timedelta(days=1)
    return start_date, end_date


def best_streak_window(dates: set[date]) -> tuple[date, date, int] | None:
    """Return (start_date, end_date, length) for the longest consecutive-day streak.

    Ties break in favor of the most recent consecutive window.
    """
    if not dates:
        return None
    ordered = sorted(dates)
    best_start = ordered[0]
    best_end = ordered[0]
    best_len = 1
    cur_start = ordered[0]
    cur_len = 1
    for idx in range(1, len(ordered)):
        if ordered[idx] - ordered[idx - 1] == timedelta(days=1):
            cur_len += 1
        else:
            cur_start = ordered[idx]
            cur_len = 1
        if cur_len >= best_len:
            best_len = cur_len
            best_start = cur_start
            best_end = ordered[idx]
    return best_start, best_end, best_len


def longest_streak(dates: set[date]) -> int:
    """Compute the longest consecutive-day viewing streak across UTC calendar dates."""
    win = best_streak_window(dates)
    return win[2] if win is not None else 0


def compute_summary_stats(samples: Sequence[WatchAnalyticsSample]) -> SummaryStats:
    """Compute summary viewing statistics across all watch samples."""
    if not samples:
        return SummaryStats(
            unique_movies=0,
            total_watches=0,
            total_rewatches=0,
            average_rating=0.0,
            total_runtime_minutes=0,
            longest_streak_days=0,
        )
    unique_movies = len({s.movie_id for s in samples})
    total_watches = len(samples)
    total_rewatches = max(0, total_watches - unique_movies)
    avg_rating = round(sum(s.rating for s in samples) / total_watches, 2)
    total_runtime = sum(s.runtime_minutes or 0 for s in samples)
    streak = longest_streak({s.watched_date for s in samples if s.has_exact_date})
    return SummaryStats(
        unique_movies=unique_movies,
        total_watches=total_watches,
        total_rewatches=total_rewatches,
        average_rating=avg_rating,
        total_runtime_minutes=total_runtime,
        longest_streak_days=streak,
    )


def compute_activity_days(
    samples: Sequence[WatchAnalyticsSample],
    *,
    start_date: date,
    end_date: date,
) -> list[tuple[date, int]]:
    """Count watches per UTC calendar day within [start_date, end_date]."""
    counts: Counter[date] = Counter()
    for sample in samples:
        if not sample.has_exact_date:
            continue
        day = sample.watched_date
        if start_date <= day <= end_date:
            counts[day] += 1
    return sorted(counts.items(), key=lambda pair: pair[0])


def compute_genre_breakdown(
    samples: Sequence[WatchAnalyticsSample],
    genre_names_map: dict[int, str],
) -> list[GenreStat]:
    """Compute per-genre watch counts and average ratings."""
    counts: Counter[int] = Counter()
    rating_sums: dict[int, float] = {}
    for sample in samples:
        for gid in set(sample.genre_ids):
            counts[gid] += 1
            rating_sums[gid] = rating_sums.get(gid, 0.0) + sample.rating
    stats = [
        GenreStat(
            genre_id=gid,
            genre_name=genre_names_map.get(gid, f"Genre {gid}"),
            watch_count=count,
            average_rating=round(rating_sums[gid] / count, 2),
        )
        for gid, count in counts.items()
    ]
    return sorted(stats, key=lambda g: (-g.watch_count, g.genre_name))


def compute_rating_distribution(samples: Sequence[WatchAnalyticsSample]) -> list[tuple[float, int]]:
    """Return deterministic (rating, count) pairs for half-star ratings 0.5 through 5.0."""
    counts: Counter[float] = Counter(round(float(s.rating) * 2.0) / 2.0 for s in samples)
    return [(step / 2.0, counts.get(step / 2.0, 0)) for step in range(1, 11)]
