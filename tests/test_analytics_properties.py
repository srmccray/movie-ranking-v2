"""Hypothesis property tests for pure viewing analytics domain invariants."""

from __future__ import annotations

from datetime import UTC, date, datetime, timedelta

from hypothesis import given
from hypothesis import strategies as st

from analytics.domain import (
    WatchAnalyticsSample,
    compute_activity_days,
    compute_genre_breakdown,
    compute_rating_distribution,
    compute_summary_stats,
    rolling_year_bounds,
)

_BASE_DT = datetime(2026, 1, 1, tzinfo=UTC)
_SAMPLE_STRAT = st.builds(
    WatchAnalyticsSample,
    movie_id=st.sampled_from(["m1", "m2", "m3", "m4"]),
    watched_at=st.integers(min_value=0, max_value=90).map(lambda d: _BASE_DT + timedelta(days=d)),
    rating=st.integers(min_value=1, max_value=5),
    genre_ids=st.lists(st.sampled_from([18, 28, 35, 878]), min_size=1, max_size=3).map(tuple),
    runtime_minutes=st.integers(min_value=80, max_value=200),
)


@given(samples=st.lists(_SAMPLE_STRAT, min_size=0, max_size=25))
def test_summary_and_rating_distribution_conservation_invariants(
    samples: list[WatchAnalyticsSample],
) -> None:
    stats = compute_summary_stats(samples)
    assert stats.total_watches == len(samples)
    assert stats.unique_movies <= stats.total_watches
    assert stats.total_rewatches == stats.total_watches - stats.unique_movies

    dist = compute_rating_distribution(samples)
    assert [r for r, _ in dist] == [1, 2, 3, 4, 5]
    assert sum(c for _, c in dist) == len(samples)

    if samples:
        assert 1.0 <= stats.average_rating <= 5.0
        assert stats.longest_streak_days >= 1
    else:
        assert stats.average_rating == 0.0
        assert stats.longest_streak_days == 0


@given(
    samples=st.lists(_SAMPLE_STRAT, min_size=1, max_size=15),
    today=st.dates(min_value=date(2026, 1, 1), max_value=date(2026, 12, 31)),
)
def test_activity_bounds_and_genre_breakdown_consistency(
    samples: list[WatchAnalyticsSample],
    today: date,
) -> None:
    start_d, end_d = rolling_year_bounds(today)
    assert start_d <= end_d
    assert start_d.weekday() == 6  # Sunday

    days = compute_activity_days(samples, start_date=start_d, end_date=end_d)
    assert all(start_d <= d <= end_d and c > 0 for d, c in days)

    genres = compute_genre_breakdown(
        samples, {18: "Drama", 28: "Action", 35: "Comedy", 878: "Sci-Fi"}
    )
    counts = [g.watch_count for g in genres]
    assert counts == sorted(counts, reverse=True)
