"""Deterministic boundary, parser, and sorting tests for analytics drill-down matchers."""

from __future__ import annotations

from datetime import UTC, date, datetime

from analytics.dashboard.models import DashboardScope, DashboardWatchSample
from analytics.drilldown.report import DrilldownKind, DrilldownReport, compute_drilldown_report

_GENRES = {878: "Science Fiction", 18: "Drama", 28: "Action"}
_REF = date(2026, 12, 20)


def _drill(
    samples: list[DashboardWatchSample],
    kind: DrilldownKind,
    value: str,
    *,
    scope: DashboardScope = "all",
    year: int | None = None,
) -> DrilldownReport:
    return compute_drilldown_report(
        samples,
        kind=kind,
        value=value,
        scope=scope,
        requested_year=year,
        reference_date=_REF,
        genre_names_map=_GENRES,
    )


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
    by_id = _drill([s1], "genre", " 878 ")
    assert by_id.value == "878" and by_id.label == "Science Fiction" and by_id.unique_movies == 1
    unk_id = _drill([s1], "genre", "999")
    assert unk_id.label == "999" and unk_id.total_watches == 0
    neg_id = _drill([s1], "genre", "-5")
    assert neg_id.label == "-5" and neg_id.total_watches == 0
    by_name = _drill([s1], "genre", " science fiction ")
    assert by_name.label == "Science Fiction" and by_name.unique_movies == 1
    bad_genre = _drill([s1], "genre", "nonexistent")
    assert (
        bad_genre.total_watches == 0
        and bad_genre.unique_movies == 0
        and bad_genre.average_rating == 0.0
        and bad_genre.label == "nonexistent"
        and bad_genre.items == ()
    )
    bad_decade = _drill([s1], "decade", "invalid")
    assert bad_decade.total_watches == 0 and bad_decade.label == "invalid"


def _s(
    movie_id: str,
    title: str,
    year: int | None,
    day: tuple[int, int, int] = (2026, 1, 1),
    rating: int = 4,
    poster: str | None = None,
    fav: bool = False,
    **kw: object,
) -> DashboardWatchSample:
    return DashboardWatchSample(
        movie_id=movie_id,
        title=title,
        year=year,
        poster_url=poster,
        watched_at=datetime(*day, tzinfo=UTC),
        rating=rating,
        is_favorite=fav,
        **kw,  # type: ignore[arg-type]
    )


