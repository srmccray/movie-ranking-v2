"""Pure Hypothesis property & deterministic tests for analytics drill-down (ADR-0009)."""

from __future__ import annotations

from datetime import UTC, date, datetime

from hypothesis import given
from hypothesis import strategies as st

from analytics.dashboard_models import DashboardScope, DashboardWatchSample
from analytics.drilldown import DrilldownKind, compute_drilldown_report

_GENRES = {878: "Science Fiction", 18: "Drama", 28: "Action"}


def _sample_strategy() -> st.SearchStrategy[DashboardWatchSample]:
    return st.builds(
        DashboardWatchSample,
        movie_id=st.sampled_from(["m1", "m2", "m3"]),
        title=st.sampled_from(["Dune: Part Two", "Arrival", "Parasite"]),
        year=st.sampled_from([1999, 2016, 2024]),
        poster_url=st.just(None),
        watched_at=st.datetimes(
            min_value=datetime(2024, 1, 1),
            max_value=datetime(2026, 12, 31),
            timezones=st.just(UTC),
        ),
        rating=st.integers(min_value=1, max_value=5),
        genre_ids=st.sampled_from([(878, 18), (18,), (28,)]),
        runtime_minutes=st.sampled_from([85, 110, 130, 165]),
        director=st.sampled_from(["Denis Villeneuve", "Bong Joon-ho"]),
        top_cast=st.sampled_from([("Timothee Chalamet", "Zendaya"), ("Amy Adams",)]),
        tags=st.sampled_from([("sci-fi", "imax"), ("comfort-movie",)]),
        watch_format=st.sampled_from(["home", "theater", "airplane"]),
        original_language=st.sampled_from(["en", "ko"]),
    )


