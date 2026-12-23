"""Pure Hypothesis property tests for analytics drill-down invariants (ADR-0009)."""

from __future__ import annotations

from datetime import date

from hypothesis import given
from hypothesis import strategies as st

from analytics.dashboard_models import DashboardScope, DashboardWatchSample
from analytics.drilldown import DrilldownKind, compute_drilldown_report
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
