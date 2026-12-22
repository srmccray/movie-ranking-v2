"""Hypothesis property and frontdoor API tests for M1-M7 analytics dashboard."""

from __future__ import annotations

from datetime import UTC, date, datetime, timedelta

from hypothesis import given
from hypothesis import strategies as st

from analytics.dashboard import compute_dashboard_report
from analytics.dashboard_models import DashboardWatchSample
from catalog.domain import TMDB_GENRE_NAMES

_SAMPLE_STRAT = st.lists(
    st.builds(
        DashboardWatchSample,
        movie_id=st.sampled_from(["m1", "m2", "m3", "m4"]),
        title=st.sampled_from(["Dune", "Arrival", "Blade Runner", "Sicario"]),
        year=st.sampled_from([1982, 2015, 2016, 2024, None]),
        poster_url=st.sampled_from(["https://img.test/p.jpg", None]),
        watched_at=st.integers(min_value=2025, max_value=2040).flatmap(
            lambda yr: st.integers(min_value=1, max_value=28).map(
                lambda day: datetime(yr, 6, day, 12, 0, tzinfo=UTC)
            )
        ),
        rating=st.integers(min_value=1, max_value=5),
        genre_ids=st.sampled_from([(878, 18), (18,), (28, 53)]),
        runtime_minutes=st.sampled_from([85, 110, 135, 166, None]),
        director=st.sampled_from(["Denis Villeneuve", "Ridley Scott", None]),
        top_cast=st.sampled_from([("Zendaya", "Rebecca Ferguson"), ("Amy Adams",)]),
        vote_average=st.sampled_from([6.0, 8.4, 9.0, None]),
        original_language=st.sampled_from(["en", "fr", "ja", None]),
        watch_format=st.sampled_from(["theater", "home", "airplane", None]),
        is_favorite=st.booleans(),
        tags=st.sampled_from([("sci-fi",), ("comfort-movie",), ()]),
    ),
    min_size=0,
    max_size=25,
)


@given(samples=_SAMPLE_STRAT, ref_year=st.integers(min_value=2027, max_value=2040))
def test_dashboard_rollover_and_invariants(
    samples: list[DashboardWatchSample], ref_year: int
) -> None:
    ref_date = date(ref_year, 7, 15)
    report = compute_dashboard_report(
        samples,
        scope="all",
        requested_year=None,
        reference_date=ref_date,
        genre_names_map=TMDB_GENRE_NAMES,
    )
    assert ref_year in report.available_years
    assert list(report.available_years) == sorted(report.available_years, reverse=True)
    assert report.hero.total_watches == len(samples)
    assert report.hero.total_rewatches == max(0, len(samples) - report.hero.unique_movies)
    assert sum(p.count for p in report.rating_distribution) == len(samples)
    assert sum(w.watches for w in report.weekday_cadence) == len(samples)
    assert len(report.monthly_pace) == 12
    assert len(report.runtime_buckets) == 4

    year_report = compute_dashboard_report(
        samples,
        scope="year",
        requested_year=ref_year,
        reference_date=ref_date,
        genre_names_map=TMDB_GENRE_NAMES,
    )
    assert year_report.selected_year == ref_year
    assert year_report.activity_start_date == date(ref_year, 1, 1)
    assert year_report.activity_end_date == date(ref_year, 12, 31)
    expected_yr_count = sum(1 for s in samples if s.watched_date.year == ref_year)
    assert year_report.hero.total_watches == expected_yr_count


