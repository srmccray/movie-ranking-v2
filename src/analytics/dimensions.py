"""Shared pure dimension calculators and time-scope helpers for Analytics & Wrapped."""

from __future__ import annotations

from collections import Counter, defaultdict
from collections.abc import Sequence
from datetime import date
from typing import Literal

from analytics.domain import AnalyticsWatchSample, longest_streak, rolling_year_bounds

RUNTIME_BUCKETS: tuple[tuple[str, int, int], ...] = (
    ("<90m", 0, 89),
    ("90-119m", 90, 119),
    ("120-149m", 120, 149),
    ("150m+", 150, 10_000),
)

WEEKDAY_ABBR: tuple[str, ...] = ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")


def apportion_percentages(counts: Sequence[int], *, decimals: int = 1) -> tuple[float, ...]:
    """Apportion non-negative counts into percentages summing strictly to 100.0."""
    cleaned = [max(0, c) for c in counts]
    total = sum(cleaned)
    if not cleaned or total <= 0:
        return tuple(0.0 for _ in cleaned)
    scale = 10**decimals
    target_units = 100 * scale
    floors = [(c * target_units) // total for c in cleaned]
    remainders = [(c * target_units) % total for c in cleaned]
    nonzero_count = sum(1 for c in cleaned if c > 0)
    if nonzero_count <= target_units:
        for idx, c in enumerate(cleaned):
            if c > 0 and floors[idx] == 0:
                floors[idx] = 1
                remainders[idx] = -1
    diff = target_units - sum(floors)
    if diff > 0:
        order = sorted(
            range(len(cleaned)),
            key=lambda i: (-remainders[i], -cleaned[i], i),
        )
        for idx in order[:diff]:
            floors[idx] += 1
    elif diff < 0:
        order = sorted(
            (i for i in range(len(cleaned)) if floors[i] > 1),
            key=lambda i: (remainders[i], cleaned[i], -i),
        )
        need = -diff
        for idx in order:
            take = min(need, floors[idx] - 1)
            floors[idx] -= take
            need -= take
            if need == 0:
                break
    return tuple(round(u / scale, decimals) for u in floors)


def movie_decade(year: int | None) -> int | None:
    """Return the 10-year release decade bucket for valid cinema release years."""
    if year is not None and year >= 1880:
        return (year // 10) * 10
    return None


def resolve_time_scope(
    samples: Sequence[AnalyticsWatchSample],
    *,
    scope: Literal["all", "rolling_12m", "year"],
    requested_year: int | None,
    reference_date: date,
    include_reference_year: bool = True,
    default_to_latest_active_year: bool = False,
) -> tuple[list[AnalyticsWatchSample], int | None, tuple[int, ...], date, date]:
    """Filter watch samples by scope and compute available_years + activity bounds."""
    years_pool = {s.watched_date.year for s in samples if s.has_exact_date}
    if include_reference_year:
        years_pool.add(reference_date.year)
    available_years = tuple(sorted(years_pool, reverse=True))

    start_d, end_d = rolling_year_bounds(reference_date)
    if scope == "year":
        if requested_year is not None:
            selected_year = requested_year
        elif default_to_latest_active_year and available_years:
            selected_year = available_years[0]
        else:
            selected_year = reference_date.year
        start_d = date(selected_year, 1, 1)
        end_d = date(selected_year, 12, 31)
        scoped = [s for s in samples if s.has_exact_date and s.watched_date.year == selected_year]
        return scoped, selected_year, available_years, start_d, end_d

    if scope == "rolling_12m":
        scoped = [s for s in samples if s.has_exact_date and start_d <= s.watched_date <= end_d]
        return scoped, None, available_years, start_d, end_d

    return list(samples), None, available_years, start_d, end_d


def compute_basic_watch_totals(
    scoped: Sequence[AnalyticsWatchSample],
) -> tuple[int, int, int, int, float, float, int]:
    """Compute watch count, unique movies, rewatches, minutes, hours, avg rating, and streak."""
    total_watches = len(scoped)
    unique_movies = len({s.movie_id for s in scoped})
    total_rewatches = max(0, total_watches - unique_movies)
    total_minutes = sum(s.runtime_minutes or 0 for s in scoped)
    total_hours = round(total_minutes / 60.0, 1)
    avg_rating = round(sum(s.rating for s in scoped) / total_watches, 2) if total_watches else 0.0
    streak = longest_streak({s.watched_date for s in scoped if s.has_exact_date})
    return (
        total_watches,
        unique_movies,
        total_rewatches,
        total_minutes,
        total_hours,
        avg_rating,
        streak,
    )


def group_people_samples(
    scoped: Sequence[AnalyticsWatchSample], *, is_cast: bool
) -> list[tuple[str, list[AnalyticsWatchSample], float]]:
    """Group and rank directors or cast members by (-watches, -avg_rating, name)."""
    grouped: dict[str, list[AnalyticsWatchSample]] = defaultdict(list)
    for s in scoped:
        names = s.top_cast if is_cast else ((s.director,) if s.director else ())
        for raw_name in names:
            clean = raw_name.strip()
            if clean:
                grouped[clean].append(s)
    ranked = [
        (name, items, round(sum(i.rating for i in items) / len(items), 2))
        for name, items in grouped.items()
    ]
    ranked.sort(key=lambda entry: (-len(entry[1]), -entry[2], entry[0]))
    return ranked


def group_companion_samples(
    scoped: Sequence[AnalyticsWatchSample],
) -> tuple[int, int, float, float, dict[str, str], dict[str, list[AnalyticsWatchSample]]]:
    """Aggregate case-insensitive companion watches and solo/crew splits."""
    total = len(scoped)
    solo_count = sum(1 for s in scoped if not any(w.strip() for w in s.watched_with))
    crew_count = total - solo_count
    solo_pct, crew_pct = apportion_percentages((solo_count, crew_count))

    grouped: dict[str, list[AnalyticsWatchSample]] = defaultdict(list)
    display_names: dict[str, str] = {}
    for s in scoped:
        seen_in_watch: set[str] = set()
        for raw_name in s.watched_with:
            clean = raw_name.strip()
            if not clean:
                continue
            low = clean.lower()
            if low in seen_in_watch:
                continue
            seen_in_watch.add(low)
            display_names.setdefault(low, clean)
            grouped[low].append(s)
    return solo_count, crew_count, solo_pct, crew_pct, display_names, grouped


def compute_movie_tag_counts(
    scoped: Sequence[AnalyticsWatchSample], *, limit: int = 8
) -> list[tuple[str, int]]:
    """Compute movie-deduplicated tag counts sorted by (-count, tag)."""
    seen_movies: set[str] = set()
    counts: Counter[str] = Counter()
    for s in scoped:
        if s.movie_id in seen_movies:
            continue
        seen_movies.add(s.movie_id)
        for t in s.tags:
            clean = t.strip()
            if clean:
                counts[clean] += 1
    return sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:limit]


def compute_tmdb_deltas(
    scoped: Sequence[AnalyticsWatchSample],
) -> tuple[list[tuple[float, AnalyticsWatchSample, float]], float | None]:
    """Compute user-vs-TMDB 5-star deltas and mean delta."""
    deltas: list[tuple[float, AnalyticsWatchSample, float]] = []
    for s in scoped:
        if s.vote_average is not None and s.vote_average > 0:
            tmdb_five = round(s.vote_average / 2.0, 2)
            delta = round(s.rating - tmdb_five, 2)
            deltas.append((delta, s, tmdb_five))
    mean_delta = round(sum(d for d, _, _ in deltas) / len(deltas), 2) if deltas else None
    return deltas, mean_delta
