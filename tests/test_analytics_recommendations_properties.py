"""Hypothesis property tests for pure Watchlist & Recommender analytics."""

from __future__ import annotations

from datetime import date

from hypothesis import given
from hypothesis import strategies as st

from analytics.dashboard_recommendations import (
    AnalyticsWatchlistSample,
    compute_recommendations_analytics,
    filter_watchlist_scope,
)

_watchlist_samples = st.lists(
    st.builds(
        AnalyticsWatchlistSample,
        watchlist_id=st.text(min_size=1, max_size=8),
        movie_id=st.text(min_size=1, max_size=8),
        title=st.text(min_size=1, max_size=24),
        year=st.one_of(st.none(), st.integers(min_value=1920, max_value=2030)),
        poster_url=st.none(),
        recommended_date=st.dates(min_value=date(2020, 1, 1), max_value=date(2027, 12, 31)),
        recommended_by=st.lists(
            st.sampled_from(["Maya", "maya ", "Sam", "Jordan", " ", "Alex"]),
            max_size=4,
        ).map(tuple),
        tags=st.just(()),
        notes=st.none(),
        is_watched=st.booleans(),
        current_rating=st.one_of(st.none(), st.integers(min_value=1, max_value=10)),
        watch_count=st.integers(min_value=0, max_value=5),
        last_watched_date=st.one_of(
            st.none(), st.dates(min_value=date(2020, 1, 1), max_value=date(2027, 12, 31))
        ),
        is_favorite=st.booleans(),
    ),
    max_size=25,
)


@given(samples=_watchlist_samples)
def test_recommendations_split_and_ranking_invariants(
    samples: list[AnalyticsWatchlistSample],
) -> None:
    report = compute_recommendations_analytics(samples, limit=8)
    assert report.total_recommended == len(samples)
    assert report.watched_count + report.unwatched_count == report.total_recommended

    if report.total_recommended == 0:
        assert report.watched_pct == 0.0
        assert report.unwatched_pct == 0.0
        assert report.recommenders == ()
        assert report.watched_avg_rating is None
    else:
        assert round(report.watched_pct + report.unwatched_pct, 1) == 100.0

    seen_names_lower: set[str] = set()
    for stat in report.recommenders:
        low = stat.name.lower()
        assert low not in seen_names_lower
        seen_names_lower.add(low)
        assert stat.watched_count + stat.unwatched_count == stat.total_recommended
        assert 0.0 <= stat.hit_rate_pct <= 100.0
        if stat.top_movie is not None:
            assert stat.top_movie.movie_id

    for prev, curr in zip(report.recommenders, report.recommenders[1:], strict=False):
        prev_key = (
            -prev.total_recommended,
            -prev.watched_count,
            -(prev.watched_avg_rating or 0.0),
            prev.name.lower(),
        )
        curr_key = (
            -curr.total_recommended,
            -curr.watched_count,
            -(curr.watched_avg_rating or 0.0),
            curr.name.lower(),
        )
        assert prev_key <= curr_key


@given(samples=_watchlist_samples)
def test_filter_watchlist_scope_invariants(samples: list[AnalyticsWatchlistSample]) -> None:
    start_d = date(2026, 1, 1)
    end_d = date(2026, 12, 31)
    assert (
        filter_watchlist_scope(
            samples, scope="all", selected_year=None, start_date=start_d, end_date=end_d
        )
        == samples
    )
    yr = filter_watchlist_scope(
        samples, scope="year", selected_year=2026, start_date=start_d, end_date=end_d
    )
    assert all(s.recommended_date.year == 2026 for s in yr)
    roll = filter_watchlist_scope(
        samples, scope="rolling_12m", selected_year=None, start_date=start_d, end_date=end_d
    )
    assert all(start_d <= s.recommended_date <= end_d for s in roll)