@given(
    samples=st.lists(_sample_strategy(), max_size=12),
    kind=st.sampled_from([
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
    ]),
    scope=st.sampled_from(["all", "rolling_12m", "year"]),
)
def test_drilldown_report_invariants(
    samples: list[DashboardWatchSample],
    kind: DrilldownKind,
    scope: DashboardScope,
) -> None:
    value_map = {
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


def test_drilldown_parsers_and_empty_branches() -> None:
    s1 = DashboardWatchSample(
        movie_id="m1",
        title="Dune: Part Two",
        year=2024,
        poster_url=None,
        watched_at=datetime(2026, 5, 1, tzinfo=UTC),
        rating=5,
        genre_ids=(878,),
        director="Denis Villeneuve",
        top_cast=("Zendaya",),
        tags=("sci-fi",),
    )
    by_id = compute_drilldown_report(
        [s1],
        kind="genre",
        value=" 878 ",
        scope="all",
        requested_year=None,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert by_id.value == "878" and by_id.label == "Science Fiction" and by_id.unique_movies == 1
    unk_id = compute_drilldown_report(
        [s1],
        kind="genre",
        value="999",
        scope="all",
        requested_year=None,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert unk_id.label == "999" and unk_id.total_watches == 0
    neg_id = compute_drilldown_report(
        [s1],
        kind="genre",
        value="-5",
        scope="all",
        requested_year=None,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert neg_id.label == "-5" and neg_id.total_watches == 0
    by_name = compute_drilldown_report(
        [s1],
        kind="genre",
        value=" science fiction ",
        scope="all",
        requested_year=None,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert by_name.label == "Science Fiction" and by_name.unique_movies == 1
    bad_genre = compute_drilldown_report(
        [s1],
        kind="genre",
        value="nonexistent",
        scope="all",
        requested_year=None,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert (
        bad_genre.total_watches == 0
        and bad_genre.unique_movies == 0
        and bad_genre.average_rating == 0.0
        and bad_genre.label == "nonexistent"
        and bad_genre.items == ()
    )
    bad_decade = compute_drilldown_report(
        [s1],
        kind="decade",
        value="invalid",
        scope="all",
        requested_year=None,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert bad_decade.total_watches == 0 and bad_decade.label == "invalid"


def test_drilldown_matching_boundaries_aggregation_and_sorting() -> None:
    samples = [
        DashboardWatchSample(
            movie_id="m_old",
            title="Ancient",
            year=1879,
            poster_url=None,
            watched_at=datetime(2026, 1, 1, tzinfo=UTC),
            rating=3,
        ),
        DashboardWatchSample(
            movie_id="m_1880",
            title="First Film",
            year=1880,
            poster_url=None,
            watched_at=datetime(2026, 1, 2, tzinfo=UTC),
            rating=4,
        ),
        DashboardWatchSample(
            movie_id="m_none",
            title="No Year",
            year=None,
            poster_url=None,
            watched_at=datetime(2026, 1, 3, tzinfo=UTC),
            rating=4,
            director=None,
        ),
        DashboardWatchSample(
            movie_id="m_multi",
            title="Alpha",
            year=1995,
            poster_url="/p1.jpg",
            watched_at=datetime(2026, 2, 1, tzinfo=UTC),
            rating=4,
            director=" Denis Villeneuve ",
            top_cast=("Timothee", " Zendaya "),
            tags=("Sci-Fi",),
            is_favorite=True,
        ),
        DashboardWatchSample(
            movie_id="m_multi",
            title="Alpha",
            year=1995,
            poster_url=None,
            watched_at=datetime(2026, 6, 1, tzinfo=UTC),
            rating=5,
            director=" Denis Villeneuve ",
            top_cast=("Timothee", " Zendaya "),
            tags=("Sci-Fi",),
            is_favorite=False,
        ),
        DashboardWatchSample(
            movie_id="m_multi",
            title="Alpha",
            year=1995,
            poster_url=None,
            watched_at=datetime(2026, 6, 1, tzinfo=UTC),
            rating=5,
            director=" Denis Villeneuve ",
            top_cast=("Timothee", " Zendaya "),
            tags=("Sci-Fi",),
            is_favorite=False,
        ),
        DashboardWatchSample(
            movie_id="m_beta",
            title="Beta",
            year=1998,
            poster_url="/beta.jpg",
            watched_at=datetime(2025, 1, 1, tzinfo=UTC),
            rating=4,
            director="Denis Villeneuve",
            top_cast=("Zendaya",),
            tags=("sci-fi",),
        ),
        DashboardWatchSample(
            movie_id="m_gamma",
            title="Gamma",
            year=1999,
            poster_url="/gamma.jpg",
            watched_at=datetime(2025, 1, 1, tzinfo=UTC),
            rating=4,
            director="Denis Villeneuve",
            top_cast=("Zendaya",),
            tags=("sci-fi",),
        ),
        DashboardWatchSample(
            movie_id="m_delta",
            title="Delta",
            year=1999,
            poster_url="/delta.jpg",
            watched_at=datetime(2026, 3, 1, tzinfo=UTC),
            rating=4,
            director="Denis Villeneuve",
            top_cast=("Zendaya",),
            tags=("sci-fi",),
        ),
    ]

    dec_1880 = compute_drilldown_report(
        samples,
        kind="decade",
        value=" 1885 ",
        scope="all",
        requested_year=None,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert dec_1880.label == "1880s" and [i.movie_id for i in dec_1880.items] == ["m_1880"]

    dir_rep = compute_drilldown_report(
        samples,
        kind="director",
        value="  denis villeneuve  ",
        scope="all",
        requested_year=None,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert dir_rep.label == "Denis Villeneuve"
    assert dir_rep.value == "denis villeneuve"
    assert dir_rep.total_watches == 6
    assert dir_rep.unique_movies == 4
    assert dir_rep.average_rating == 4.33
    assert [i.movie_id for i in dir_rep.items] == ["m_multi", "m_delta", "m_beta", "m_gamma"]
    top = dir_rep.items[0]
    assert (
        top.watches == 3
        and top.latest_rating == 5
        and top.average_rating == 4.67
        and top.poster_url == "/p1.jpg"
        and top.last_watched_date == date(2026, 6, 1)
        and top.is_favorite is True
    )

    cast_rep = compute_drilldown_report(
        samples,
        kind="cast",
        value=" zendaya ",
        scope="rolling_12m",
        requested_year=None,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert cast_rep.label == "Zendaya"
    assert cast_rep.selected_year is None
    assert [i.movie_id for i in cast_rep.items] == ["m_multi", "m_delta"]

    no_cast = compute_drilldown_report(
        samples,
        kind="cast",
        value="Nobody",
        scope="year",
        requested_year=2026,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert (
        no_cast.label == "Nobody"
        and no_cast.selected_year == 2026
        and no_cast.total_watches == 0
    )

    tag_rep = compute_drilldown_report(
        samples,
        kind="tag",
        value=" #SCI-FI ",
        scope="year",
        requested_year=2026,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert tag_rep.label == "#sci-fi" and tag_rep.value == "#SCI-FI" and tag_rep.unique_movies == 2


def test_drilldown_extended_dimensions_and_invalid_inputs() -> None:
    s_ok = DashboardWatchSample(
        movie_id="m1",
        title="Arrival",
        year=2016,
        poster_url=None,
        watched_at=datetime(2026, 12, 19, 12, 0, tzinfo=UTC),
        rating=4,
        genre_ids=(878,),
        runtime_minutes=116,
        watch_format="theater",
        original_language="en",
    )
    cases: list[tuple[DrilldownKind, str, str, int]] = [
        ("day", "2026-12-19", "Dec 19, 2026", 1),
        ("day", "bad-date", "bad-date", 0),
        ("rating", "4", "4 ★ Watches", 1),
        ("rating", "9", "9", 0),
        ("month", "2026-12", "Dec 2026", 1),
        ("month", "2026-13", "2026-13", 0),
        ("month", "bad", "bad", 0),
        ("weekday", "5", "Saturdays", 1),
        ("weekday", "8", "8", 0),
        ("format", "theater", "Theater Watches", 1),
        ("runtime", "90-119m", "Runtime: 90-119m", 1),
        ("runtime", "unknown", "unknown", 0),
        ("language", "en", "Language: EN", 1),
    ]
    for kind, val, exp_label, exp_count in cases:
        rep = compute_drilldown_report(
            [s_ok],
            kind=kind,
            value=val,
            scope="all",
            requested_year=None,
            reference_date=date(2026, 12, 20),
            genre_names_map=_GENRES,
        )
        assert rep.label == exp_label and rep.total_watches == exp_count
