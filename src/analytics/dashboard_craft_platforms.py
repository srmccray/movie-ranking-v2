"""Pure Platforms & Standout Craft analytics aggregators (PRD-0014, TASK-0153)."""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Sequence

from analytics.dashboard_models import (
    DashboardWatchSample,
    PlatformBreakdownPoint,
    StandoutAspectPoint,
)
from analytics.dimensions import apportion_percentages

ASPECT_SPECS: tuple[tuple[str, str], ...] = (
    ("direction", "Direction"),
    ("acting", "Acting"),
    ("screenplay", "Screenplay"),
    ("visuals", "Visuals"),
    ("score", "Score"),
    ("pacing", "Pacing"),
    ("ending", "Ending"),
    ("vibe", "Vibe"),
)
ASPECT_LABELS: dict[str, str] = dict(ASPECT_SPECS)
_ASPECT_ORDER: dict[str, int] = {key: idx for idx, (key, _) in enumerate(ASPECT_SPECS)}


def compute_platform_breakdown(
    scoped: Sequence[DashboardWatchSample],
    *,
    limit: int = 8,
) -> tuple[PlatformBreakdownPoint, ...]:
    """Aggregate case-insensitive watch_platform counts, share_pct, and average ratings."""
    grouped: dict[str, list[float]] = defaultdict(list)
    display_names: dict[str, str] = {}
    for s in scoped:
        if not s.watch_platform:
            continue
        clean = " ".join(s.watch_platform.strip().split())
        if not clean:
            continue
        key = clean.lower()
        display_names.setdefault(key, clean)
        grouped[key].append(s.rating)

    if not grouped:
        return ()

    ranked = sorted(
        grouped.items(),
        key=lambda kv: (-len(kv[1]), -round(sum(kv[1]) / len(kv[1]), 2), kv[0]),
    )
    pcts = apportion_percentages([len(ratings) for _, ratings in ranked])
    points = [
        PlatformBreakdownPoint(
            platform=display_names[key],
            watches=len(ratings),
            share_pct=pct,
            average_rating=round(sum(ratings) / len(ratings), 2),
        )
        for (key, ratings), pct in zip(ranked, pcts, strict=True)
    ]
    return tuple(points[:limit])


def compute_standout_breakdown(
    scoped: Sequence[DashboardWatchSample],
) -> tuple[StandoutAspectPoint, ...]:
    """Aggregate curated 8-chip standout_aspects counts, share_pct, and average ratings."""
    grouped: dict[str, list[float]] = defaultdict(list)
    for s in scoped:
        seen_in_watch: set[str] = set()
        for raw_aspect in s.standout_aspects:
            key = raw_aspect.strip().lower()
            if key not in ASPECT_LABELS or key in seen_in_watch:
                continue
            seen_in_watch.add(key)
            grouped[key].append(s.rating)

    if not grouped:
        return ()

    ranked = sorted(
        grouped.items(),
        key=lambda kv: (-len(kv[1]), -round(sum(kv[1]) / len(kv[1]), 2), _ASPECT_ORDER[kv[0]]),
    )
    pcts = apportion_percentages([len(ratings) for _, ratings in ranked])
    return tuple(
        StandoutAspectPoint(
            aspect=key,
            label=ASPECT_LABELS[key],
            watches=len(ratings),
            share_pct=pct,
            average_rating=round(sum(ratings) / len(ratings), 2),
        )
        for (key, ratings), pct in zip(ranked, pcts, strict=True)
    )
