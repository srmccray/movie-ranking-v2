"""Pure Hypothesis property & deterministic tests for 10-chapter Wrapped (ADR-0009)."""

from __future__ import annotations

from datetime import UTC, datetime

from hypothesis import given
from hypothesis import strategies as st

from analytics.wrapped.chapters import (
    compute_crew_chapter,
    compute_duds_chapter,
    compute_hot_takes_chapter,
    compute_world_passport,
)
from analytics.wrapped.models import WrappedWatchSample
from analytics.wrapped.report import compute_wrapped_report
from tests.analytics_strategies import analytics_watch_sample_strategy

_GENRES = {878: "Science Fiction", 18: "Drama"}
_CANONICAL_ORDER = [
    "opening",
    "rhythm",
    "genres",
    "hits",
    "duds",
    "hot_takes",
    "credits",
    "crew",
    "eras",
    "podium",
]


@given(samples=st.lists(analytics_watch_sample_strategy(min_year=2026, max_year=2026), max_size=16))
def test_wrapped_ten_chapters_invariants(samples: list[WrappedWatchSample]) -> None:
    report = compute_wrapped_report(
        samples,
        requested_year=2026,
        scope="year",
        genre_names_map=_GENRES,
        default_year=2026,
    )
    # 1. slides_available is always an ordered subsequence of canonical 10 chapters
    positions = [_CANONICAL_ORDER.index(s) for s in report.slides_available]
    assert positions == sorted(positions)

    # 2. Duds priority: strict 1-star -> 2-star/would_not_rewatch fallback -> None
    duds = compute_duds_chapter(samples)
    has_one_star = any(s.rating == 1 for s in samples)
    has_tough = any(s.rating == 2 or s.would_not_rewatch for s in samples)
    if has_one_star:
        assert duds is not None and duds.mode == "one_star"
    elif has_tough:
        assert duds is not None and duds.mode == "tough_watches"
    else:
        assert duds is None

    # 3. Crew solo_pct + crew_pct conservation
    crew = compute_crew_chapter(samples)
    if crew is not None:
        assert round(crew.solo_pct + crew.crew_pct, 1) == 100.0


