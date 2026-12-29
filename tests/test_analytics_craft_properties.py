"""Hypothesis property tests for Standout Craft and undated timeline exclusion."""

from __future__ import annotations

from datetime import UTC, date, datetime

from hypothesis import given
from hypothesis import strategies as st

from analytics.dashboard.craft import ASPECT_LABELS, compute_standout_breakdown
from analytics.dashboard.report import compute_dashboard_report
from analytics.domain import AnalyticsWatchSample, compute_activity_days, compute_summary_stats
from analytics.drilldown.report import compute_drilldown_report
from analytics.wrapped.report import compute_wrapped_report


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

    # Drilldown matchers for aspect and undated streak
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


def test_standout_tie_breaking_normalization_and_limits() -> None:
    samples = [
        AnalyticsWatchSample(
            movie_id="m1",
            title="A",
            watched_at=datetime(2026, 12, 1, tzinfo=UTC),
            rating=3.0,
            standout_aspects=("score", "SCORE", "vibe"),
        ),
        AnalyticsWatchSample(
            movie_id="m2",
            title="B",
            watched_at=datetime(2026, 12, 2, tzinfo=UTC),
            rating=5.0,
            standout_aspects=("ending", "score"),
        ),
        AnalyticsWatchSample(
            movie_id="m3",
            title="C",
            watched_at=datetime(2026, 12, 3, tzinfo=UTC),
            rating=4.5,
            standout_aspects=("pacing",),
        ),
        AnalyticsWatchSample(
            movie_id="m4",
            title="D",
            watched_at=datetime(2026, 12, 4, tzinfo=UTC),
            rating=4.5,
            standout_aspects=("pacing",),
        ),
    ]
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
