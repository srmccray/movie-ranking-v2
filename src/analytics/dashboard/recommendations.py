"""Pure Watchlist & Top Recommenders analytics (ADR-0007)."""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date

from analytics.dashboard.models import AnchoredMovieStat, DashboardScope
from analytics.dimensions import apportion_percentages


@dataclass(frozen=True, slots=True)
class AnalyticsWatchlistSample:
    """Canonical owner-scoped Watchlist item joined with movie and watch state."""

    watchlist_id: str
    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    recommended_date: date
    recommended_by: tuple[str, ...]
    tags: tuple[str, ...]
    notes: str | None
    is_watched: bool
    current_rating: float | None
    watch_count: int
    last_watched_date: date | None
    is_favorite: bool


@dataclass(frozen=True, slots=True)
class RecommenderStat:
    """Aggregated recommendation performance and top anchored film per recommender."""

    name: str
    total_recommended: int
    watched_count: int
    unwatched_count: int
    hit_rate_pct: float
    watched_avg_rating: float | None
    top_movie: AnchoredMovieStat | None


@dataclass(frozen=True, slots=True)
class RecommendationsAnalytics:
    """Watchlist Watched vs. Unwatched split and Top Recommenders leaderboard."""

    total_recommended: int = 0
    watched_count: int = 0
    unwatched_count: int = 0
    watched_pct: float = 0.0
    unwatched_pct: float = 0.0
    watched_avg_rating: float | None = None
    recommenders: tuple[RecommenderStat, ...] = ()


def filter_watchlist_scope(
    samples: Sequence[AnalyticsWatchlistSample],
    *,
    scope: DashboardScope,
    selected_year: int | None,
    start_date: date,
    end_date: date,
) -> list[AnalyticsWatchlistSample]:
    """Filter Watchlist recommendation samples by dashboard time scope."""
    if scope == "year" and selected_year is not None:
        return [s for s in samples if s.recommended_date.year == selected_year]
    if scope == "rolling_12m":
        return [s for s in samples if start_date <= s.recommended_date <= end_date]
    return list(samples)


def _select_top_movie(items: Sequence[AnalyticsWatchlistSample]) -> AnchoredMovieStat | None:
    if not items:
        return None
    best = max(
        items,
        key=lambda s: (
            1 if s.is_watched else 0,
            s.current_rating or 0,
            s.watch_count,
            s.recommended_date,
            s.title,
        ),
    )
    return AnchoredMovieStat(
        movie_id=best.movie_id,
        title=best.title,
        year=best.year,
        poster_url=best.poster_url,
        watches=best.watch_count,
        average_rating=float(best.current_rating or 0),
    )


def compute_recommendations_analytics(
    scoped_watchlist: Sequence[AnalyticsWatchlistSample],
    *,
    limit: int = 8,
) -> RecommendationsAnalytics:
    """Compute Watched vs. Unwatched split and ranked Top Recommenders."""
    total = len(scoped_watchlist)
    if total == 0:
        return RecommendationsAnalytics()

    watched_items = [s for s in scoped_watchlist if s.is_watched]
    watched_cnt = len(watched_items)
    unwatched_cnt = total - watched_cnt
    watched_pct, unwatched_pct = apportion_percentages((watched_cnt, unwatched_cnt))
    rated = [s.current_rating for s in watched_items if s.current_rating is not None]
    watched_avg = round(sum(rated) / len(rated), 2) if rated else None

    grouped: dict[str, list[AnalyticsWatchlistSample]] = defaultdict(list)
    display_names: dict[str, str] = {}
    for s in scoped_watchlist:
        seen_in_item: set[str] = set()
        for raw_name in s.recommended_by:
            clean = raw_name.strip()
            if not clean:
                continue
            low = clean.lower()
            if low in seen_in_item:
                continue
            seen_in_item.add(low)
            display_names.setdefault(low, clean)
            grouped[low].append(s)

    stats: list[RecommenderStat] = []
    for low, items in grouped.items():
        rec_total = len(items)
        rec_watched = [i for i in items if i.is_watched]
        rec_watched_cnt = len(rec_watched)
        rec_unwatched_cnt = rec_total - rec_watched_cnt
        hit_rate = round((rec_watched_cnt / rec_total) * 100.0, 1)
        rec_ratings = [i.current_rating for i in rec_watched if i.current_rating is not None]
        rec_avg = round(sum(rec_ratings) / len(rec_ratings), 2) if rec_ratings else None
        stats.append(
            RecommenderStat(
                name=display_names[low],
                total_recommended=rec_total,
                watched_count=rec_watched_cnt,
                unwatched_count=rec_unwatched_cnt,
                hit_rate_pct=hit_rate,
                watched_avg_rating=rec_avg,
                top_movie=_select_top_movie(items),
            )
        )

    stats.sort(
        key=lambda r: (
            -r.total_recommended,
            -r.watched_count,
            -(r.watched_avg_rating or 0.0),
            r.name.lower(),
        )
    )
    return RecommendationsAnalytics(
        total_recommended=total,
        watched_count=watched_cnt,
        unwatched_count=unwatched_cnt,
        watched_pct=watched_pct,
        unwatched_pct=unwatched_pct,
        watched_avg_rating=watched_avg,
        recommenders=tuple(stats[:limit]),
    )
