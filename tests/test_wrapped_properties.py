"""Hypothesis property tests and edge-case assertions for Wrapped aggregator."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

from hypothesis import given
from hypothesis import strategies as st

from analytics.wrapped import WrappedWatchSample, compute_wrapped_report
from catalog.domain import TMDB_GENRE_NAMES

_BASE_DT = datetime(2025, 1, 1, tzinfo=UTC)
_SAMPLE_STRAT = st.builds(
    WrappedWatchSample,
    movie_id=st.sampled_from(["m1", "m2", "m3", "m4"]),
    title=st.sampled_from(["Dune", "Arrival", "Blade Runner", "Interstellar"]),
    year=st.sampled_from([1982, 2014, 2016, 2024]),
    poster_url=st.just(None),
    watched_at=st.integers(min_value=0, max_value=720).map(
        lambda d: _BASE_DT + timedelta(days=d)
    ),
    rating=st.integers(min_value=1, max_value=5),
    runtime_minutes=st.sampled_from([90, 120, 166, None]),
    genre_ids=st.sampled_from([(878, 12), (18,), (28, 878)]),
    director=st.sampled_from(["Denis Villeneuve", "Christopher Nolan", None]),
    top_cast=st.sampled_from([("Amy Adams", "Zendaya"), ("Ryan Gosling",)]),
    budget=st.sampled_from([47_000_000, 190_000_000, None]),
    vote_count=st.sampled_from([500, 5800, 17500, None]),
    watch_format=st.sampled_from(["theater", "home", "airplane", None]),
    is_favorite=st.booleans(),
)


@given(samples=st.lists(_SAMPLE_STRAT, min_size=0, max_size=25))
def test_wrapped_invariants_across_all_time_and_year(
    samples: list[WrappedWatchSample],
) -> None:
    report_all = compute_wrapped_report(
        samples,
        requested_year=None,
        scope="all",
        genre_names_map=TMDB_GENRE_NAMES,
    )
    assert report_all.selected_year is None
    assert report_all.total_watches == len(samples)
    assert report_all.unique_movies <= report_all.total_watches
    assert report_all.total_rewatches == report_all.total_watches - report_all.unique_movies
    assert report_all.total_hours >= 0.0
    assert report_all.longest_streak_days <= report_all.total_watches

    report_yr = compute_wrapped_report(
        samples,
        requested_year=None,
        scope="year",
        genre_names_map=TMDB_GENRE_NAMES,
    )
    if samples:
        assert report_yr.selected_year == report_yr.available_years[0]
        assert report_yr.total_watches >= 1
        assert "opening" in report_yr.slides_available
    else:
        assert report_yr.total_watches == 0
        assert report_yr.slides_available == ()


def test_wrapped_sparse_year_rewatch_archetype_and_highlights() -> None:
    sparse = [
        WrappedWatchSample(
            movie_id="m1",
            title="Arrival",
            year=2016,
            poster_url=None,
            watched_at=datetime(2026, 3, 15, tzinfo=UTC),
            rating=5,
            runtime_minutes=116,
            genre_ids=(18, 878),
            director="Denis Villeneuve",
            top_cast=("Amy Adams",),
            budget=47_000_000,
            vote_count=17500,
            watch_format="theater",
            is_favorite=True,
        )
    ]
    report = compute_wrapped_report(
        sparse, requested_year=2026, scope="year", genre_names_map=TMDB_GENRE_NAMES
    )
    assert report.era_span is None
    assert report.biggest_blockbuster is not None
    assert report.biggest_blockbuster.metric_label == "$47M budget"
    assert report.hidden_gem is None
    assert report.archetype.title == "Drama Connoisseur"
    assert report.podium[0].is_favorite is True

    rewatch_heavy = [
        WrappedWatchSample(
            movie_id="m1",
            title="Dune",
            year=2024,
            poster_url=None,
            watched_at=datetime(2026, 1, 1 + i, tzinfo=UTC),
            rating=4,
            runtime_minutes=150,
            genre_ids=(878,),
        )
        for i in range(4)
    ]
    rw_report = compute_wrapped_report(
        rewatch_heavy, requested_year=2026, scope="year", genre_names_map=TMDB_GENRE_NAMES
    )
    assert rw_report.archetype.title == "Comfort Rewatch Loyalist"
    assert rw_report.archetype.tagline == "You return to the films that moved you most."
    assert rw_report.longest_streak_days == 4


def test_wrapped_exact_fields_and_edge_cases() -> None:
    empty = compute_wrapped_report(
        [], requested_year=None, scope="year", genre_names_map=TMDB_GENRE_NAMES, default_year=2026
    )
    assert empty.selected_year == 2026
    assert empty.available_years == ()
    assert empty.total_runtime_minutes == 0
    assert empty.total_hours == 0.0
    assert empty.average_rating == 0.0
    assert empty.longest_streak_days == 0
    assert empty.peak_month is None
    assert empty.archetype.title == "Opening Night"
    assert "Log your first watch" in empty.archetype.tagline
    assert empty.top_directors == ()
    assert empty.top_cast == ()
    assert empty.format_breakdown == ()
    assert empty.podium == ()
    assert empty.slides_available == ()

    samples = [
        WrappedWatchSample(
            movie_id="m1",
            title="Indie Gem",
            year=1999,
            poster_url="p1.jpg",
            watched_at=datetime(2026, 2, 1, tzinfo=UTC),
            rating=5,
            runtime_minutes=120,
            genre_ids=(18, 878, 28, 35, 12, 14, 27),
            director="Jane Director",
            top_cast=("Actor A", "Actor B", " ", "Actor C", "Actor D", "Actor E", "Actor F"),
            budget=500_000,
            vote_count=120,
            watch_format="theater",
            is_favorite=True,
        ),
        WrappedWatchSample(
            movie_id="m2",
            title="Mega Blockbuster",
            year=2024,
            poster_url="p2.jpg",
            watched_at=datetime(2026, 2, 2, tzinfo=UTC),
            rating=3,
            runtime_minutes=180,
            genre_ids=(28,),
            director="Max Budget",
            top_cast=("Actor A",),
            budget=200_000_000,
            vote_count=20_000,
            watch_format="home",
            is_favorite=False,
        ),
        WrappedWatchSample(
            movie_id="m3",
            title="Mid Film",
            year=2010,
            poster_url=None,
            watched_at=datetime(2026, 5, 10, tzinfo=UTC),
            rating=4,
            runtime_minutes=90,
            genre_ids=(35,),
            director="Jane Director",
            top_cast=("Actor B",),
            budget=0,
            vote_count=5000,
            watch_format="theater",
            is_favorite=False,
        ),
        WrappedWatchSample(
            movie_id="m4",
            title="Older Watch",
            year=2005,
            poster_url=None,
            watched_at=datetime(2025, 4, 1, tzinfo=UTC),
            rating=4,
            runtime_minutes=100,
            genre_ids=(18,),
        ),
    ]

    rep = compute_wrapped_report(
        samples, requested_year=2026, scope="year", genre_names_map=TMDB_GENRE_NAMES
    )
    assert rep.selected_year == 2026
    assert rep.scope == "year"
    assert rep.available_years == (2026, 2025)
    assert rep.total_watches == 3
    assert rep.unique_movies == 3
    assert rep.total_rewatches == 0
    assert rep.total_runtime_minutes == 390
    assert rep.total_hours == 6.5
    assert rep.average_rating == 4.0
    assert rep.longest_streak_days == 2
    assert rep.peak_month is not None
    assert (rep.peak_month.month, rep.peak_month.month_name, rep.peak_month.watch_count) == (
        2,
        "February",
        2,
    )
    assert len(rep.genres) == 6
    assert rep.archetype.title == "Action Explorer"
    assert "Action" in rep.archetype.tagline
    assert len(rep.top_directors) == 2
    assert rep.top_directors[0].name == "Jane Director"
    assert rep.top_directors[0].watch_count == 2
    assert rep.top_directors[0].average_rating == 4.5
    assert len(rep.top_cast) == 5
    assert rep.top_cast[0].name == "Actor B"
    assert rep.top_cast[1].name == "Actor A"
    assert rep.era_span is not None
    assert (rep.era_span.oldest_year, rep.era_span.newest_year) == (1999, 2024)
    assert rep.biggest_blockbuster is not None
    assert rep.biggest_blockbuster.title == "Mega Blockbuster"
    assert rep.biggest_blockbuster.metric_label == "$200M budget"
    assert rep.hidden_gem is not None
    assert rep.hidden_gem.title == "Indie Gem"
    assert rep.hidden_gem.metric_label == "5 ★ · 120 TMDB votes"
    assert [(f.watch_format, f.count) for f in rep.format_breakdown] == [
        ("theater", 2),
        ("home", 1),
    ]
    assert [p.title for p in rep.podium] == ["Indie Gem", "Mid Film", "Mega Blockbuster"]
    assert rep.slides_available == (
        "opening",
        "rhythm",
        "genres",
        "hits",
        "credits",
        "eras",
        "podium",
    )

    # Small budget formatting (<$1M) when only Indie Gem is in scope
    small = compute_wrapped_report(
        [samples[0]], requested_year=2026, scope="year", genre_names_map=TMDB_GENRE_NAMES
    )
    assert small.biggest_blockbuster is not None
    assert small.biggest_blockbuster.metric_label == "$500,000 budget"
    assert small.hidden_gem is None
