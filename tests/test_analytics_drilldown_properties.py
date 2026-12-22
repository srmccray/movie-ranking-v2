"""Pure Hypothesis property tests for analytics drill-down domain logic (ADR-0009)."""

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
        runtime_minutes=st.just(120),
        director=st.sampled_from(["Denis Villeneuve", "Bong Joon-ho"]),
        top_cast=st.sampled_from([("Timothee Chalamet", "Zendaya"), ("Amy Adams",)]),
        tags=st.sampled_from([("sci-fi", "imax"), ("comfort-movie",)]),
    )


@given(
    samples=st.lists(_sample_strategy(), max_size=12),
    kind=st.sampled_from(["genre", "director", "cast", "decade", "tag"]),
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


def test_drilldown_edge_cases_and_name_resolution() -> None:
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
    by_name = compute_drilldown_report(
        [s1],
        kind="genre",
        value="science fiction",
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
    assert bad_genre.total_watches == 0 and bad_genre.items == ()
    bad_decade = compute_drilldown_report(
        [s1],
        kind="decade",
        value="invalid",
        scope="all",
        requested_year=None,
        reference_date=date(2026, 12, 20),
        genre_names_map=_GENRES,
    )
    assert bad_decade.total_watches == 0
