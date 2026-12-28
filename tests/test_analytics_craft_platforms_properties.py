"""Hypothesis property tests for Platforms, Standout Craft, and undated timeline exclusion."""

from __future__ import annotations

from datetime import UTC, date, datetime

from hypothesis import given
from hypothesis import strategies as st

from analytics.dashboard import compute_dashboard_report
from analytics.dashboard_craft_platforms import (
    ASPECT_LABELS,
    compute_platform_breakdown,
    compute_standout_breakdown,
)
from analytics.domain import AnalyticsWatchSample, compute_activity_days, compute_summary_stats
from analytics.drilldown import compute_drilldown_report
from analytics.wrapped import compute_wrapped_report


@given(
    plat_rows=st.lists(
        st.one_of(st.none(), st.sampled_from(["IMAX", "imax", "Netflix", "Criterion", "  "])),
        max_size=10,
    ),
    ratings=st.lists(st.sampled_from([1.0, 2.5, 4.0, 4.5, 5.0]), min_size=10, max_size=10),
)
def test_platform_breakdown_invariants(plat_rows: list[str | None], ratings: list[float]) -> None:
    samples = [
        AnalyticsWatchSample(
            movie_id=f"m{i}",
            title=f"Film {i}",
            watched_at=datetime(2026, 12, 1, tzinfo=UTC),
            rating=ratings[i],
            watch_platform=p,
        )
        for i, p in enumerate(plat_rows)
    ]
    pts = compute_platform_breakdown(samples)
    if not pts:
        assert all(not p or not p.strip() for p in plat_rows)
    else:
        assert len({pt.platform.lower() for pt in pts}) == len(pts)
        assert all(pt.watches >= 1 for pt in pts)
        assert round(sum(pt.share_pct for pt in pts), 1) == 100.0
        assert [pt.watches for pt in pts] == sorted((pt.watches for pt in pts), reverse=True)


@given(
    aspect_lists=st.lists(
        st.lists(st.sampled_from([*ASPECT_LABELS.keys(), "VISUALS", "invalid"]), max_size=4),
        max_size=8,
    )
)
def test_standout_breakdown_invariants(aspect_lists: list[list[str]]) -> None:
    samples = [
        AnalyticsWatchSample(
            movie_id=f"m{i}",
            title=f"Film {i}",
            watched_at=datetime(2026, 12, 1, tzinfo=UTC),
            rating=4.5,
            standout_aspects=tuple(aspects),
        )
        for i, aspects in enumerate(aspect_lists)
    ]
    pts = compute_standout_breakdown(samples)
    if pts:
        assert all(pt.aspect in ASPECT_LABELS for pt in pts)
        assert len({pt.aspect for pt in pts}) == len(pts)
        assert round(sum(pt.share_pct for pt in pts), 1) == 100.0