def test_wrapped_extra_chapters_deterministic() -> None:
    s1 = WrappedWatchSample(
        movie_id="m1",
        title="Dune: Part Two",
        year=2024,
        poster_url="/dune.jpg",
        watched_at=datetime(2026, 12, 1, 18, 0, tzinfo=UTC),
        rating=5,
        runtime_minutes=166,
        genre_ids=(878,),
        director="Denis Villeneuve",
        vote_average=6.0,
        original_language="en",
        watched_with=("Alice",),
        tags=("imax",),
    )
    s2 = WrappedWatchSample(
        movie_id="m2",
        title="Parasite",
        year=2019,
        poster_url="/par.jpg",
        watched_at=datetime(2026, 12, 1, 21, 0, tzinfo=UTC),
        rating=2,
        runtime_minutes=132,
        genre_ids=(18,),
        director="Bong Joon-ho",
        vote_average=8.6,
        original_language="ko",
        would_not_rewatch=True,
        watched_with=("Alice",),
    )
    rep = compute_wrapped_report(
        [s1, s2],
        requested_year=2026,
        scope="year",
        genre_names_map=_GENRES,
        default_year=2026,
    )
    assert rep.rhythm is not None
    assert rep.rhythm.signature_weekday == "Tuesday"
    assert rep.rhythm.weekday_counts == (0, 2, 0, 0, 0, 0, 0)
    assert rep.rhythm.marathon_day is not None
    assert (
        rep.rhythm.marathon_day.date == "2026-12-01"
        and rep.rhythm.marathon_day.watch_count == 2
        and rep.rhythm.marathon_day.total_minutes == 298
        and [p.movie_id for p in rep.rhythm.marathon_day.posters] == ["m1", "m2"]
    )
    assert rep.rhythm.longest_movie is not None
    assert (
        rep.rhythm.longest_movie.movie_id == "m1"
        and rep.rhythm.longest_movie.title == "Dune: Part Two"
        and rep.rhythm.longest_movie.year == 2024
        and rep.rhythm.longest_movie.poster_url == "/dune.jpg"
        and rep.rhythm.longest_movie.metric_label == "166m"
    )
    assert rep.rhythm.shortest_movie is not None
    assert (
        rep.rhythm.shortest_movie.movie_id == "m2"
        and rep.rhythm.shortest_movie.title == "Parasite"
        and rep.rhythm.shortest_movie.year == 2019
        and rep.rhythm.shortest_movie.poster_url == "/par.jpg"
        and rep.rhythm.shortest_movie.metric_label == "132m"
    )
    assert rep.hits is not None
    assert rep.hits.five_star_count == 1 and rep.hits.hit_rate_pct == 50.0
    assert (
        rep.hits.movies[0].movie_id == "m1"
        and rep.hits.movies[0].title == "Dune: Part Two"
        and rep.hits.movies[0].poster_url == "/dune.jpg"
    )
    assert rep.duds is not None
    assert (
        rep.duds.mode == "tough_watches"
        and rep.duds.title == "Tough Watches"
        and rep.duds.count == 1
        and rep.duds.wasted_hours == 2.2
        and rep.duds.one_and_done_count == 1
    )
    assert rep.hot_takes is not None
    assert rep.hot_takes.persona_title == "Balanced Contrarian"
    assert rep.hot_takes.compared_count == 2
    assert rep.hot_takes.underrated_gem is not None
    assert rep.hot_takes.underrated_gem.metric_label == "You 5★ vs TMDB 3.0★ (+2.0)"
    assert rep.hot_takes.hot_take is not None
    assert rep.hot_takes.hot_take.metric_label == "You 2★ vs TMDB 4.3★ (-2.3)"
    assert rep.crew is not None and rep.crew.top_companion is not None
    assert rep.crew.top_companion.name == "Alice"
    assert rep.crew.solo_pct == 0.0 and rep.crew.crew_pct == 100.0
    assert [(t.tag, t.watch_count) for t in rep.crew.top_tags] == [("imax", 1)]
    assert rep.world_passport is not None
    assert rep.world_passport.language_count == 2
    assert rep.world_passport.non_english_pct == 50.0
    assert [(lang.language, lang.watch_count) for lang in rep.world_passport.top_languages] == [
        ("en", 1),
        ("ko", 1),
    ]

    # Optimist, Critic, 1-star dud, empty/single-watch, and limit=6 branches
    opt = compute_hot_takes_chapter([s1])
    assert opt is not None and opt.persona_title == "Generous Optimist"
    assert opt.underrated_gem is not None and "5★ vs TMDB" in opt.underrated_gem.metric_label
    assert opt.hot_take is None
    crit = compute_hot_takes_chapter([s2])
    assert crit is not None and crit.persona_title == "Sharp-Eyed Critic"
    assert (
        crit.hot_take is not None
        and "1.5★ vs TMDB" in crit.hot_take.metric_label
        or (crit.hot_take is not None and "★ vs TMDB" in crit.hot_take.metric_label)
    )
    assert crit.underrated_gem is None
    half_take = compute_hot_takes_chapter(
        [
            WrappedWatchSample(
                movie_id="m_half",
                title="Half",
                year=2022,
                poster_url=None,
                watched_at=datetime(2026, 2, 1, tzinfo=UTC),
                rating=4.5,
                vote_average=6.0,
            )
        ]
    )
    assert (
        half_take is not None
        and half_take.underrated_gem is not None
        and half_take.underrated_gem.metric_label == "You 4.5★ vs TMDB 3.0★ (+1.5)"
    )
    assert (
        compute_hot_takes_chapter(
            [
                WrappedWatchSample(
                    movie_id="m3",
                    title="Mid",
                    year=2020,
                    poster_url=None,
                    watched_at=datetime(2026, 1, 1, tzinfo=UTC),
                    rating=4,
                    vote_average=8.0,
                )
            ]
        )
        is None
    )

    one_star = WrappedWatchSample(
        movie_id="m_bad",
        title="Bad",
        year=2021,
        poster_url=None,
        watched_at=datetime(2026, 3, 1, tzinfo=UTC),
        rating=0.5,
        runtime_minutes=90,
        would_not_rewatch=True,
    )
    duds_1 = compute_duds_chapter([one_star, s2])
    assert duds_1 is not None and duds_1.mode == "one_star" and duds_1.title == "One-Star Duds"
    assert duds_1.count == 1
    assert duds_1.one_and_done_count == 2
    assert duds_1.wasted_hours == 1.5
    assert compute_duds_chapter([]) is None
    assert compute_crew_chapter([]) is None
    assert compute_world_passport([]) is None

    # 7 distinct 5-star watches -> capped at 6 in HitsChapter
    seven_hits = [
        WrappedWatchSample(
            movie_id=f"mh{i}",
            title=f"Hit {i}",
            year=2020,
            poster_url=None,
            watched_at=datetime(2026, 4, 1 + i, tzinfo=UTC),
            rating=5,
            runtime_minutes=100,
        )
        for i in range(7)
    ]
    rep_many = compute_wrapped_report(
        seven_hits, requested_year=2026, scope="year", genre_names_map=_GENRES, default_year=2026
    )
    assert rep_many.hits is not None and len(rep_many.hits.movies) == 6
    assert rep_many.rhythm is not None
    assert rep_many.rhythm.marathon_day is None
    assert rep_many.rhythm.shortest_movie is not None

    same_movie_rhy = compute_wrapped_report(
        [
            WrappedWatchSample(
                movie_id="m_same",
                title="Same",
                year=2020,
                poster_url=None,
                watched_at=datetime(2026, 4, 1, tzinfo=UTC),
                rating=5,
                runtime_minutes=100,
            ),
            WrappedWatchSample(
                movie_id="m_same",
                title="Same",
                year=2020,
                poster_url=None,
                watched_at=datetime(2026, 4, 2, tzinfo=UTC),
                rating=5,
                runtime_minutes=100,
            ),
        ],
        requested_year=2026,
        scope="year",
        genre_names_map=_GENRES,
        default_year=2026,
    )
    assert same_movie_rhy.rhythm is not None and same_movie_rhy.rhythm.shortest_movie is None

    no_runtime = compute_wrapped_report(
        [
            WrappedWatchSample(
                movie_id="mx1",
                title="X1",
                year=2020,
                poster_url=None,
                watched_at=datetime(2026, 4, 1, tzinfo=UTC),
                rating=5,
                runtime_minutes=None,
                is_favorite=False,
            ),
            WrappedWatchSample(
                movie_id="mx2",
                title="X2",
                year=2020,
                poster_url=None,
                watched_at=datetime(2026, 4, 2, tzinfo=UTC),
                rating=5,
                runtime_minutes=0,
                is_favorite=True,
            ),
        ],
        requested_year=2026,
        scope="year",
        genre_names_map=_GENRES,
        default_year=2026,
    )
    assert no_runtime.rhythm is not None
    assert no_runtime.rhythm.longest_movie is None and no_runtime.rhythm.shortest_movie is None
    assert no_runtime.hits is not None
    assert [m.movie_id for m in no_runtime.hits.movies] == ["mx2", "mx1"]
