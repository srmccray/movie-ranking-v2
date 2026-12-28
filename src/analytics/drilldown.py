"""Pure time-scoped analytics drill-down aggregator (ADR-0007)."""

from __future__ import annotations

from collections import Counter, defaultdict
from collections.abc import Sequence
from dataclasses import dataclass, replace
from datetime import date

from analytics.dashboard_models import DashboardScope, DashboardWatchSample
from analytics.dashboard_recommendations import AnalyticsWatchlistSample
from analytics.dimensions import resolve_time_scope
from analytics.domain import best_streak_window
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
    latest_rating: float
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
    secondary_label: str | None = None
    secondary_items: tuple[DrilldownMovieItem, ...] = ()


def _format_minutes_meta(total_minutes: int) -> str:
    if total_minutes <= 0:
        return "Runtime unknown"
    hours, rem = divmod(total_minutes, 60)
    return f"{total_minutes}m ({hours}h {rem}m)" if hours else f"{total_minutes}m"


def _aggregate_movie_items(
    by_movie: dict[str, list[DashboardWatchSample]],
) -> list[DrilldownMovieItem]:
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
    return items


def _build_kpi_presentation(
    kpi_key: str,
    matched: Sequence[DashboardWatchSample],
    by_movie: dict[str, list[DashboardWatchSample]],
    items: list[DrilldownMovieItem],
    avg_rating: float,
) -> tuple[
    list[DrilldownMovieItem],
    int,
    float,
    str | None,
    tuple[DrilldownKpiStat, ...],
    str | None,
    tuple[DrilldownMovieItem, ...],
]:
    total_watches = len(matched)
    unique_movies = len(items)
    if kpi_key == "watches":
        dates = [s.watched_date for s in matched if s.has_exact_date]
        subtitle = f"{min(dates).isoformat()} → {max(dates).isoformat()}" if dates else None
        latest_ts = {
            mid: max(w.watched_at for w in group).timestamp() for mid, group in by_movie.items()
        }
        enriched = [
            replace(it, detail_meta=f"Watched {it.last_watched_date.isoformat()}") for it in items
        ]
        enriched.sort(
            key=lambda m: (-m.last_watched_date.toordinal(), -latest_ts[m.movie_id], m.title)
        )
        kpis = (
            DrilldownKpiStat("Watches", str(total_watches)),
            DrilldownKpiStat("Unique Films", str(unique_movies)),
            DrilldownKpiStat("Avg Rating", f"{avg_rating:.2f} ★"),
        )
        return enriched, total_watches, avg_rating, subtitle, kpis, None, ()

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
            replace(it, detail_meta=_format_minutes_meta(mins_by_movie[it.movie_id]))
            for it in items
        ]
        enriched.sort(key=lambda m: (-mins_by_movie[m.movie_id], -m.average_rating, m.title))
        kpis = (
            DrilldownKpiStat("Total Time", f"{total_hours:.1f}h"),
            DrilldownKpiStat("Avg Runtime", f"{avg_rt}m"),
            DrilldownKpiStat("Full Days", f"{total_hours / 24:.1f}d"),
        )
        return enriched, total_watches, avg_rating, None, kpis, None, ()

    if kpi_key == "avg_rating":
        counts = Counter(s.rating for s in matched)
        mode = max(counts.items(), key=lambda kv: (kv[1], kv[0]))[0] if counts else None
        five_pct = round((counts.get(5, 0) / total_watches) * 100) if total_watches else 0
        kpis = (
            DrilldownKpiStat("Mean", f"{avg_rating:.2f} ★"),
            DrilldownKpiStat("Mode", f"{mode} ★" if mode is not None else "—"),
            DrilldownKpiStat("5 ★ Share", f"{five_pct}%"),
        )
        return items, total_watches, avg_rating, None, kpis, None, ()

    if kpi_key == "rewatches":
        total_rewatches = max(0, total_watches - unique_movies)
        rewatch_rate = round((total_rewatches / total_watches) * 100, 1) if total_watches else 0.0
        multi = [
            replace(it, detail_meta=f"{it.watches} watches (+{it.watches - 1} rewatches)")
            for it in items
            if it.watches >= 2
        ]
        multi.sort(
            key=lambda m: (-m.watches, -m.average_rating, -m.last_watched_date.toordinal(), m.title)
        )
        kpis = (
            DrilldownKpiStat("Rewatch Rate", f"{rewatch_rate:.1f}%"),
            DrilldownKpiStat("Rewatches", str(total_rewatches)),
            DrilldownKpiStat("Rewatched Films", str(len(multi))),
        )
        if multi:
            mids = {m.movie_id for m in multi}
            multi_samples = [s for s in matched if s.movie_id in mids]
            m_total = len(multi_samples)
            m_avg = round(sum(s.rating for s in multi_samples) / m_total, 2)
            return multi, m_total, m_avg, None, kpis, None, ()
        eligible = [
            it for it in items if not any(w.would_not_rewatch for w in by_movie[it.movie_id])
        ]
        eligible.sort(
            key=lambda m: (
                -int(m.is_favorite),
                -m.average_rating,
                -m.last_watched_date.toordinal(),
                m.title,
            )
        )
        candidates = tuple(
            replace(
                it,
                detail_meta=(
                    "Favorite · Ready to rewatch"
                    if it.is_favorite
                    else f"Rated {it.average_rating:.1f} ★ ·"
                    f" Watched {it.last_watched_date.isoformat()}"
                ),
            )
            for it in eligible[:8]
        )
        return (
            [],
            0,
            0.0,
            "No rewatches logged in this scope yet.",
            kpis,
            "Top Rewatch Candidates" if candidates else None,
            candidates,
        )

    if kpi_key == "streak":
        dated_matched = [s for s in matched if s.has_exact_date]
        win = best_streak_window({s.watched_date for s in dated_matched})
        if win is None:
            return (
                [],
                0,
                0.0,
                "No dated watches in this scope yet.",
                (DrilldownKpiStat("Best Streak", "0d"),),
                None,
                (),
            )
        start_d, end_d, streak_len = win
        streak_samples = [s for s in dated_matched if start_d <= s.watched_date <= end_d]
        by_streak_movie: dict[str, list[DashboardWatchSample]] = defaultdict(list)
        for s in streak_samples:
            by_streak_movie[s.movie_id].append(s)
        streak_items = _aggregate_movie_items(by_streak_movie)
        first_day = {mid: min(w.watched_date for w in grp) for mid, grp in by_streak_movie.items()}
        first_ts = {
            mid: min(w.watched_at for w in grp).timestamp() for mid, grp in by_streak_movie.items()
        }
        enriched = [
            replace(
                it,
                detail_meta=(
                    f"Day {(first_day[it.movie_id] - start_d).days + 1}"
                    f" · {first_day[it.movie_id].isoformat()}"
                ),
            )
            for it in streak_items
        ]
        enriched.sort(
            key=lambda m: (first_day[m.movie_id].toordinal(), first_ts[m.movie_id], m.title)
        )
        st_total = len(streak_samples)
        st_avg = round(sum(s.rating for s in streak_samples) / st_total, 2)
        sub = (
            f"{start_d.isoformat()} → {end_d.isoformat()}"
            if start_d != end_d
            else start_d.isoformat()
        )
        kpis = (
            DrilldownKpiStat("Best Streak", f"{streak_len}d"),
            DrilldownKpiStat("Films in Streak", str(len(enriched))),
            DrilldownKpiStat("Avg Rating", f"{st_avg:.2f} ★"),
        )
        return enriched, st_total, st_avg, sub, kpis, None, ()

    if kpi_key == "favorites":
        fav_items = [
            replace(it, detail_meta=f"Loved · Watched {it.last_watched_date.isoformat()}")
            for it in items
            if it.is_favorite
        ]
        fav_ids = {m.movie_id for m in fav_items}
        fav_samples = [s for s in matched if s.movie_id in fav_ids]
        fav_total = len(fav_samples)
        fav_avg = round(sum(s.rating for s in fav_samples) / fav_total, 2) if fav_total else 0.0
        share_pct = round((len(fav_items) / unique_movies) * 100) if unique_movies else 0
        kpis = (
            DrilldownKpiStat("Favorites", str(len(fav_items))),
            DrilldownKpiStat("Scope Share", f"{share_pct}%"),
            DrilldownKpiStat("Avg Rating", f"{fav_avg:.2f} ★" if fav_total else "—"),
        )
        return fav_items, fav_total, fav_avg, None, kpis, None, ()

    return items, total_watches, avg_rating, None, (), None, ()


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
        from analytics.drilldown_recommendations import build_recommendation_drilldown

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

    items = _aggregate_movie_items(by_movie)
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
        ) = _build_kpi_presentation(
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
