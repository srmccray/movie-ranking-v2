"""Pure Hypothesis property & deterministic tests for companions & budget scale (ADR-0009)."""

from __future__ import annotations

from datetime import UTC, date, datetime

from hypothesis import given
from hypothesis import strategies as st

from analytics.dashboard.companions_scale import (
    compute_budget_scale,
    compute_companion_analytics,
)
from analytics.dashboard.models import DashboardScope, DashboardWatchSample
from analytics.dashboard.sections import compute_calibration
from analytics.drilldown.report import DrilldownKind, compute_drilldown_report
from tests.analytics_strategies import analytics_watch_sample_strategy

_GENRES = {878: "Science Fiction", 18: "Drama"}
_SAMPLE_STRAT = analytics_watch_sample_strategy()


@given(samples=st.lists(_SAMPLE_STRAT, max_size=15))
def test_companion_and_budget_scale_conservation_invariants(
    samples: list[DashboardWatchSample],
) -> None:
    comp = compute_companion_analytics(samples)
    assert comp.solo_watches + comp.crew_watches == len(samples)
    if len(samples) == 0:
        assert comp.solo_pct == 0.0 and comp.crew_pct == 0.0
    else:
        assert round(comp.solo_pct + comp.crew_pct, 1) == 100.0
    assert all(1.0 <= c.average_rating <= 5.0 for c in comp.companions)

    scale = compute_budget_scale(samples)
    budgeted_count = sum(1 for s in samples if s.budget is not None and s.budget > 0)
    assert sum(t.watches for t in scale.tiers) == budgeted_count
    if budgeted_count > 0:
        assert round(sum(t.share_pct for t in scale.tiers), 1) == 100.0
    for tier in scale.tiers:
        if tier.watches > 0:
            assert 1.0 <= tier.average_rating <= 5.0
        else:
            assert tier.average_rating == 0.0

    cal = compute_calibration(samples)
    if cal.compared_count > 0:
        total_pct = round(cal.higher_pct + cal.aligned_pct + cal.lower_pct, 1)
        assert total_pct == 100.0


@given(
    samples=st.lists(_SAMPLE_STRAT, max_size=12),
    kind=st.sampled_from(["companion", "budget_tier"]),
    scope=st.sampled_from(["all", "rolling_12m", "year"]),
)
def test_companion_and_budget_drilldown_scope_parity(
    samples: list[DashboardWatchSample],
    kind: DrilldownKind,
    scope: DashboardScope,
) -> None:
    value = "Alice" if kind == "companion" else "mega"
    report = compute_drilldown_report(
        samples,
        kind=kind,
        value=value,
        scope=scope,
        requested_year=2026 if scope == "year" else None,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert report.unique_movies == len(report.items)
    assert report.total_watches == sum(i.watches for i in report.items)


def test_companion_solo_and_budget_callouts_deterministic() -> None:
    s1 = DashboardWatchSample(
        movie_id="m1",
        title="Moonlight",
        year=2016,
        poster_url="/moon.jpg",
        watched_at=datetime(2026, 5, 1, tzinfo=UTC),
        rating=5,
        vote_average=8.4,
        watched_with=(),
        budget=4_000_000,
        revenue=65_000_000,
    )
    s2 = DashboardWatchSample(
        movie_id="m2",
        title="Dune: Part Two",
        year=2024,
        poster_url="/dune.jpg",
        watched_at=datetime(2026, 6, 1, tzinfo=UTC),
        rating=4,
        vote_average=8.2,
        watched_with=("Alice",),
        budget=190_000_000,
        revenue=711_000_000,
    )
    comp = compute_companion_analytics([s1, s2])
    assert comp.solo_watches == 1 and comp.crew_watches == 1
    assert comp.solo_pct == 50.0 and comp.crew_pct == 50.0
    assert comp.solo_avg_rating == 5.0 and comp.crew_avg_rating == 4.0
    assert comp.companions[0].name == "Alice"

    scale = compute_budget_scale([s1, s2])
    assert scale.lowest_budget_gem is not None and scale.lowest_budget_gem.movie_id == "m1"
    assert scale.biggest_box_office is not None and scale.biggest_box_office.movie_id == "m2"

    solo_rep = compute_drilldown_report(
        [s1, s2],
        kind="companion",
        value="__solo__",
        scope="all",
        requested_year=None,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert solo_rep.label == "Solo Watches" and solo_rep.total_watches == 1

    bad_tier = compute_drilldown_report(
        [s1, s2],
        kind="budget_tier",
        value="unknown",
        scope="all",
        requested_year=None,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert bad_tier.total_watches == 0

    assert [(t.tier_key, t.watches, t.share_pct, t.average_rating) for t in scale.tiers] == [
        ("indie", 1, 50.0, 5.0),
        ("mid", 0, 0.0, 0.0),
        ("tentpole", 0, 0.0, 0.0),
        ("mega", 1, 50.0, 4.0),
    ]
    s3 = DashboardWatchSample(
        movie_id="m3",
        title="Mid",
        year=2020,
        poster_url=None,
        watched_at=datetime(2026, 7, 1, tzinfo=UTC),
        rating=2,
        vote_average=8.0,
    )
    cal = compute_calibration([s1, s2, s3])
    assert cal.compared_count == 3
    assert (cal.higher_pct, cal.aligned_pct, cal.lower_pct) == (33.4, 33.3, 33.3)
    assert cal.underrated_gem is not None and cal.underrated_gem.movie_id == "m1"
    assert cal.hot_take is not None and cal.hot_take.movie_id == "m3"
    assert cal.consensus_favorite is not None and cal.consensus_favorite.movie_id == "m2"

    s_edge = DashboardWatchSample(
        movie_id="m4",
        title="Edge",
        year=2021,
        poster_url=None,
        watched_at=datetime(2026, 7, 2, tzinfo=UTC),
        rating=4,
        vote_average=7.5,  # tmdb_five=3.75, delta=+0.25 (aligned boundary)
    )
    cal_edge = compute_calibration([s_edge])
    assert (cal_edge.higher_pct, cal_edge.aligned_pct, cal_edge.lower_pct) == (0.0, 100.0, 0.0)
