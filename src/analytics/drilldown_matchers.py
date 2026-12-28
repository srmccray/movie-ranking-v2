"""Pure dimension matchers for time-scoped analytics drill-down queries (ADR-0007)."""

from __future__ import annotations

import math
from collections.abc import Sequence
from datetime import date
from typing import Literal

from analytics.dashboard_companions_scale import BUDGET_TIER_SPECS, match_budget_tier
from analytics.dashboard_craft_platforms import ASPECT_LABELS
from analytics.dashboard_models import DashboardWatchSample
from analytics.dimensions import RUNTIME_BUCKETS, movie_decade

DrilldownKind = Literal[
    "genre",
    "director",
    "cast",
    "decade",
    "tag",
    "day",
    "rating",
    "month",
    "weekday",
    "format",
    "platform",
    "aspect",
    "runtime",
    "language",
    "companion",
    "budget_tier",
    "kpi",
    "recommender",
    "recommendation",
]

_KPI_LABELS = {
    "watches": "Watch Log",
    "watch_time": "Watch Time & Runtimes",
    "avg_rating": "Rating Leaderboard",
    "rewatches": "Rewatched Films",
    "streak": "Best Viewing Streak",
    "favorites": "Favorite Films ♥",
}

_WEEKDAY_PLURALS = (
    "Mondays",
    "Tuesdays",
    "Wednesdays",
    "Thursdays",
    "Fridays",
    "Saturdays",
    "Sundays",
)

