"""Shared full-fidelity Hypothesis strategies for analytics and wrapped domain tests."""

from __future__ import annotations

from datetime import UTC, datetime

from hypothesis import strategies as st

from analytics.domain import AnalyticsWatchSample


def analytics_watch_sample_strategy(
    *,
    min_year: int = 2024,
    max_year: int = 2026,
    genre_choices: tuple[tuple[int, ...], ...] = ((878, 18), (18,), (28, 878)),
) -> st.SearchStrategy[AnalyticsWatchSample]:
    """Build full-fidelity AnalyticsWatchSample instances covering all canonical fields."""
    return st.builds(
        AnalyticsWatchSample,
        movie_id=st.sampled_from(["m1", "m2", "m3", "m4"]),
        title=st.sampled_from(["Dune: Part Two", "Arrival", "Parasite", "Cats"]),
        year=st.sampled_from([1982, 2016, 2019, 2024, None]),
        poster_url=st.sampled_from(["https://img.test/p.jpg", "/a.jpg", None]),
        watched_at=st.datetimes(
            min_value=datetime(min_year, 1, 1),
            max_value=datetime(max_year, 12, 31, 23, 0),
            timezones=st.just(UTC),
        ),
        rating=st.integers(min_value=1, max_value=5),
        genre_ids=st.sampled_from(genre_choices),
        runtime_minutes=st.sampled_from([85, 110, 130, 166, None]),
        director=st.sampled_from(["Denis Villeneuve", "Bong Joon-ho", None]),
        top_cast=st.sampled_from([("Timothee Chalamet", "Zendaya"), ("Amy Adams",)]),
        vote_average=st.sampled_from([None, 5.2, 7.8, 8.4]),
        vote_count=st.sampled_from([None, 500, 5800, 17500]),
        budget=st.sampled_from([None, 4_000_000, 35_000_000, 110_000_000, 190_000_000]),
        revenue=st.sampled_from([None, 65_000_000, 260_000_000, 711_000_000]),
        original_language=st.sampled_from(["en", "ko", "ja", None]),
        watch_format=st.sampled_from(["theater", "home", "airplane", None]),
        is_favorite=st.booleans(),
        would_not_rewatch=st.booleans(),
        tags=st.sampled_from([(), ("sci-fi",), ("sci-fi", "comfort-movie")]),
        watched_with=st.sampled_from([(), ("Alice",), ("Alice", "Bob")]),
    )
