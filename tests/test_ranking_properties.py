"""Hypothesis property & unit tests for standalone head-to-head ranking (PRD-0016, TASK-0157)."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

import pytest
from hypothesis import given
from hypothesis import strategies as st

from library.rankings.domain import (
    RankCandidate,
    RankedMovieState,
    apply_duel_outcome,
    canonical_pair_key,
    filter_scoped_leaderboard,
    normalize_rank_positions,
    reorder_ranked_movie,
    seed_unranked_movies,
    select_next_duel_pair,
)

_MOVIE_IDS = [f"m{i}" for i in range(1, 9)]
_RATINGS = [0.5, 1.0, 2.5, 3.5, 4.0, 4.5, 5.0]


@given(
    movie_ids=st.lists(st.sampled_from(_MOVIE_IDS), min_size=0, max_size=8, unique=True),
    ratings=st.lists(st.sampled_from(_RATINGS), min_size=8, max_size=8),
)
def test_seed_duel_and_reorder_preserve_contiguous_ranks(
    movie_ids: list[str],
    ratings: list[float],
) -> None:
    base_dt = datetime(2026, 12, 1, tzinfo=UTC)
    candidates = [
        RankCandidate(
            movie_id=mid,
            current_rating=ratings[idx],
            last_watched_at=base_dt + timedelta(days=idx),
        )
        for idx, mid in enumerate(movie_ids)
    ]
    seeded = seed_unranked_movies((), candidates)
    assert [m.rank_position for m in seeded] == list(range(1, len(movie_ids) + 1))
    assert {m.movie_id for m in seeded} == set(movie_ids)
    # Higher-rated tiers always seed before lower-rated tiers.
    assert [m.current_rating for m in seeded] == sorted(
        (m.current_rating for m in seeded), reverse=True
    )

    pair = select_next_duel_pair(seeded)
    if len(seeded) < 2:
        assert pair is None
    else:
        assert pair is not None
        assert pair.left_movie_id != pair.right_movie_id
        after_duel = apply_duel_outcome(
            seeded,
            winner_movie_id=pair.right_movie_id,
            loser_movie_id=pair.left_movie_id,
        )
        assert [m.rank_position for m in after_duel] == list(range(1, len(seeded) + 1))
        assert {m.movie_id for m in after_duel} == set(movie_ids)

        reordered = reorder_ranked_movie(after_duel, movie_id=movie_ids[0], new_position=1)
        assert reordered[0].movie_id == movie_ids[0]
        assert [m.rank_position for m in reordered] == list(range(1, len(seeded) + 1))


def test_binary_midpoint_upset_promotion_clamping_and_scoped_filter() -> None:
    # Normalize deduplicates and renumbers 1..N
    norm = normalize_rank_positions(
        [
            RankedMovieState("m2", 10, 4.5),
            RankedMovieState("m1", 2, 5.0),
            RankedMovieState("m2", 99, 4.5),
        ]
    )
    assert [(m.movie_id, m.rank_position) for m in norm] == [("m1", 1), ("m2", 2)]

    # Seed into existing rankings: prune m_gone, update m1 rating, insert m3 after 5.0 tier
    base_dt = datetime(2026, 12, 1, tzinfo=UTC)
    seeded = seed_unranked_movies(
        [
            RankedMovieState("m1", 1, 4.0, duel_wins=1, duel_losses=0),
            RankedMovieState("m_gone", 2, 5.0),
            RankedMovieState("m2", 3, 4.0),
        ],
        [
            RankCandidate("m1", 5.0, base_dt),
            RankCandidate("m2", 4.0, base_dt),
            RankCandidate("m3", 4.5, base_dt + timedelta(days=1)),
        ],
    )
    assert [(m.movie_id, m.rank_position, m.current_rating) for m in seeded] == [
        ("m1", 1, 5.0),
        ("m3", 2, 4.5),
        ("m2", 3, 4.0),
    ]

    # Binary-search midpoint within tied 4.5 tier
    tied = (
        RankedMovieState("a", 1, 4.5, duel_wins=1),
        RankedMovieState("b", 2, 4.5, duel_wins=1),
        RankedMovieState("c", 3, 4.5, duel_wins=1),
        RankedMovieState("d", 4, 4.5, duel_wins=0, duel_losses=0),
    )
    pair = select_next_duel_pair(tied)
    assert pair is not None
    assert pair.left_movie_id == "d"
    assert pair.right_movie_id == "b"  # midpoint of [a, b, c]
    assert pair.reason == "binary_insert"

    # Upset promotes loser's challenger directly ahead of loser; non-upset keeps order
    upset = apply_duel_outcome(tied, winner_movie_id="d", loser_movie_id="b")
    assert [m.movie_id for m in upset] == ["a", "d", "b", "c"]
    assert upset[1].duel_wins == 1 and upset[2].duel_losses == 1

    chalk = apply_duel_outcome(upset, winner_movie_id="a", loser_movie_id="c")
    assert [m.movie_id for m in chalk] == ["a", "d", "b", "c"]

    # Skip blocks pair and falls back to adjacent tiebreak / none when all blocked
    distinct = (RankedMovieState("x", 1, 5.0), RankedMovieState("y", 2, 4.0))
    adj = select_next_duel_pair(distinct)
    assert adj is not None and adj.reason == "adjacent_tiebreak"
    assert select_next_duel_pair(distinct, skipped_pairs=frozenset({("x", "y")})) is None

    # Reorder clamps oversized position
    reordered = reorder_ranked_movie(distinct, movie_id="x", new_position=99)
    assert [(m.movie_id, m.rank_position) for m in reordered] == [("y", 1), ("x", 2)]

    # Scoped leaderboard
    scoped = filter_scoped_leaderboard(upset, allowed_movie_ids=frozenset({"d", "c"}))
    assert [(rank, m.movie_id) for rank, m in scoped] == [(1, "d"), (2, "c")]

    # Validation errors
    with pytest.raises(ValueError, match="distinct"):
        canonical_pair_key("m1", "m1")
    with pytest.raises(ValueError, match="distinct"):
        apply_duel_outcome(distinct, winner_movie_id="x", loser_movie_id="x")
    with pytest.raises(KeyError):
        apply_duel_outcome(distinct, winner_movie_id="x", loser_movie_id="missing")
    with pytest.raises(ValueError, match=">= 1"):
        reorder_ranked_movie(distinct, movie_id="x", new_position=0)
    with pytest.raises(KeyError):
        reorder_ranked_movie(distinct, movie_id="missing", new_position=1)
