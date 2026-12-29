"""Pure time-scoped analytics drill-down entry point (ADR-0007)."""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Sequence
from datetime import date

from analytics.dashboard.models import DashboardScope, DashboardWatchSample
from analytics.dashboard.recommendations import AnalyticsWatchlistSample
from analytics.dimensions import resolve_time_scope
from analytics.drilldown.aggregation import (
    DrilldownKpiStat,
    DrilldownMovieItem,
    DrilldownReport,
    aggregate_movie_items,
    build_kpi_presentation,
)
from analytics.drilldown.matchers import DrilldownKind, match_drilldown_samples


def compute_drilldown_report(
    samples: Sequence[DashboardWatchSample],
    *,
    kind: DrilldownKind,
    value: str,
    scope: DashboardScope,
    requested_year: int | None,
    reference_date: date,
    genre_names_map: dict[int, str],
    watchlist_samples: Sequence[AnalyticsWatchlistSample] = (),
) -> DrilldownReport:
    """Compute time-scoped film drill-down breakdown in one deterministic pure pass."""
    scoped, selected_year, _, start_d, end_d = resolve_time_scope(
        samples,
        scope=scope,
        requested_year=requested_year,
        reference_date=reference_date,
    )
    if kind in ("recommender", "recommendation"):
        from analytics.drilldown.recommendations import build_recommendation_drilldown

        return build_recommendation_drilldown(
            watchlist_samples,
            kind=kind,
            value=value,
            scope=scope,
            selected_year=selected_year,
            start_date=start_d,
            end_date=end_d,
        )
    matched, label = match_drilldown_samples(
        scoped,
        kind=kind,
        value=value,
        genre_names_map=genre_names_map,
    )
    if not matched:
        return DrilldownReport(
            kind=kind,
            value=value.strip(),
            label=label,
            scope=scope,
            selected_year=selected_year,
            total_watches=0,
            unique_movies=0,
            average_rating=0.0,
            items=(),
        )

    by_movie: dict[str, list[DashboardWatchSample]] = defaultdict(list)
    for s in matched:
        by_movie[s.movie_id].append(s)

    items = aggregate_movie_items(by_movie)
    total_watches = len(matched)
    avg_rating = round(sum(s.rating for s in matched) / total_watches, 2)
    subtitle: str | None = None
    summary_kpis: tuple[DrilldownKpiStat, ...] = ()
    secondary_label: str | None = None
    secondary_items: tuple[DrilldownMovieItem, ...] = ()
    if kind == "kpi":
        (
            items,
            total_watches,
            avg_rating,
            subtitle,
            summary_kpis,
            secondary_label,
            secondary_items,
        ) = build_kpi_presentation(
            value.strip().lower(),
            matched,
            by_movie,
            items,
            avg_rating,
        )

    return DrilldownReport(
        kind=kind,
        value=value.strip(),
        label=label,
        scope=scope,
        selected_year=selected_year,
        total_watches=total_watches,
        unique_movies=len(items),
        average_rating=avg_rating,
        items=tuple(items),
        subtitle=subtitle,
        summary_kpis=summary_kpis,
        secondary_label=secondary_label,
        secondary_items=secondary_items,
    )


__all__ = [
    "DrilldownKind",
    "DrilldownKpiStat",
    "DrilldownMovieItem",
    "DrilldownReport",
    "compute_drilldown_report",
]