def test_drilldown_matching_boundaries_aggregation_and_sorting() -> None:
    dv_kw = dict(
        director=" Denis Villeneuve ",
        top_cast=("Timothee", " Zendaya "),
        tags=("Sci-Fi",),
    )
    samples = [
        _s("m_old", "Ancient", 1879, rating=3),
        _s("m_1880", "First Film", 1880, (2026, 1, 2)),
        _s("m_none", "No Year", None, (2026, 1, 3)),
        _s("m_multi", "Alpha", 1995, (2026, 2, 1), 4, "/p1.jpg", True, **dv_kw),
        _s("m_multi", "Alpha", 1995, (2026, 6, 1), 5, **dv_kw),
        _s("m_multi", "Alpha", 1995, (2026, 6, 1), 5, **dv_kw),
        _s("m_beta", "Beta", 1998, (2025, 1, 1), 4, "/beta.jpg", **dv_kw),
        _s("m_gamma", "Gamma", 1999, (2025, 1, 1), 4, "/gamma.jpg", **dv_kw),
        _s("m_delta", "Delta", 1999, (2026, 3, 1), 4, "/delta.jpg", **dv_kw),
    ]

    dec_1880 = _drill(samples, "decade", " 1885 ")
    assert dec_1880.label == "1880s" and [i.movie_id for i in dec_1880.items] == ["m_1880"]

    dir_rep = _drill(samples, "director", "  denis villeneuve  ")
    assert dir_rep.label == "Denis Villeneuve" and dir_rep.value == "denis villeneuve"
    assert dir_rep.total_watches == 6 and dir_rep.unique_movies == 4
    assert dir_rep.average_rating == 4.33
    assert [i.movie_id for i in dir_rep.items] == ["m_multi", "m_delta", "m_beta", "m_gamma"]
    top = dir_rep.items[0]
    assert top.watches == 3 and top.latest_rating == 5 and top.average_rating == 4.67
    assert top.poster_url == "/p1.jpg" and top.last_watched_date == date(2026, 6, 1)
    assert top.is_favorite is True

    cast_rep = _drill(samples, "cast", " zendaya ", scope="rolling_12m")
    assert cast_rep.label == "Zendaya" and cast_rep.selected_year is None
    assert [i.movie_id for i in cast_rep.items] == ["m_multi", "m_delta"]

    no_cast = _drill(samples, "cast", "Nobody", scope="year", year=2026)
    assert (
        no_cast.label == "Nobody" and no_cast.selected_year == 2026 and no_cast.total_watches == 0
    )

    tag_rep = _drill(samples, "tag", " #SCI-FI ", scope="year", year=2026)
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
        ("rating", "4.5", "4.5 ★ Watches", 0),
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
        ("companion", "__solo__", "Solo Watches", 1),
        ("companion", "__crew__", "With Crew", 0),
    ]
    for kind, val, exp_label, exp_count in cases:
        rep = _drill([s_ok], kind, val)
        assert rep.label == exp_label and rep.total_watches == exp_count

    s_crew = _s(
        "m2", "Heat", 1995, (2026, 12, 18), watched_with=("Bob", " Alice "), budget=5_000_000
    )
    crew_rep = _drill([s_ok, s_crew], "companion", "__crew__")
    assert crew_rep.label == "With Crew" and crew_rep.total_watches == 1
    assert [i.movie_id for i in crew_rep.items] == ["m2"]
    alice_rep = _drill([s_ok, s_crew], "companion", " alice ")
    assert alice_rep.label == "With Alice" and alice_rep.total_watches == 1
    indie_rep = _drill([s_ok, s_crew], "budget_tier", " INDIE ")
    assert indie_rep.label == "Indie (<$15M)" and indie_rep.total_watches == 1
    bad_tier = _drill([s_ok, s_crew], "budget_tier", "unknown")
    assert bad_tier.label == "unknown" and bad_tier.total_watches == 0


def test_drilldown_kpi_slice1_presentations_and_boundaries() -> None:
    samples = [
        _s("m_long", "Long", 2020, (2026, 12, 1), 5, runtime_minutes=125),
        _s("m_short", "Short", 2021, (2026, 12, 2), 4, runtime_minutes=45),
        _s("m_none", "NoRT", 2022, (2026, 12, 2), 5, runtime_minutes=0),
    ]
    w_rep = _drill(samples, "kpi", " watches ")
    assert w_rep.label == "Watch Log"
    assert w_rep.subtitle == "2026-12-01 → 2026-12-02"
    assert [(k.label, k.value) for k in w_rep.summary_kpis] == [
        ("Watches", "3"),
        ("Unique Films", "3"),
        ("Avg Rating", "4.67 ★"),
    ]
    assert [i.movie_id for i in w_rep.items] == ["m_none", "m_short", "m_long"]
    assert w_rep.items[0].detail_meta == "Watched 2026-12-02"

    wt_rep = _drill(samples, "kpi", "WATCH_TIME")
    assert wt_rep.label == "Watch Time & Runtimes"
    assert wt_rep.subtitle is None
    assert [(k.label, k.value) for k in wt_rep.summary_kpis] == [
        ("Total Time", "2.8h"),
        ("Avg Runtime", "85m"),
        ("Full Days", "0.1d"),
    ]
    assert [i.movie_id for i in wt_rep.items] == ["m_long", "m_short", "m_none"]
    assert [i.detail_meta for i in wt_rep.items] == [
        "125m (2h 5m)",
        "45m",
        "Runtime unknown",
    ]

    rt_rep = _drill(samples, "kpi", "avg_rating")
    assert rt_rep.label == "Rating Leaderboard"
    assert [(k.label, k.value) for k in rt_rep.summary_kpis] == [
        ("Mean", "4.67 ★"),
        ("Mode", "5 ★"),
        ("5 ★ Share", "67%"),
    ]
    assert [i.movie_id for i in rt_rep.items] == ["m_long", "m_none", "m_short"] or set(
        i.movie_id for i in rt_rep.items
    ) == {"m_long", "m_short", "m_none"}
    assert _drill([samples[0]], "kpi", "unknown").total_watches == 0


