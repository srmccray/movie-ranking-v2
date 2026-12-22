"""Pure time-scoped analytics drill-down aggregator (ADR-0007)."""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from typing import Literal

from analytics.dashboard import filter_scope
from analytics.dashboard_models import DashboardScope, DashboardWatchSample

DrilldownKind = Literal["genre", "director", "cast", "decade", "tag"]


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


def _parse_genre_target(raw_value: str, genre_names_map: dict[int, str]) -> tuple[int | None, str]:
    clean = raw_value.strip()
    if clean.lstrip("-").isdigit():
        gid = int(clean)
        return gid, genre_names_map.get(gid, clean)
    lowered = clean.lower()
    for gid, name in genre_names_map.items():
        if name.lower() == lowered:
            return gid, name
    return None, clean


def _parse_decade_target(raw_value: str) -> int | None:
    clean = raw_value.strip().lower().rstrip("s")
    if clean.isdigit():
        year_val = int(clean)
        return (year_val // 10) * 10
    return None


def _match_samples(
    scoped: Sequence[DashboardWatchSample],
    *,
    kind: DrilldownKind,
    value: str,
    genre_names_map: dict[int, str],
) -> tuple[list[DashboardWatchSample], str]:
    clean = value.strip()
    if kind == "genre":
        target_gid, label = _parse_genre_target(clean, genre_names_map)
        if target_gid is None:
            return [], label
        return [s for s in scoped if target_gid in s.genre_ids], label

    if kind == "director":
        low = clean.lower()
        matched = [s for s in scoped if (s.director or "").strip().lower() == low]
        label = next(
            (s.director.strip() for s in matched if s.director and s.director.strip()), clean
        )
        return matched, label

    if kind == "cast":
        low = clean.lower()
        matched = [s for s in scoped if any(c.strip().lower() == low for c in s.top_cast)]
        label = clean
        for s in matched:
            hit = next((c.strip() for c in s.top_cast if c.strip().lower() == low), None)
            if hit:
                label = hit
                break
        return matched, label

    if kind == "decade":
        target_dec = _parse_decade_target(clean)
        if target_dec is None:
            return [], clean
        matched = [
            s
            for s in scoped
            if s.year is not None and s.year >= 1880 and (s.year // 10) * 10 == target_dec
        ]
        return matched, f"{target_dec}s"

    # kind == "tag"
    slug = clean.lower().lstrip("#")
    matched = [s for s in scoped if any(t.lower() == slug for t in s.tags)]
    return matched, f"#{slug}"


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
    scoped, selected_year, _, _ = filter_scope(
        samples,
        scope=scope,
        requested_year=requested_year,
        reference_date=reference_date,
    )
    matched, label = _match_samples(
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
