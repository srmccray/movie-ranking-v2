"""Pure Watchlist & Recommender analytics drill-down builder (ADR-0007)."""

from __future__ import annotations

from collections.abc import Sequence
from datetime import date
from typing import Literal

from analytics.dashboard.models import DashboardScope
from analytics.dashboard.recommendations import (
    AnalyticsWatchlistSample,
    filter_watchlist_scope,
)
from analytics.drilldown.report import DrilldownKpiStat, DrilldownMovieItem, DrilldownReport


def _to_watched_item(s: AnalyticsWatchlistSample) -> DrilldownMovieItem:
    return DrilldownMovieItem(
        movie_id=s.movie_id,
        title=s.title,
        year=s.year,
        poster_url=s.poster_url,
        watches=max(1, s.watch_count),
        latest_rating=s.current_rating or 0,
        average_rating=float(s.current_rating or 0),
        last_watched_date=s.last_watched_date or s.recommended_date,
        is_favorite=s.is_favorite,
        detail_meta=f"Recommended {s.recommended_date.isoformat()}",
    )


def _to_unwatched_item(s: AnalyticsWatchlistSample) -> DrilldownMovieItem:
    rec_meta = (
        f"Recommended by {', '.join(s.recommended_by)}" if s.recommended_by else "On Watchlist"
    )
    return DrilldownMovieItem(
        movie_id=s.movie_id,
        title=s.title,
        year=s.year,
        poster_url=s.poster_url,
        watches=0,
        latest_rating=0,
        average_rating=0.0,
        last_watched_date=s.recommended_date,
        is_favorite=False,
        detail_meta=rec_meta,
    )


def build_recommendation_drilldown(
    watchlist_samples: Sequence[AnalyticsWatchlistSample],
    *,
    kind: Literal["recommender", "recommendation"],
    value: str,
    scope: DashboardScope,
    selected_year: int | None,
    start_date: date,
    end_date: date,
) -> DrilldownReport:
    """Build drill-down report for a recommender or recommendation status slice."""
    scoped = filter_watchlist_scope(
        watchlist_samples,
        scope=scope,
        selected_year=selected_year,
        start_date=start_date,
        end_date=end_date,
    )
    clean_val = value.strip()

    if kind == "recommender":
        target_low = clean_val.lower()
        display_name = clean_val
        matched: list[AnalyticsWatchlistSample] = []
        for s in scoped:
            for r in s.recommended_by:
                if r.strip().lower() == target_low:
                    if display_name == clean_val:
                        display_name = r.strip()
                    matched.append(s)
                    break
        label = f"Recommended by {display_name}"
    else:
        matched = list(scoped)
        if clean_val == "__watched__":
            label = "Watched Recommendations"
        elif clean_val == "__unwatched__":
            label = "Unwatched Recommendations"
        else:
            label = "All Recommendations"

    watched_samples = [s for s in matched if s.is_watched]
    unwatched_samples = [s for s in matched if not s.is_watched]

    watched_items = sorted(
        (_to_watched_item(s) for s in watched_samples),
        key=lambda i: (-i.average_rating, -i.watches, i.title.lower()),
    )
    unwatched_items = sorted(
        (_to_unwatched_item(s) for s in unwatched_samples),
        key=lambda i: (-i.last_watched_date.toordinal(), i.title.lower()),
    )

    rated = [s.current_rating for s in watched_samples if s.current_rating is not None]
    avg_rating = round(sum(rated) / len(rated), 2) if rated else 0.0
    total_rec = len(matched)
    hit_rate = round((len(watched_samples) / total_rec) * 100.0, 1) if total_rec > 0 else 0.0

    summary_kpis = (
        DrilldownKpiStat(label="Recommended", value=str(total_rec)),
        DrilldownKpiStat(
            label="Watched",
            value=f"{len(watched_samples)} ({hit_rate:.0f}%)",
        ),
        DrilldownKpiStat(
            label="Avg Rating",
            value=f"{avg_rating:.2f} ★" if rated else "—",
        ),
    )

    if kind == "recommendation" and clean_val == "__watched__":
        return DrilldownReport(
            kind=kind,
            value=clean_val,
            label=label,
            scope=scope,
            selected_year=selected_year,
            total_watches=len(watched_items),
            unique_movies=len(watched_items),
            average_rating=avg_rating,
            items=tuple(watched_items),
            subtitle="Recommendations you have logged watches for",
            summary_kpis=summary_kpis,
        )

    if kind == "recommendation" and clean_val == "__unwatched__":
        return DrilldownReport(
            kind=kind,
            value=clean_val,
            label=label,
            scope=scope,
            selected_year=selected_year,
            total_watches=0,
            unique_movies=0,
            average_rating=0.0,
            items=(),
            subtitle="Recommendations still waiting on your Watchlist",
            summary_kpis=summary_kpis,
            secondary_label="Still on Your Watchlist",
            secondary_items=tuple(unwatched_items),
        )

    return DrilldownReport(
        kind=kind,
        value=clean_val,
        label=label,
        scope=scope,
        selected_year=selected_year,
        total_watches=len(watched_items),
        unique_movies=len(watched_items),
        average_rating=avg_rating,
        items=tuple(watched_items),
        subtitle=f"{len(watched_items)} watched · {len(unwatched_items)} on Watchlist",
        summary_kpis=summary_kpis,
        secondary_label="Still on Your Watchlist" if unwatched_items else None,
        secondary_items=tuple(unwatched_items),
    )
