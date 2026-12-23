"""Pure Viewing Companions and Budget Scale analytics (ADR-0007)."""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Sequence
from typing import Literal

from analytics.dashboard_models import (
    AnchoredMovieStat,
    AnchoredPersonStat,
    BudgetScaleAnalytics,
    BudgetTierStat,
    CompanionAnalytics,
    DashboardWatchSample,
)

BudgetTierKey = Literal["indie", "mid", "tentpole", "mega"]

BUDGET_TIER_SPECS: tuple[tuple[BudgetTierKey, str, int, int | None], ...] = (
    ("indie", "Indie (<$15M)", 1, 14_999_999),
    ("mid", "Mid-Budget ($15M\u2013$75M)", 15_000_000, 74_999_999),
    ("tentpole", "Tentpole ($75M\u2013$150M)", 75_000_000, 149_999_999),
    ("mega", "Mega-Blockbuster ($150M+)", 150_000_000, None),
)


def match_budget_tier(sample: DashboardWatchSample, tier_key: str) -> bool:
    """Return True when sample budget belongs to the requested tier key."""
    if sample.budget is None or sample.budget <= 0:
        return False
    for key, _, lo, hi in BUDGET_TIER_SPECS:
        if key == tier_key:
            return sample.budget >= lo and (hi is None or sample.budget <= hi)
    return False


def _anchor_movie(
    sample: DashboardWatchSample, group: Sequence[DashboardWatchSample]
) -> AnchoredMovieStat:
    avg = round(sum(item.rating for item in group) / len(group), 2)
    return AnchoredMovieStat(
        movie_id=sample.movie_id,
        title=sample.title,
        year=sample.year,
        poster_url=sample.poster_url,
        watches=len(group),
        average_rating=avg,
    )


def compute_companion_analytics(
    scoped: Sequence[DashboardWatchSample], *, limit: int = 8
) -> CompanionAnalytics:
    """Compute Solo vs. Crew splits and top poster-anchored viewing companions."""
    solo = [s for s in scoped if not any(w.strip() for w in s.watched_with)]
    crew = [s for s in scoped if any(w.strip() for w in s.watched_with)]
    total = len(scoped)
    solo_pct = round((len(solo) / total) * 100, 1) if total else 0.0
    crew_pct = round(max(0.0, 100.0 - solo_pct), 1) if total else 0.0
    solo_avg = round(sum(s.rating for s in solo) / len(solo), 2) if solo else 0.0
    crew_avg = round(sum(s.rating for s in crew) / len(crew), 2) if crew else 0.0

    grouped: dict[str, list[DashboardWatchSample]] = defaultdict(list)
    display_names: dict[str, str] = {}
    for s in crew:
        seen_in_watch: set[str] = set()
        for raw_name in s.watched_with:
            clean = raw_name.strip()
            if not clean:
                continue
            low = clean.lower()
            if low in seen_in_watch:
                continue
            seen_in_watch.add(low)
            display_names.setdefault(low, clean)
            grouped[low].append(s)

    leaders: list[AnchoredPersonStat] = []
    for low, items in grouped.items():
        avg = round(sum(i.rating for i in items) / len(items), 2)
        anchor = max(items, key=lambda i: (i.rating, i.watched_at, i.title))
        leaders.append(
            AnchoredPersonStat(
                name=display_names[low],
                watches=len(items),
                average_rating=avg,
                anchor_movie_id=anchor.movie_id,
                anchor_title=anchor.title,
                anchor_poster_url=anchor.poster_url,
            )
        )
    leaders.sort(key=lambda c: (-c.watches, -c.average_rating, c.name.lower()))
    return CompanionAnalytics(
        solo_watches=len(solo),
        crew_watches=len(crew),
        solo_pct=solo_pct,
        crew_pct=crew_pct,
        solo_avg_rating=solo_avg,
        crew_avg_rating=crew_avg,
        companions=tuple(leaders[:limit]),
    )


def compute_budget_scale(scoped: Sequence[DashboardWatchSample]) -> BudgetScaleAnalytics:
    """Compute Indie vs. Blockbuster budget tier breakdown and financial callouts."""
    budgeted = [s for s in scoped if s.budget is not None and s.budget > 0]
    total_budgeted = len(budgeted)

    by_movie: dict[str, list[DashboardWatchSample]] = defaultdict(list)
    for s in scoped:
        by_movie[s.movie_id].append(s)

    tiers: list[BudgetTierStat] = []
    for key, label, lo, hi in BUDGET_TIER_SPECS:
        matched = [
            s
            for s in budgeted
            if (s.budget or 0) >= lo and (hi is None or (s.budget or 0) <= hi)
        ]
        avg = round(sum(s.rating for s in matched) / len(matched), 2) if matched else 0.0
        pct = round((len(matched) / total_budgeted) * 100, 1) if total_budgeted else 0.0
        tiers.append(
            BudgetTierStat(
                tier_key=key,
                label=label,
                watches=len(matched),
                share_pct=pct,
                average_rating=avg,
            )
        )

    lowest_gem = None
    if budgeted:
        high_rated = [s for s in budgeted if s.rating >= 4]
        gem_pool = high_rated if high_rated else budgeted
        pick = min(gem_pool, key=lambda s: (s.budget or 0, -s.rating, s.title))
        lowest_gem = _anchor_movie(pick, by_movie[pick.movie_id])

    rev_samples = [s for s in scoped if s.revenue is not None and s.revenue > 0]
    biggest_bo = None
    if rev_samples:
        pick_bo = max(rev_samples, key=lambda s: (s.revenue or 0, s.rating, s.watched_at))
        biggest_bo = _anchor_movie(pick_bo, by_movie[pick_bo.movie_id])

    return BudgetScaleAnalytics(
        tiers=tuple(tiers),
        lowest_budget_gem=lowest_gem,
        biggest_box_office=biggest_bo,
    )
