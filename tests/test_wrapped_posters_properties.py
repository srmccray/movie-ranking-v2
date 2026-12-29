"""Pure Hypothesis property & deterministic tests for Wrapped chapter posters (ADR-0009)."""

from __future__ import annotations

from datetime import UTC, datetime

from hypothesis import given
from hypothesis import strategies as st

from analytics.wrapped.models import WrappedWatchSample
from analytics.wrapped.posters import (
    curate_genre_posters,
    select_bookends,
    select_opening_posters,
    select_person_sample_movies,
)
from analytics.wrapped.report import compute_wrapped_report

_GENRES = {878: "Science Fiction", 18: "Drama", 28: "Action", 53: "Thriller"}


def _sample_strategy() -> st.SearchStrategy[WrappedWatchSample]:
    return st.builds(
        WrappedWatchSample,
        movie_id=st.sampled_from(["m1", "m2", "m3", "m4"]),
        title=st.sampled_from(["Arrival", "Dune: Part Two", "Parasite", "Blade Runner 2049"]),
        year=st.sampled_from([2016, 2017, 2019, 2024]),
        poster_url=st.sampled_from([None, "/a.jpg", "/d.jpg", "/p.jpg"]),
        watched_at=st.datetimes(
            min_value=datetime(2026, 1, 1),
            max_value=datetime(2026, 12, 31),
            timezones=st.just(UTC),
        ),
        rating=st.integers(min_value=1, max_value=5),
        genre_ids=st.sampled_from([(878, 18), (18, 53), (28, 878), (53,)]),
        director=st.sampled_from(["Denis Villeneuve", "Bong Joon-ho"]),
        top_cast=st.sampled_from([("Amy Adams",), ("Zendaya",), ("Song Kang-ho",)]),
        is_favorite=st.booleans(),
    )


@given(samples=st.lists(_sample_strategy(), max_size=15))
def test_wrapped_chapter_posters_invariants(samples: list[WrappedWatchSample]) -> None:
    first, latest = select_bookends(samples)
    if not samples:
        assert first is None and latest is None
    else:
        assert first is not None and latest is not None
        assert first.watched_date <= latest.watched_date

    opening = select_opening_posters(samples, limit=8)
    assert len(opening) <= 8
    assert len({p.movie_id for p in opening}) == len(opening)

    report = compute_wrapped_report(
        samples,
        requested_year=2026,
        scope="year",
        genre_names_map=_GENRES,
        default_year=2026,
    )
    assert len(report.top_genre_posters) <= 3
    for person in (*report.top_directors, *report.top_cast):
        assert len(person.sample_movies) <= 3
        assert len({m.movie_id for m in person.sample_movies}) == len(person.sample_movies)


def test_greedy_genre_deduplication_and_sparse_bookends() -> None:
    s0 = WrappedWatchSample(
        movie_id="m0",
        title="Arrival",
        year=2016,
        poster_url="/arr.jpg",
        watched_at=datetime(2026, 1, 2, tzinfo=UTC),
        rating=5,
        genre_ids=(878,),
        director="Denis Villeneuve",
        top_cast=("Amy Adams",),
    )
    s1 = WrappedWatchSample(
        movie_id="m1",
        title="Dune: Part Two",
        year=2024,
        poster_url="/dune.jpg",
        watched_at=datetime(2026, 1, 5, tzinfo=UTC),
        rating=5,
        genre_ids=(878, 28),
        director="Denis Villeneuve",
        top_cast=("Zendaya",),
    )
    s2 = WrappedWatchSample(
        movie_id="m2",
        title="Mad Max: Fury Road",
        year=2015,
        poster_url="/fury.jpg",
        watched_at=datetime(2026, 8, 12, tzinfo=UTC),
        rating=3,
        genre_ids=(28,),
        director="George Miller",
        top_cast=("Charlize Theron",),
    )
    rep = compute_wrapped_report(
        [s0, s1, s2],
        requested_year=2026,
        scope="year",
        genre_names_map=_GENRES,
        default_year=2026,
    )
    assert rep.first_watch is not None and rep.first_watch.movie_id == "m0"
    assert rep.latest_watch is not None and rep.latest_watch.movie_id == "m2"
    assert len(rep.opening_posters) == 3
    assert rep.era_span is not None
    assert rep.era_span.oldest_poster_url == "/fury.jpg"
    assert rep.era_span.newest_poster_url == "/dune.jpg"

    # Greedy deduplication: Science Fiction (878) claims m0/m1 and Action (28) claims m2
    reps_by_gid = {g.genre_id: g.representative_title for g in rep.genres}
    assert reps_by_gid[878] in {"Arrival", "Dune: Part Two"}
    assert reps_by_gid[28] in {"Mad Max: Fury Road", "Dune: Part Two"}
    assert reps_by_gid[878] != reps_by_gid[28]

    # Fallback when all candidates in a genre are already claimed
    enriched, _ = curate_genre_posters([s1], rep.genres[:2])
    assert enriched[0].representative_title == "Dune: Part Two"
    assert enriched[1].representative_title == "Dune: Part Two"

    assert len(select_person_sample_movies([s1, s2], limit=1)) == 1
