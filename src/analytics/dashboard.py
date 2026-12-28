"""Pure M1-M7 analytics dashboard aggregator with dynamic calendar year rollover."""

from __future__ import annotations

from collections import Counter
from collections.abc import Sequence
from datetime import date, timedelta

from analytics.dashboard_companions_scale import compute_budget_scale, compute_companion_analytics
from analytics.dashboard_craft_platforms import (
    compute_platform_breakdown,
    compute_standout_breakdown,
)
from analytics.dashboard_models import (
    DashboardReport,
    DashboardScope,
    DashboardWatchSample,
    HeroSummary,
    MonthlyPacePoint,
    RatingDistributionPoint,
    WeekdayPoint,
)
from analytics.dashboard_recommendations import (
    AnalyticsWatchlistSample,
    compute_recommendations_analytics,
    filter_watchlist_scope,
)
from analytics.dashboard_sections import (
    compute_calibration,
    compute_decades,
    compute_formats_and_buckets,
    compute_people_leaders,
    compute_rewatched_movies,
)
from analytics.dimensions import (
    WEEKDAY_ABBR,
    apportion_percentages,
    compute_basic_watch_totals,
    resolve_time_scope,
)
from analytics.domain import (
    compute_activity_days,
    compute_genre_breakdown,
    compute_rating_distribution,
)

_MONTH_ABBR = (
    "",
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
)


def _current_streak(dates: set[date], reference_date: date) -> int:
    if not dates:
        return 0
    cursor = reference_date if reference_date in dates else reference_date - timedelta(days=1)
    if cursor not in dates:
        return 0
    streak = 0
    while cursor in dates:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


def filter_scope(
    samples: Sequence[DashboardWatchSample],
    *,
    scope: DashboardScope,
    requested_year: int | None,
    reference_date: date,
) -> tuple[list[DashboardWatchSample], int | None, date, date]:
    scoped, selected_year, _, start_d, end_d = resolve_time_scope(
        samples, scope=scope, requested_year=requested_year, reference_date=reference_date
    )
    return scoped, selected_year, start_d, end_d


def _compute_monthly_pace(
    scoped: Sequence[DashboardWatchSample],
    *,
    scope: DashboardScope,
    selected_year: int | None,
    reference_date: date,
) -> tuple[MonthlyPacePoint, ...]:
    counts: Counter[tuple[int, int]] = Counter(
        (s.watched_date.year, s.watched_date.month) for s in scoped if s.has_exact_date
    )
    months: list[tuple[int, int]] = []
    if scope == "year" and selected_year is not None:
        months = [(selected_year, m) for m in range(1, 13)]
    else:
        y, m = reference_date.year, reference_date.month
        for offset in range(11, -1, -1):
            total_m = (y * 12 + (m - 1)) - offset
            months.append((total_m // 12, (total_m % 12) + 1))

    return tuple(
        MonthlyPacePoint(
            month_key=f"{yr:04d}-{mo:02d}",
            label=_MONTH_ABBR[mo],
            watches=counts.get((yr, mo), 0),
        )
        for yr, mo in months
    )


def compute_dashboard_report(
    samples: Sequence[DashboardWatchSample],
    *,
    scope: DashboardScope,
    requested_year: int | None,
    reference_date: date,
    genre_names_map: dict[int, str],
    watchlist_samples: Sequence[AnalyticsWatchlistSample] = (),
) -> DashboardReport:
    """Compute all M1-M7 analytics sections in one deterministic pure pass."""
    scoped, selected_year, available_years, act_start, act_end = resolve_time_scope(
        samples, scope=scope, requested_year=requested_year, reference_date=reference_date
    )
    if watchlist_samples:
        years_pool = set(available_years) | {w.recommended_date.year for w in watchlist_samples}
        available_years = tuple(sorted(years_pool, reverse=True))

    (
        total_watches,
        unique_movies,
        total_rewatches,
        _,
        total_hours,
        avg_rating,
        longest_streak_days,
    ) = compute_basic_watch_totals(scoped)
    rewatch_rate = round((total_rewatches / total_watches) * 100, 1) if total_watches else 0.0
    rt_vals = [s.runtime_minutes for s in scoped if s.runtime_minutes]
    avg_runtime = round(sum(rt_vals) / len(rt_vals)) if rt_vals else 0

    rating_counts = Counter(s.rating for s in scoped)
    rating_mode = (
        max(rating_counts.items(), key=lambda kv: (kv[1], kv[0]))[0] if rating_counts else None
    )
    dates_set = {s.watched_date for s in scoped if s.has_exact_date}
    fav_movies = len({s.movie_id for s in scoped if s.is_favorite})
    rewatched_list = compute_rewatched_movies(scoped)

    hero = HeroSummary(
        total_watches=total_watches,
        unique_movies=unique_movies,
        total_hours=total_hours,
        average_runtime_minutes=avg_runtime,
        average_rating=avg_rating,
        rating_mode=rating_mode,
        total_rewatches=total_rewatches,
        rewatch_rate=rewatch_rate,
        current_streak_days=_current_streak(dates_set, reference_date),
        longest_streak_days=longest_streak_days,
        favorites_count=fav_movies,
        most_rewatched_movie=rewatched_list[0] if rewatched_list else None,
    )

    activity_days = tuple(compute_activity_days(scoped, start_date=act_start, end_date=act_end))
    genres = tuple(compute_genre_breakdown(scoped, genre_names_map))
    raw_dist = compute_rating_distribution(scoped)
    dist_pcts = apportion_percentages([c for _, c in raw_dist])
    rating_distribution = tuple(
        RatingDistributionPoint(
            rating=r,
            count=c,
            share_pct=pct,
        )
        for (r, c), pct in zip(raw_dist, dist_pcts, strict=True)
    )

    weekday_counts = Counter(s.watched_date.weekday() for s in scoped if s.has_exact_date)
    weekday_cadence = tuple(
        WeekdayPoint(weekday_index=idx, label=WEEKDAY_ABBR[idx], watches=weekday_counts.get(idx, 0))
        for idx in range(7)
    )
    decades, golden_decade = compute_decades(scoped)
    formats, runtime_buckets, languages, top_tags = compute_formats_and_buckets(scoped)

    return DashboardReport(
        scope=scope,
        selected_year=selected_year,
        available_years=available_years,
        hero=hero,
        activity_start_date=act_start,
        activity_end_date=act_end,
        activity_days=activity_days,
        monthly_pace=_compute_monthly_pace(
            scoped, scope=scope, selected_year=selected_year, reference_date=reference_date
        ),
        weekday_cadence=weekday_cadence,
        genres=genres,
        rating_distribution=rating_distribution,
        decades=decades,
        golden_decade=golden_decade,
        critic_calibration=compute_calibration(scoped),
        top_directors=compute_people_leaders(scoped, is_cast=False),
        top_cast=compute_people_leaders(scoped, is_cast=True),
        top_rewatched=rewatched_list,
        formats=formats,
        runtime_buckets=runtime_buckets,
        languages=languages,
        top_tags=top_tags,
        companions=compute_companion_analytics(scoped),
        budget_scale=compute_budget_scale(scoped),
        platforms=compute_platform_breakdown(scoped),
        standout_aspects=compute_standout_breakdown(scoped),
        recommendations=compute_recommendations_analytics(
            filter_watchlist_scope(
                watchlist_samples,
                scope=scope,
                selected_year=selected_year,
                start_date=act_start,
                end_date=act_end,
            )
        ),
    )
