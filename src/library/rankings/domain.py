"""Pure tier-seeded head-to-head ranking engine (PRD-0016, ADR-0030, TASK-0157)."""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass, replace
from datetime import datetime
from typing import Literal

DuelReason = Literal["binary_insert", "tier_refinement", "adjacent_tiebreak"]


@dataclass(frozen=True, slots=True)
class RankCandidate:
    """Watched movie eligible for personal leaderboard placement."""

    movie_id: str
    current_rating: float
    last_watched_at: datetime


@dataclass(frozen=True, slots=True)
class RankedMovieState:
    """Immutable snapshot of a movie's personal rank and duel record."""

    movie_id: str
    rank_position: int
    current_rating: float
    duel_wins: int = 0
    duel_losses: int = 0


@dataclass(frozen=True, slots=True)
class DuelPair:
    """Next recommended head-to-head matchup."""

    left_movie_id: str
    right_movie_id: str
    reason: DuelReason


def canonical_pair_key(movie_a: str, movie_b: str) -> tuple[str, str]:
    """Return a canonical sorted 2-tuple key for an unordered pair of distinct movies."""
    a = movie_a.strip()
    b = movie_b.strip()
    if not a or not b or a == b:
        raise ValueError("A head-to-head duel requires two distinct non-empty movie IDs.")
    return (a, b) if a < b else (b, a)


def normalize_rank_positions(items: Sequence[RankedMovieState]) -> tuple[RankedMovieState, ...]:
    """Deduplicate by movie_id, sort by (rank_position, movie_id), and renumber 1..N."""
    ordered = sorted(items, key=lambda item: (item.rank_position, item.movie_id))
    seen: set[str] = set()
    result: list[RankedMovieState] = []
    for item in ordered:
        if item.movie_id in seen:
            continue
        seen.add(item.movie_id)
        result.append(replace(item, rank_position=len(result) + 1))
    return tuple(result)


def seed_unranked_movies(
    existing: Sequence[RankedMovieState],
    candidates: Sequence[RankCandidate],
) -> tuple[RankedMovieState, ...]:
    """Prune unwatched rows, sync ratings, and tier-insert unranked watched movies."""
    candidate_map = {c.movie_id: c for c in candidates}
    synced: list[RankedMovieState] = []
    seen: set[str] = set()
    for item in normalize_rank_positions(existing):
        cand = candidate_map.get(item.movie_id)
        if cand is None:
            continue
        seen.add(item.movie_id)
        synced.append(replace(item, current_rating=cand.current_rating))

    unranked = sorted(
        (c for c in candidates if c.movie_id not in seen),
        key=lambda c: (-c.current_rating, -c.last_watched_at.timestamp(), c.movie_id),
    )
    for cand in unranked:
        insert_idx = 0
        for idx, item in enumerate(synced):
            if item.current_rating >= cand.current_rating:
                insert_idx = idx + 1
        synced.insert(
            insert_idx,
            RankedMovieState(
                movie_id=cand.movie_id,
                rank_position=insert_idx + 1,
                current_rating=cand.current_rating,
                duel_wins=0,
                duel_losses=0,
            ),
        )
    return tuple(replace(item, rank_position=idx + 1) for idx, item in enumerate(synced))