def test_dashboard_edge_cases_calibration_streaks_and_rolling() -> None:
    ref = date(2027, 3, 10)
    samples = [
        DashboardWatchSample(
            movie_id="m1",
            title="Gem",
            year=1999,
            poster_url="https://img.test/gem.jpg",
            watched_at=datetime(2027, 3, 9, 12, 0, tzinfo=UTC),
            rating=5,
            genre_ids=(18,),
            runtime_minutes=85,
            director="Jane Doe",
            top_cast=("Actor One",),
            vote_average=5.0,
            original_language="ja",
            watch_format="theater",
            is_favorite=True,
            tags=("indie",),
        ),
        DashboardWatchSample(
            movie_id="m2",
            title="Hot Take",
            year=2024,
            poster_url="https://img.test/hot.jpg",
            watched_at=datetime(2027, 3, 8, 12, 0, tzinfo=UTC),
            rating=1,
            genre_ids=(28,),
            runtime_minutes=155,
            director="Jane Doe",
            top_cast=("Actor One", "Actor Two"),
            vote_average=9.0,
            original_language="en",
            watch_format="home",
            is_favorite=False,
            tags=("blockbuster",),
        ),
        DashboardWatchSample(
            movie_id="m1",
            title="Gem",
            year=1999,
            poster_url="https://img.test/gem.jpg",
            watched_at=datetime(2025, 1, 5, 12, 0, tzinfo=UTC),
            rating=4,
            genre_ids=(18,),
            runtime_minutes=85,
            director="Jane Doe",
            top_cast=("Actor One",),
            vote_average=5.0,
            original_language="ja",
            watch_format="airplane",
            is_favorite=True,
            tags=("indie",),
        ),
    ]
    all_rep = compute_dashboard_report(
        samples,
        scope="all",
        requested_year=None,
        reference_date=ref,
        genre_names_map=TMDB_GENRE_NAMES,
    )
    assert all_rep.hero.total_watches == 3
    assert all_rep.hero.unique_movies == 2
    assert all_rep.hero.total_rewatches == 1
    assert all_rep.hero.rewatch_rate == 33.3
    assert all_rep.hero.total_hours == 5.4
    assert all_rep.hero.average_runtime_minutes == 108
    assert all_rep.hero.average_rating == 3.33
    assert all_rep.hero.rating_mode == 5
    assert all_rep.hero.current_streak_days == 2
    assert all_rep.hero.longest_streak_days == 2
    assert all_rep.hero.favorites_count == 1
    assert all_rep.hero.most_rewatched_movie is not None
    assert all_rep.hero.most_rewatched_movie.movie_id == "m1"
    assert all_rep.hero.most_rewatched_movie.watches == 2
    assert all_rep.hero.most_rewatched_movie.average_rating == 4.5
    assert all_rep.hero.most_rewatched_movie.poster_url == "https://img.test/gem.jpg"

    assert all_rep.critic_calibration.compared_count == 3
    assert all_rep.critic_calibration.mean_delta == 0.17
    assert all_rep.critic_calibration.underrated_gem is not None
    assert all_rep.critic_calibration.underrated_gem.movie_id == "m1"
    assert all_rep.critic_calibration.underrated_gem.title == "Gem"
    assert all_rep.critic_calibration.underrated_gem.user_rating == 5
    assert all_rep.critic_calibration.underrated_gem.tmdb_five_star == 2.5
    assert all_rep.critic_calibration.underrated_gem.delta == 2.5
    assert all_rep.critic_calibration.hot_take is not None
    assert all_rep.critic_calibration.hot_take.movie_id == "m2"
    assert all_rep.critic_calibration.hot_take.title == "Hot Take"
    assert all_rep.critic_calibration.hot_take.user_rating == 1
    assert all_rep.critic_calibration.hot_take.tmdb_five_star == 4.5
    assert all_rep.critic_calibration.hot_take.delta == -3.5

    decade_rows = [
        (d.decade, d.label, d.watches, d.unique_movies, d.average_rating)
        for d in all_rep.decades
    ]
    assert decade_rows == [
        (1990, "1990s", 2, 1, 4.5),
        (2020, "2020s", 1, 1, 1.0),
    ]
    assert all_rep.golden_decade is not None
    assert all_rep.golden_decade.decade == 1990

    assert all_rep.top_directors[0].name == "Jane Doe"
    assert all_rep.top_directors[0].watches == 3
    assert all_rep.top_directors[0].average_rating == 3.33
    assert all_rep.top_directors[0].anchor_movie_id == "m1"
    assert all_rep.top_directors[0].anchor_title == "Gem"
    assert all_rep.top_directors[0].anchor_poster_url == "https://img.test/gem.jpg"
    assert [(c.name, c.watches) for c in all_rep.top_cast] == [("Actor One", 3), ("Actor Two", 1)]
    assert [m.movie_id for m in all_rep.top_rewatched] == ["m1"]

    fmt_rows = [
        (f.watch_format, f.watches, f.share_pct, f.average_rating) for f in all_rep.formats
    ]
    assert fmt_rows == [
        ("airplane", 1, 33.3, 4.0),
        ("home", 1, 33.3, 1.0),
        ("theater", 1, 33.3, 5.0),
    ]
    rt_rows = [
        (r.label, r.watches, r.share_pct, r.average_rating) for r in all_rep.runtime_buckets
    ]
    assert rt_rows == [
        ("<90m", 2, 66.7, 4.5),
        ("90-119m", 0, 0.0, 0.0),
        ("120-149m", 0, 0.0, 0.0),
        ("150m+", 1, 33.3, 1.0),
    ]
    assert [(lang.language, lang.watches, lang.share_pct) for lang in all_rep.languages] == [
        ("ja", 2, 66.7),
        ("en", 1, 33.3),
    ]
    assert [(t.tag, t.watches) for t in all_rep.top_tags] == [("blockbuster", 1), ("indie", 1)]
    assert [(p.rating, p.count, p.share_pct) for p in all_rep.rating_distribution] == [
        (1, 1, 33.3),
        (2, 0, 0.0),
        (3, 0, 0.0),
        (4, 1, 33.3),
        (5, 1, 33.3),
    ]
    assert all_rep.monthly_pace[-1].month_key == "2027-03"
    assert all_rep.monthly_pace[-1].label == "Mar"
    assert all_rep.monthly_pace[-1].watches == 2
    assert sum(w.watches for w in all_rep.weekday_cadence) == 3

    rolling_rep = compute_dashboard_report(
        samples,
        scope="rolling_12m",
        requested_year=None,
        reference_date=ref - timedelta(days=0),
        genre_names_map=TMDB_GENRE_NAMES,
    )
    assert rolling_rep.hero.total_watches == 2

    # Broken current streak when reference_date is far in the future, plus empty report edge case
    broken_streak_rep = compute_dashboard_report(
        samples,
        scope="all",
        requested_year=None,
        reference_date=date(2028, 1, 10),
        genre_names_map=TMDB_GENRE_NAMES,
    )
    assert broken_streak_rep.hero.current_streak_days == 0

    empty_rep = compute_dashboard_report(
        [],
        scope="year",
        requested_year=None,
        reference_date=date(2029, 1, 15),
        genre_names_map=TMDB_GENRE_NAMES,
    )
    assert empty_rep.selected_year == 2029
    assert empty_rep.available_years == (2029,)
    assert empty_rep.hero.total_watches == 0
    assert empty_rep.hero.rating_mode is None
    assert empty_rep.hero.rewatch_rate == 0.0
    assert empty_rep.golden_decade is None
    assert empty_rep.critic_calibration.compared_count == 0
    assert empty_rep.critic_calibration.mean_delta is None
    assert [m.month_key for m in empty_rep.monthly_pace][:2] == ["2029-01", "2029-02"]