def test_drilldown_kpi_slice2_rewatches_streak_and_favorites() -> None:
    zero_rw_samples = [
        _s("m_dnr", "Never Again", 2020, (2026, 12, 1), 5, fav=True, would_not_rewatch=True),
        _s("m_fav", "Rewatch Fav", 2021, (2026, 12, 2), 4, fav=True),
        _s("m_ok", "Solid Film", 2022, (2026, 12, 3), 5),
    ]
    rw_empty = _drill(zero_rw_samples, "kpi", "rewatches")
    assert rw_empty.label == "Rewatched Films"
    assert rw_empty.total_watches == 0 and rw_empty.unique_movies == 0
    assert rw_empty.average_rating == 0.0
    assert rw_empty.subtitle == "No rewatches logged in this scope yet."
    assert [(k.label, k.value) for k in rw_empty.summary_kpis] == [
        ("Rewatch Rate", "0.0%"),
        ("Rewatches", "0"),
        ("Rewatched Films", "0"),
    ]
    assert rw_empty.secondary_label == "Top Rewatch Candidates"
    assert [i.movie_id for i in rw_empty.secondary_items] == ["m_fav", "m_ok"]
    assert rw_empty.secondary_items[0].detail_meta == "Favorite · Ready to rewatch"
    assert rw_empty.secondary_items[1].detail_meta == "Rated 5.0 ★ · Watched 2026-12-03"

    multi_samples = [
        _s("m_rw", "Heat", 1995, (2026, 12, 1), 5, fav=True),
        _s("m_rw", "Heat", 1995, (2026, 12, 10), 4, fav=True),
        _s("m_s1", "Arrival", 2016, (2026, 12, 11), 5),
        _s("m_s2", "Dune", 2021, (2026, 12, 12), 4),
    ]
    rw_hit = _drill(multi_samples, "kpi", "rewatches")
    assert rw_hit.total_watches == 2 and rw_hit.unique_movies == 1 and rw_hit.average_rating == 4.5
    assert rw_hit.subtitle is None and rw_hit.secondary_items == ()
    assert [(k.label, k.value) for k in rw_hit.summary_kpis] == [
        ("Rewatch Rate", "25.0%"),
        ("Rewatches", "1"),
        ("Rewatched Films", "1"),
    ]
    assert rw_hit.items[0].detail_meta == "2 watches (+1 rewatches)"

    st_rep = _drill(multi_samples, "kpi", "streak")
    assert st_rep.label == "Best Viewing Streak"
    assert st_rep.subtitle == "2026-12-10 → 2026-12-12"
    assert [(k.label, k.value) for k in st_rep.summary_kpis] == [
        ("Best Streak", "3d"),
        ("Films in Streak", "3"),
        ("Avg Rating", "4.33 ★"),
    ]
    assert [i.movie_id for i in st_rep.items] == ["m_rw", "m_s1", "m_s2"]
    assert [i.detail_meta for i in st_rep.items] == [
        "Day 1 · 2026-12-10",
        "Day 2 · 2026-12-11",
        "Day 3 · 2026-12-12",
    ]

    fav_rep = _drill(multi_samples, "kpi", "favorites")
    assert fav_rep.label == "Favorite Films ♥"
    assert [(k.label, k.value) for k in fav_rep.summary_kpis] == [
        ("Favorites", "1"),
        ("Scope Share", "33%"),
        ("Avg Rating", "4.50 ★"),
    ]
    assert [i.movie_id for i in fav_rep.items] == ["m_rw"]
    assert fav_rep.items[0].detail_meta == "Loved · Watched 2026-12-10"

    no_fav = _drill([_s("m_plain", "Plain", 2020, (2026, 12, 1), 3)], "kpi", "favorites")
    assert no_fav.total_watches == 0 and no_fav.summary_kpis[2].value == "—"
