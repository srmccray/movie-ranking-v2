"""Pure time-scoped analytics drill-down aggregator (ADR-0007)."""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date

from analytics.dashboard_models import DashboardScope, DashboardWatchSample
from analytics.dimensions import resolve_time_scope
from analytics.drilldown_matchers import DrilldownKind, match_drilldown_samples


@dataclass(frozen=True, slots=True)
class DrilldownMovieItem:
    """Aggregated film row inside an analytics drill-down flyout."""

    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    watches: int
    latest_rating: int
    average_rating: float
    last_watched_date: date
    is_favorite: bool


@dataclass(frozen=True, slots=True)
class DrilldownReport:
    """Time-scoped film breakdown for a clicked genre, director, cast, decade, or tag."""

    kind: DrilldownKind
    value: str
    label: str
    scope: DashboardScope
    selected_year: int | None
    total_watches: int
    unique_movies: int
    average_rating: float
    items: tuple[DrilldownMovieItem, ...]


def compute_drilldown_report(
    samples: Sequence[DashboardWatchSample],
    *,
    kind: DrilldownKind,
    value: str,
    scope: DashboardScope,
    requested_year: int | None,
    reference_date: date,
    genre_names_map: dict[int, str],
) -> DrilldownReport:
    """Compute time-scoped film drill-down breakdown in one deterministic pure pass."""
    scoped, selected_year, _, _, _ = resolve_time_scope(
        samples,
        scope=scope,
        requested_year=requested_year,
        reference_date=reference_date,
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

    items: list[DrilldownMovieItem] = []
    for mid, group in by_movie.items():
        ordered = sorted(group, key=lambda w: (w.watched_at, w.rating), reverse=True)
        latest = ordered[0]
        avg = round(sum(w.rating for w in group) / len(group), 2)
        items.append(
            DrilldownMovieItem(
                movie_id=mid,
                title=latest.title,
                year=latest.year,
                poster_url=next((w.poster_url for w in ordered if w.poster_url), None),
                watches=len(group),
                latest_rating=latest.rating,
                average_rating=avg,
                last_watched_date=latest.watched_date,
                is_favorite=any(w.is_favorite for w in group),
            )
        )

    items.sort(
        key=lambda m: (
            -m.average_rating,
            -m.watches,
            -m.last_watched_date.toordinal(),
            m.title,
        )
    )
    total_watches = len(matched)
    avg_rating = round(sum(s.rating for s in matched) / total_watches, 2)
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
    )