def select_next_duel_pair(
    ranked: Sequence[RankedMovieState],
    *,
    compared_pairs: frozenset[tuple[str, str]] = frozenset(),
    skipped_pairs: frozenset[tuple[str, str]] = frozenset(),
) -> DuelPair | None:
    """Select the next binary-insertion tier matchup or adjacent boundary tiebreak."""
    ordered = normalize_rank_positions(ranked)
    if len(ordered) < 2:
        return None

    blocked = compared_pairs | skipped_pairs

    # 1. Prefer uncompared peers in the same star-rating tier using binary-search midpoint.
    by_priority = sorted(
        ordered,
        key=lambda m: (m.duel_wins + m.duel_losses, -m.current_rating, m.rank_position),
    )
    for target in by_priority:
        tier_peers = [
            peer
            for peer in ordered
            if peer.movie_id != target.movie_id
            and peer.current_rating == target.current_rating
            and canonical_pair_key(target.movie_id, peer.movie_id) not in blocked
        ]
        if tier_peers:
            midpoint = tier_peers[len(tier_peers) // 2]
            reason: DuelReason = (
                "binary_insert"
                if (target.duel_wins + target.duel_losses) == 0
                else "tier_refinement"
            )
            return DuelPair(
                left_movie_id=target.movie_id,
                right_movie_id=midpoint.movie_id,
                reason=reason,
            )

    # 2. Fall back to the highest-ranked unblocked adjacent boundary.
    for idx in range(len(ordered) - 1):
        left = ordered[idx]
        right = ordered[idx + 1]
        if canonical_pair_key(left.movie_id, right.movie_id) not in blocked:
            return DuelPair(
                left_movie_id=left.movie_id,
                right_movie_id=right.movie_id,
                reason="adjacent_tiebreak",
            )

    # 3. Fall back to any remaining unblocked pair.
    for i in range(len(ordered)):
        for j in range(i + 1, len(ordered)):
            left = ordered[i]
            right = ordered[j]
            if canonical_pair_key(left.movie_id, right.movie_id) not in blocked:
                return DuelPair(
                    left_movie_id=left.movie_id,
                    right_movie_id=right.movie_id,
                    reason="tier_refinement",
                )
    return None


def apply_duel_outcome(
    ranked: Sequence[RankedMovieState],
    *,
    winner_movie_id: str,
    loser_movie_id: str,
) -> tuple[RankedMovieState, ...]:
    """Record a win/loss and promote an upset winner directly ahead of the loser."""
    if winner_movie_id == loser_movie_id:
        raise ValueError("winner_movie_id and loser_movie_id must be distinct.")
    ordered = list(normalize_rank_positions(ranked))
    idx_by_id = {item.movie_id: idx for idx, item in enumerate(ordered)}
    if winner_movie_id not in idx_by_id or loser_movie_id not in idx_by_id:
        raise KeyError("Both winner_movie_id and loser_movie_id must exist in ranked movies.")

    win_idx = idx_by_id[winner_movie_id]
    lose_idx = idx_by_id[loser_movie_id]
    winner = replace(ordered[win_idx], duel_wins=ordered[win_idx].duel_wins + 1)
    loser = replace(ordered[lose_idx], duel_losses=ordered[lose_idx].duel_losses + 1)
    ordered[win_idx] = winner
    ordered[lose_idx] = loser

    if win_idx > lose_idx:
        moved = ordered.pop(win_idx)
        ordered.insert(lose_idx, moved)

    return tuple(replace(item, rank_position=idx + 1) for idx, item in enumerate(ordered))


def reorder_ranked_movie(
    ranked: Sequence[RankedMovieState],
    *,
    movie_id: str,
    new_position: int,
) -> tuple[RankedMovieState, ...]:
    """Move a ranked movie to new_position (clamped to 1..N) and renumber 1..N."""
    if new_position < 1:
        raise ValueError("new_position must be >= 1.")
    ordered = list(normalize_rank_positions(ranked))
    idx_by_id = {item.movie_id: idx for idx, item in enumerate(ordered)}
    if movie_id not in idx_by_id:
        raise KeyError(f"Movie '{movie_id}' not found in ranked movies.")

    current_idx = idx_by_id[movie_id]
    target_idx = min(new_position, len(ordered)) - 1
    moved = ordered.pop(current_idx)
    ordered.insert(target_idx, moved)
    return tuple(replace(item, rank_position=idx + 1) for idx, item in enumerate(ordered))


def filter_scoped_leaderboard(
    ranked: Sequence[RankedMovieState],
    *,
    allowed_movie_ids: frozenset[str] | None = None,
) -> tuple[tuple[int, RankedMovieState], ...]:
    """Filter normalized rankings by allowed_movie_ids and assign contiguous 1..M scoped ranks."""
    ordered = normalize_rank_positions(ranked)
    filtered = (
        ordered
        if allowed_movie_ids is None
        else tuple(item for item in ordered if item.movie_id in allowed_movie_ids)
    )
    return tuple((idx + 1, item) for idx, item in enumerate(filtered))
