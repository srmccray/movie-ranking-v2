"""Pure time-scoped analytics drill-down aggregator (ADR-0007)."""

from __future__ import annotations

from collections import Counter, defaultdict
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date

from analytics.dashboard_models import DashboardScope, DashboardWatchSample
from analytics.dimensions import resolve_time_scope
from analytics.drilldown_matchers import DrilldownKind, match_drilldown_samples


@dataclass(frozen=True, slots=True)
class DrilldownKpiStat:
    """Single summary KPI badge inside an analytics drill-down flyout."""

    label: str
    value: str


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
    detail_meta: str | None = None


@dataclass(frozen=True, slots=True)
class DrilldownReport:
    """Time-scoped film breakdown for a clicked analytics dimension or Hero KPI."""

    kind: DrilldownKind
    value: str
    label: str
    scope: DashboardScope
    selected_year: int | None
    total_watches: int
    unique_movies: int
    average_rating: float
    items: tuple[DrilldownMovieItem, ...]
    subtitle: str | None = None
    summary_kpis: tuple[DrilldownKpiStat, ...] = ()


def _format_minutes_meta(total_minutes: int) -> str:
    if total_minutes <= 0:
        return "Runtime unknown"
    hours, rem = divmod(total_minutes, 60)
    return f"{total_minutes}m ({hours}h {rem}m)" if hours else f"{total_minutes}m"


def _build_kpi_presentation(
    kpi_key: str,
    matched: Sequence[DashboardWatchSample],
    by_movie: dict[str, list[DashboardWatchSample]],
    items: list[DrilldownMovieItem],
    avg_rating: float,
) -> tuple[list[DrilldownMovieItem], str | None, tuple[DrilldownKpiStat, ...]]:
    total_watches = len(matched)
    unique_movies = len(items)
    if kpi_key == "watches":
        dates = [s.watched_date for s in matched]
        subtitle = f"{min(dates).isoformat()} → {max(dates).isoformat()}" if dates else None
        latest_ts = {
            mid: max(w.watched_at for w in group).timestamp() for mid, group in by_movie.items()
        }
        enriched = [
            DrilldownMovieItem(
                movie_id=it.movie_id,
                title=it.title,
                year=it.year,
                poster_url=it.poster_url,
                watches=it.watches,
                latest_rating=it.latest_rating,
                average_rating=it.average_rating,
                last_watched_date=it.last_watched_date,
                is_favorite=it.is_favorite,
                detail_meta=f"Watched {it.last_watched_date.isoformat()}",
            )
            for it in items
        ]
        enriched.sort(
            key=lambda m: (-m.last_watched_date.toordinal(), -latest_ts[m.movie_id], m.title)
        )
        kpis = (
            DrilldownKpiStat("Watches", str(total_watches)),
            DrilldownKpiStat("Unique Films", str(unique_movies)),
            DrilldownKpiStat("Avg Rating", f"{avg_rating:.2f} ★"),
        )
        return enriched, subtitle, kpis

    if kpi_key == "watch_time":
        mins_by_movie = {
            mid: sum(w.runtime_minutes or 0 for w in group) for mid, group in by_movie.items()
        }
        total_min = sum(s.runtime_minutes or 0 for s in matched)
        total_hours = round(total_min / 60.0, 1)
        with_rt = [
            s.runtime_minutes for s in matched if s.runtime_minutes and s.runtime_minutes > 0
        ]
        avg_rt = round(sum(with_rt) / len(with_rt)) if with_rt else 0
        enriched = [
            DrilldownMovieItem(
                movie_id=it.movie_id,
                title=it.title,
                year=it.year,
                poster_url=it.poster_url,
                watches=it.watches,
                latest_rating=it.latest_rating,
                average_rating=it.average_rating,
                last_watched_date=it.last_watched_date,
                is_favorite=it.is_favorite,
                detail_meta=_format_minutes_meta(mins_by_movie[it.movie_id]),
            )
            for it in items
        ]
        enriched.sort(
            key=lambda m: (-mins_by_movie[m.movie_id], -m.average_rating, m.title),
        )
        kpis = (
            DrilldownKpiStat("Total Time", f"{total_hours:.1f}h"),
            DrilldownKpiStat("Avg Runtime", f"{avg_rt}m"),
            DrilldownKpiStat("Full Days", f"{total_hours / 24:.1f}d"),
        )
        return enriched, None, kpis

    if kpi_key == "avg_rating":
        counts = Counter(s.rating for s in matched)
        mode = max(counts.items(), key=lambda kv: (kv[1], kv[0]))[0] if counts else None
        five_pct = round((counts.get(5, 0) / total_watches) * 100) if total_watches else 0
        kpis = (
            DrilldownKpiStat("Mean", f"{avg_rating:.2f} ★"),
            DrilldownKpiStat("Mode", f"{mode} ★" if mode is not None else "—"),
            DrilldownKpiStat("5 ★ Share", f"{five_pct}%"),
        )
        return items, None, kpis

    return items, None, ()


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
    subtitle: str | None = None
    summary_kpis: tuple[DrilldownKpiStat, ...] = ()
    if kind == "kpi":
        items, subtitle, summary_kpis = _build_kpi_presentation(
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
    )