def test_undated_watches_excluded_from_timelines_and_included_in_all_time_stats() -> None:
    dated = AnalyticsWatchSample(
        movie_id="m_dated",
        title="Dated Film",
        year=2024,
        watched_at=datetime(2026, 12, 10, 12, 0, tzinfo=UTC),
        rating=4.5,
        genre_ids=(18,),
        runtime_minutes=120,
        watch_format="theater",
        watch_platform="IMAX",
        standout_aspects=("visuals", "score"),
        has_exact_date=True,
    )
    undated = AnalyticsWatchSample(
        movie_id="m_old",
        title="Old Backfill",
        year=1999,
        watched_at=datetime(2020, 5, 1, 12, 0, tzinfo=UTC),
        rating=5.0,
        genre_ids=(18,),
        runtime_minutes=90,
        watch_format="home",
        watch_platform="Criterion",
        standout_aspects=("visuals", "direction"),
        has_exact_date=False,
    )

    summary = compute_summary_stats([dated, undated])
    assert summary.total_watches == 2
    assert summary.longest_streak_days == 1
    assert compute_activity_days(
        [dated, undated], start_date=date(2020, 1, 1), end_date=date(2026, 12, 31)
    ) == [(date(2026, 12, 10), 1)]

    report = compute_dashboard_report(
        [dated, undated],
        scope="all",
        requested_year=None,
        reference_date=date(2026, 12, 15),
        genre_names_map={18: "Drama"},
    )
    assert report.hero.total_watches == 2
    assert report.available_years == (2026,)
    assert sum(m.watches for m in report.monthly_pace) == 1
    assert sum(w.watches for w in report.weekday_cadence) == 1
    assert [p.platform for p in report.platforms] == ["Criterion", "IMAX"]
    assert report.standout_aspects[0].aspect == "visuals"
    assert report.standout_aspects[0].watches == 2

    # Calendar-year Wrapped excludes 2020 undated backfill
    wrapped_2020 = compute_wrapped_report(
        [dated, undated],
        requested_year=2020,
        scope="year",
        genre_names_map={18: "Drama"},
        default_year=2026,
    )
    assert wrapped_2020.total_watches == 0

    # All-Time Wrapped includes undated in total_watches & genres, excludes from rhythm/bookends
    wrapped_all = compute_wrapped_report(
        [dated, undated],
        requested_year=None,
        scope="all",
        genre_names_map={18: "Drama"},
        default_year=2026,
    )
    assert wrapped_all.total_watches == 2
    assert wrapped_all.first_watch is not None and wrapped_all.first_watch.movie_id == "m_dated"
    assert wrapped_all.rhythm is None

    # Drilldown matchers for platform, aspect, and undated streak
    plat_dd = compute_drilldown_report(
        [dated, undated],
        kind="platform",
        value="imax",
        scope="all",
        requested_year=None,
        reference_date=date(2026, 12, 15),
        genre_names_map={18: "Drama"},
    )
    assert plat_dd.label == "IMAX Watches" and plat_dd.total_watches == 1

    aspect_dd = compute_drilldown_report(
        [dated, undated],
        kind="aspect",
        value="visuals",
        scope="all",
        requested_year=None,
        reference_date=date(2026, 12, 15),
        genre_names_map={18: "Drama"},
    )
    assert aspect_dd.label == "Standout: Visuals" and aspect_dd.total_watches == 2

    undated_streak = compute_drilldown_report(
        [undated],
        kind="kpi",
        value="streak",
        scope="all",
        requested_year=None,
        reference_date=date(2026, 12, 15),
        genre_names_map={18: "Drama"},
    )
    assert undated_streak.total_watches == 0


def test_platform_and_standout_tie_breaking_normalization_and_limits() -> None:
    samples = [
        AnalyticsWatchSample(
            movie_id="m1",
            title="A",
            watched_at=datetime(2026, 12, 1, tzinfo=UTC),
            rating=3.0,
            watch_platform="  Apple   TV+  ",
            standout_aspects=("score", "SCORE", "vibe"),
        ),
        AnalyticsWatchSample(
            movie_id="m2",
            title="B",
            watched_at=datetime(2026, 12, 2, tzinfo=UTC),
            rating=5.0,
            watch_platform="apple tv+",
            standout_aspects=("ending", "score"),
        ),
        AnalyticsWatchSample(
            movie_id="m3",
            title="C",
            watched_at=datetime(2026, 12, 3, tzinfo=UTC),
            rating=4.5,
            watch_platform="Netflix",
            standout_aspects=("pacing",),
        ),
        AnalyticsWatchSample(
            movie_id="m4",
            title="D",
            watched_at=datetime(2026, 12, 4, tzinfo=UTC),
            rating=4.5,
            watch_platform="Criterion",
            standout_aspects=("pacing",),
        ),
    ]
    # 2 watches for Apple TV+ (avg 4.0), 1 for Criterion (4.5), 1 for Netflix (4.5)
    # Tie on 1 watch & 4.5 avg breaks alphabetically: Criterion before Netflix.
    all_plats = compute_platform_breakdown(samples)
    assert [(p.platform, p.watches, p.average_rating) for p in all_plats] == [
        ("Apple TV+", 2, 4.0),
        ("Criterion", 1, 4.5),
        ("Netflix", 1, 4.5),
    ]
    assert len(compute_platform_breakdown(samples, limit=2)) == 2

    # Standout: score has 2 watches (deduped in m1 -> avg (3.0+5.0)/2 = 4.0)
    # pacing has 2 watches (avg 4.5) -> pacing ranks above score due to higher avg_rating!
    # ending (1 watch, 5.0) ranks above vibe (1 watch, 3.0).
    standouts = compute_standout_breakdown(samples)
    assert [(s.aspect, s.label, s.watches, s.average_rating) for s in standouts] == [
        ("pacing", "Pacing", 2, 4.5),
        ("score", "Score", 2, 4.0),
        ("ending", "Ending", 1, 5.0),
        ("vibe", "Vibe", 1, 3.0),
    ]
