"""Hypothesis property tests for pure viewing analytics domain invariants."""

from __future__ import annotations

from datetime import UTC, date, datetime, timedelta

from hypothesis import given
from hypothesis import strategies as st

from analytics.dimensions import apportion_percentages
from analytics.domain import (
    WatchAnalyticsSample,
    best_streak_window,
    compute_activity_days,
    compute_genre_breakdown,
    compute_rating_distribution,
    compute_summary_stats,
    longest_streak,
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
    assert [r for r, _ in dist] == [step / 2.0 for step in range(1, 11)]
    assert sum(c for _, c in dist) == len(samples)

    if samples:
        assert 0.5 <= stats.average_rating <= 5.0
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


def test_analytics_exact_edges_december_streaks_and_genres() -> None:
    dec_start, dec_end = rolling_year_bounds(date(2026, 12, 15))
    assert dec_end == date(2026, 12, 31)
    assert dec_start <= date(2025, 12, 1)

    s1 = WatchAnalyticsSample("m1", datetime(2026, 5, 1, 23, 0, tzinfo=UTC), 4, (18, 18, 999), 100)
    s2 = WatchAnalyticsSample("m2", datetime(2026, 5, 2, 10, 0, tzinfo=UTC), 5, (18,), None)
    s3 = WatchAnalyticsSample("m3", datetime(2026, 5, 5, 10, 0, tzinfo=UTC), 3, (28,), 90)
    s4 = WatchAnalyticsSample("m4", datetime(2026, 5, 6, 10, 0), 4, (28,), 80)
    s5 = WatchAnalyticsSample("m5", datetime(2026, 5, 7, 10, 0, tzinfo=UTC), 4, (28,), 70)

    stats = compute_summary_stats([s1, s2, s3, s4, s5])
    assert stats.unique_movies == 5
    assert stats.total_watches == 5
    assert stats.total_rewatches == 0
    assert stats.average_rating == 4.0
    assert stats.total_runtime_minutes == 340
    assert stats.longest_streak_days == 3

    act = compute_activity_days(
        [s1, s2, s3], start_date=date(2026, 5, 1), end_date=date(2026, 5, 2)
    )
    assert act == [(date(2026, 5, 1), 1), (date(2026, 5, 2), 1)]

    genres = compute_genre_breakdown([s1, s2, s3], {18: "Drama", 28: "Action"})
    assert genres[0].genre_name == "Drama" and genres[0].watch_count == 2
    assert genres[0].average_rating == 4.5
    assert [g.genre_name for g in genres[1:]] == ["Action", "Genre 999"]


@given(
    dates=st.sets(st.dates(min_value=date(2025, 1, 1), max_value=date(2026, 12, 31)), max_size=30)
)
def test_best_streak_window_invariants(dates: set[date]) -> None:
    win = best_streak_window(dates)
    if not dates:
        assert win is None
        assert longest_streak(dates) == 0
        return
    assert win is not None
    start_d, end_d, length = win
    assert length == longest_streak(dates)
    assert (end_d - start_d).days + 1 == length
    assert all(start_d + timedelta(days=i) in dates for i in range(length))
    assert (start_d - timedelta(days=1)) not in dates
    assert (end_d + timedelta(days=1)) not in dates


def test_best_streak_window_tie_breaks_to_most_recent() -> None:
    assert best_streak_window(set()) is None
    assert best_streak_window({date(2026, 1, 1), date(2026, 1, 5)}) == (
        date(2026, 1, 5),
        date(2026, 1, 5),
        1,
    )
    assert best_streak_window(
        {
            date(2026, 1, 1),
            date(2026, 1, 2),
            date(2026, 3, 10),
            date(2026, 3, 11),
        }
    ) == (date(2026, 3, 10), date(2026, 3, 11), 2)


@given(counts=st.lists(st.integers(min_value=0, max_value=500), min_size=1, max_size=25))
def test_apportion_percentages_conservation_and_monotonicity(counts: list[int]) -> None:
    for decimals, target in ((1, 100.0), (0, 100.0)):
        pcts = apportion_percentages(counts, decimals=decimals)
        assert len(pcts) == len(counts)
        if sum(counts) == 0:
            assert all(p == 0.0 for p in pcts)
            continue
        assert round(sum(pcts), decimals) == target
        nonzero = sum(1 for c in counts if c > 0)
        scale = 10**decimals
        for i, c in enumerate(counts):
            if c == 0:
                assert pcts[i] == 0.0
            elif nonzero <= 100 * scale:
                assert pcts[i] > 0.0
        for i in range(len(counts)):
            for j in range(len(counts)):
                if counts[i] > counts[j]:
                    assert pcts[i] >= pcts[j]


def test_apportion_percentages_exact_edge_cases() -> None:
    assert apportion_percentages([]) == ()
    assert apportion_percentages([0, 0]) == (0.0, 0.0)
    assert apportion_percentages([65, 1], decimals=1) == (98.5, 1.5)
    assert apportion_percentages([65, 1], decimals=0) == (98.0, 2.0)
    assert apportion_percentages([1, 1, 1], decimals=1) == (33.4, 33.3, 33.3)
    assert apportion_percentages([2500, 1], decimals=1) == (99.9, 0.1)
