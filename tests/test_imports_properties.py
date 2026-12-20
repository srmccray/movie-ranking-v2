"""Hypothesis property tests for Prime CSV parsing and v1 migration checksums."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

import pytest
from hypothesis import given
from hypothesis import strategies as st

from imports.domain import (
    V1RankingRecord,
    compute_prime_fingerprint,
    compute_v1_checksum,
    parse_amazon_prime_csv,
    parse_prime_date,
    score_title_match,
    v1_watch_external_key,
)

_BASE_DT = datetime(2025, 6, 1, tzinfo=UTC)
_RANKING_STRAT = st.builds(
    V1RankingRecord,
    tmdb_id=st.integers(min_value=1, max_value=1_000_000),
    rating=st.integers(min_value=1, max_value=5),
    rated_at=st.integers(min_value=0, max_value=500).map(lambda d: _BASE_DT + timedelta(days=d)),
)


@given(records=st.lists(_RANKING_STRAT, min_size=0, max_size=20))
def test_v1_checksum_is_permutation_invariant(records: list[V1RankingRecord]) -> None:
    forward = compute_v1_checksum(records)
    reversed_cs = compute_v1_checksum(list(reversed(records)))
    assert forward == reversed_cs
    assert len(forward) == 64


@given(
    title=st.from_regex(r"[A-Za-z0-9 ]{2,25}", fullmatch=True),
    day=st.dates(min_value=datetime(2020, 1, 1).date(), max_value=datetime(2026, 12, 31).date()),
)
def test_prime_csv_filters_tv_and_preserves_movie_watch_date(title: str, day: object) -> None:
    clean = title.strip()
    if not clean:
        return
    csv_text = (
        "Date Watched,Type,Title,Episode Title\n"
        f"{day},Movie,{clean},\n"
        f"{day},TV Series,Some Show,Episode 1\n"
    )
    res = parse_amazon_prime_csv(csv_text.encode("utf-8"))
    assert res.total_rows == 2
    assert res.tv_shows_filtered == 1
    assert len(res.movies) == 1
    assert res.movies[0].title == clean
    assert res.movies[0].fingerprint == compute_prime_fingerprint(clean, res.movies[0].watched_at)
    assert score_title_match(clean, clean) == 1.0


def test_parse_amazon_prime_csv_rejects_empty_or_missing_columns() -> None:
    with pytest.raises(ValueError, match="empty"):
        parse_amazon_prime_csv(b"   ")
    with pytest.raises(ValueError, match="columns"):
        parse_amazon_prime_csv(b"Foo,Bar\n1,2\n")


def test_prime_date_formats_encoding_matching_and_v1_keys() -> None:
    assert parse_prime_date(None) == (None, None)
    assert parse_prime_date("01/15/2024") == (datetime(2024, 1, 15, tzinfo=UTC), 2024)
    assert parse_prime_date("2024-03-01T10:20:30Z")[1] == 2024
    assert parse_prime_date("2023-xx") == (None, 2023)
    assert parse_prime_date("unknown") == (None, None)

    latin_csv = b"Date Watched,Type,Title\n,Movie,Am\xe9lie\n2024-01-01,Movie,\n"
    res = parse_amazon_prime_csv(latin_csv)
    assert res.skipped_rows == 1
    assert len(res.movies) == 1
    assert res.movies[0].fingerprint.startswith("prime:")

    assert score_title_match("", "Dune") == 0.0
    assert 0.0 < score_title_match("Dune", "Dune: Part Two") < 1.0

    dt = datetime(2024, 1, 15, 12, 0, tzinfo=UTC)
    k1 = v1_watch_external_key(603, dt)
    k2 = v1_watch_external_key(604, dt)
    assert k1.startswith("v1:") and k1 != k2
    c1 = compute_v1_checksum([V1RankingRecord(603, 5, dt)])
    c2 = compute_v1_checksum([V1RankingRecord(603, 4, dt)])
    assert c1 != c2