_FORMAT_LABELS = {
    "theater": "Theater Watches",
    "home": "Home Watches",
    "airplane": "Airplane Watches",
}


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
        return (int(clean) // 10) * 10
    return None


def _parse_month_target(raw_value: str) -> tuple[int, int, str] | None:
    clean = raw_value.strip()
    if len(clean) != 7 or clean[4] != "-":
        return None
    yr_str, mo_str = clean[:4], clean[5:]
    if not (yr_str.isdigit() and mo_str.isdigit()):
        return None
    yr, mo = int(yr_str), int(mo_str)
    if not (1900 <= yr <= 2100 and 1 <= mo <= 12):
        return None
    return yr, mo, date(yr, mo, 1).strftime("%b %Y")


def _match_people_or_tag(
    scoped: Sequence[DashboardWatchSample],
    *,
    kind: DrilldownKind,
    clean: str,
) -> tuple[list[DashboardWatchSample], str]:
    low = clean.lower()
    if kind == "director":
        matched = [s for s in scoped if (s.director or "").strip().lower() == low]
        label = next(
            (s.director.strip() for s in matched if s.director and s.director.strip()),
            clean,
        )
        return matched, label

    if kind == "cast":
        matched = [s for s in scoped if any(c.strip().lower() == low for c in s.top_cast)]
        label = clean
        for s in matched:
            hit = next((c.strip() for c in s.top_cast if c.strip().lower() == low), None)
            if hit:
                label = hit
                break
        return matched, label

    slug = low.lstrip("#")
    matched = [s for s in scoped if any(t.lower() == slug for t in s.tags)]
    return matched, f"#{slug}"


def _match_calendar_or_rating(
    scoped: Sequence[DashboardWatchSample],
    *,
    kind: DrilldownKind,
    clean: str,
) -> tuple[list[DashboardWatchSample], str]:
    if kind == "day":
        try:
            target_day = date.fromisoformat(clean)
        except ValueError:
            return [], clean
        matched = [s for s in scoped if s.has_exact_date and s.watched_date == target_day]
        return matched, f"{target_day.strftime('%b')} {target_day.day}, {target_day.year}"

    if kind == "rating":
        try:
            parsed_val = float(clean)
        except ValueError:
            return [], clean
        if (
            not math.isfinite(parsed_val)
            or not (0.5 <= parsed_val <= 5.0)
            or not math.isclose(
                parsed_val * 2.0, round(parsed_val * 2.0), rel_tol=0.0, abs_tol=1e-9
            )
        ):
            return [], clean
        target_rating = round(parsed_val * 2.0) / 2.0
        return [s for s in scoped if s.rating == target_rating], f"{target_rating:g} ★ Watches"

    if kind == "month":
        parsed = _parse_month_target(clean)
        if parsed is None:
            return [], clean
        yr, mo, label = parsed
        matched = [
            s
            for s in scoped
            if s.has_exact_date and s.watched_date.year == yr and s.watched_date.month == mo
        ]
        return matched, label

    if not clean.isdigit() or not (0 <= int(clean) <= 6):
        return [], clean
    wd = int(clean)
    return [
        s for s in scoped if s.has_exact_date and s.watched_date.weekday() == wd
    ], _WEEKDAY_PLURALS[wd]


def match_drilldown_samples(
    scoped: Sequence[DashboardWatchSample],
    *,
    kind: DrilldownKind,
    value: str,
    genre_names_map: dict[int, str],
) -> tuple[list[DashboardWatchSample], str]:
    """Filter scoped watch samples for the requested drilldown dimension and display label."""
    clean = value.strip()
    if kind == "genre":
        target_gid, label = _parse_genre_target(clean, genre_names_map)
        if target_gid is None:
            return [], label
        return [s for s in scoped if target_gid in s.genre_ids], label

    if kind in ("director", "cast", "tag"):
        return _match_people_or_tag(scoped, kind=kind, clean=clean)

    if kind == "decade":
        target_dec = _parse_decade_target(clean)
        if target_dec is None:
            return [], clean
        matched = [s for s in scoped if movie_decade(s.year) == target_dec]
        return matched, f"{target_dec}s"

    if kind in ("day", "rating", "month", "weekday"):
        return _match_calendar_or_rating(scoped, kind=kind, clean=clean)

    if kind == "format":
        low = clean.lower()
        matched = [s for s in scoped if (s.watch_format or "").strip().lower() == low]
        return matched, _FORMAT_LABELS.get(low, f"{clean.capitalize()} Watches")

    if kind == "platform":
        low = clean.lower()
        matched = [s for s in scoped if (s.watch_platform or "").strip().lower() == low]
        display = next(
            (" ".join((s.watch_platform or "").strip().split()) for s in matched),
            clean,
        )
        return matched, f"{display} Watches"

    if kind == "aspect":
        low = clean.lower()
        matched = [s for s in scoped if any(a.strip().lower() == low for a in s.standout_aspects)]
        return matched, f"Standout: {ASPECT_LABELS.get(low, clean.capitalize())}"

    if kind == "runtime":
        bucket = next((b for b in RUNTIME_BUCKETS if b[0] == clean), None)
        if bucket is None:
            return [], clean
        bucket_label, lo, hi = bucket
        matched = [
            s
            for s in scoped
            if s.runtime_minutes is not None
            and s.runtime_minutes > 0
            and lo <= s.runtime_minutes <= hi
        ]
        return matched, f"Runtime: {bucket_label}"

    if kind == "language":
        low = clean.lower()
        matched = [s for s in scoped if (s.original_language or "").strip().lower() == low]
        return matched, f"Language: {low.upper()}"

    if kind == "companion":
        if clean == "__solo__":
            matched = [s for s in scoped if not any(w.strip() for w in s.watched_with)]
            return matched, "Solo Watches"
        if clean == "__crew__":
            matched = [s for s in scoped if any(w.strip() for w in s.watched_with)]
            return matched, "With Crew"
        low = clean.lower()
        matched = [s for s in scoped if any(w.strip().lower() == low for w in s.watched_with)]
        label = clean
        for s in matched:
            hit = next((w.strip() for w in s.watched_with if w.strip().lower() == low), None)
            if hit:
                label = hit
                break
        return matched, f"With {label}"

    if kind == "kpi":
        key = clean.lower()
        if key in _KPI_LABELS:
            return list(scoped), _KPI_LABELS[key]
        return [], clean

    # kind == "budget_tier"
    tier_key = clean.lower()
    spec = next((sp for sp in BUDGET_TIER_SPECS if sp[0] == tier_key), None)
    if spec is None:
        return [], clean
    return [s for s in scoped if match_budget_tier(s, tier_key)], spec[1]
