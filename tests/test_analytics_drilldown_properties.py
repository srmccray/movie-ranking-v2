"""Pure Hypothesis property tests for analytics drill-down invariants (ADR-0009)."""

from __future__ import annotations

from datetime import date

from hypothesis import given
from hypothesis import strategies as st

from analytics.dashboard.models import DashboardScope, DashboardWatchSample
from analytics.drilldown.report import DrilldownKind, compute_drilldown_report
from tests.analytics_strategies import analytics_watch_sample_strategy

_GENRES = {878: "Science Fiction", 18: "Drama", 28: "Action"}


@given(
    samples=st.lists(analytics_watch_sample_strategy(), max_size=12),
    kind=st.sampled_from(
        [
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
            "runtime",
            "language",
            "companion",
            "budget_tier",
        ]
    ),
    scope=st.sampled_from(["all", "rolling_12m", "year"]),
)
def test_drilldown_report_invariants(
    samples: list[DashboardWatchSample],
    kind: DrilldownKind,
    scope: DashboardScope,
) -> None:
    value_map: dict[DrilldownKind, str] = {
        "genre": "878",
        "director": "Denis Villeneuve",
        "cast": "Zendaya",
        "decade": "2020s",
        "tag": "sci-fi",
        "day": "2026-12-20",
        "rating": "5",
        "month": "2026-12",
        "weekday": "0",
        "format": "theater",
        "runtime": "120-149m",
        "language": "en",
        "companion": "Alice",
        "budget_tier": "mega",
    }
    report = compute_drilldown_report(
        samples,
        kind=kind,
        value=value_map[kind],
        scope=scope,
        requested_year=2026 if scope == "year" else None,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert report.unique_movies == len(report.items)
    assert report.total_watches == sum(i.watches for i in report.items)
    if report.total_watches == 0:
        assert report.average_rating == 0.0
    else:
        assert 1.0 <= report.average_rating <= 5.0
        assert all(1.0 <= i.average_rating <= 5.0 for i in report.items)
        assert all(1 <= i.latest_rating <= 5 for i in report.items)


@given(samples=st.lists(analytics_watch_sample_strategy(), max_size=15))
def test_companion_solo_and_crew_form_disjoint_partition(
    samples: list[DashboardWatchSample],
) -> None:
    solo = compute_drilldown_report(
        samples,
        kind="companion",
        value="__solo__",
        scope="all",
        requested_year=None,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    crew = compute_drilldown_report(
        samples,
        kind="companion",
        value="__crew__",
        scope="all",
        requested_year=None,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert solo.label == "Solo Watches"
    assert crew.label == "With Crew"
    assert solo.total_watches + crew.total_watches == len(samples)


@given(
    samples=st.lists(analytics_watch_sample_strategy(), min_size=1, max_size=12),
    kpi=st.sampled_from(
        ["watches", "watch_time", "avg_rating", "rewatches", "streak", "favorites"]
    ),
    scope=st.sampled_from(["all", "rolling_12m", "year"]),
)
def test_kpi_slice1_ordering_and_summary_invariants(
    samples: list[DashboardWatchSample],
    kpi: str,
    scope: DashboardScope,
) -> None:
    report = compute_drilldown_report(
        samples,
        kind="kpi",
        value=kpi,
        scope=scope,
        requested_year=2026 if scope == "year" else None,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert report.unique_movies == len(report.items)
    assert report.total_watches == sum(i.watches for i in report.items)
    if report.total_watches == 0 and kpi not in ("rewatches", "favorites"):
        assert report.summary_kpis == ()
        return
    if report.summary_kpis:
        assert len(report.summary_kpis) == 3
    if kpi == "watches":
        ordinals = [i.last_watched_date.toordinal() for i in report.items]
        assert ordinals == sorted(ordinals, reverse=True)
        assert all((i.detail_meta or "").startswith("Watched ") for i in report.items)
    elif kpi == "avg_rating":
        ratings = [i.average_rating for i in report.items]
        assert ratings == sorted(ratings, reverse=True)
    elif kpi == "rewatches":
        assert all(i.watches >= 2 for i in report.items)
    elif kpi == "favorites":
        assert all(i.is_favorite for i in report.items)
    elif kpi == "streak" and report.items:
        assert all((i.detail_meta or "").startswith("Day ") for i in report.items)
