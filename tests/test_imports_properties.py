"""Hypothesis property tests for v1 migration matching, keys, and checksums."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta, timezone

from hypothesis import given
from hypothesis import strategies as st

from imports.domain import (
    V1RankingRecord,
    compute_v1_checksum,
    normalize_utc_dt,
    score_title_match,
    select_best_tmdb_candidate,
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


@given(title=st.from_regex(r"[A-Za-z0-9 ]{2,25}", fullmatch=True))
def test_score_title_match_identity_and_bounds(title: str) -> None:
    clean = title.strip()
    if not clean:
        assert score_title_match(title, title) == 0.0
        return
    assert score_title_match(clean, f"  {clean.upper()}  ") == 1.0
    score = score_title_match(clean, f"{clean} II")
    assert 0.0 <= score <= 1.0


def test_select_best_tmdb_candidate_year_bonuses_and_threshold() -> None:
    candidates = [
        (10, "Dune", 1984),
        (20, "Dune", 2021),
    ]
    assert select_best_tmdb_candidate("Dune", 2021, candidates) == 20
    assert select_best_tmdb_candidate("Dune", 2022, [(20, "Dune", 2021)]) == 20
    assert select_best_tmdb_candidate("Dune", 1984, [(20, "Dune", 2021)]) == 20
    assert select_best_tmdb_candidate("Totally Unrelated", 2021, candidates) is None
    assert select_best_tmdb_candidate("Dune", None, []) is None


def test_normalize_utc_v1_keys_and_checksum_sensitivity() -> None:
    naive = datetime(2024, 1, 15, 12, 0)
    offset = datetime(2024, 1, 15, 7, 0, tzinfo=timezone(timedelta(hours=-5)))
    assert normalize_utc_dt(naive).tzinfo == UTC
    assert normalize_utc_dt(offset) == datetime(2024, 1, 15, 12, 0, tzinfo=UTC)

    dt = datetime(2024, 1, 15, 12, 0, tzinfo=UTC)
    k1 = v1_watch_external_key(603, dt)
    k2 = v1_watch_external_key(604, dt)
    assert k1.startswith("v1:") and len(k1) == 27 and k1 != k2
    c1 = compute_v1_checksum([V1RankingRecord(603, 5, dt)])
    c2 = compute_v1_checksum([V1RankingRecord(603, 4, dt)])
    assert c1 != c2
