"""Async repository & query layer for standalone head-to-head rankings (PRD-0016, TASK-0158)."""

from __future__ import annotations

from collections.abc import Sequence
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from catalog.models import MovieModel
from core.owner import OwnerId
from library.rankings.domain import (
    RankCandidate,
    RankedMovieState,
    apply_duel_outcome,
    canonical_pair_key,
    filter_scoped_leaderboard,
    reorder_ranked_movie,
    seed_unranked_movies,
    select_next_duel_pair,
)
from library.rankings.models import MovieDuelModel, MovieRankModel
from library.rankings.schemas import (
    DuelPairDTO,
    LeaderboardResponseDTO,
    NextDuelResponseDTO,
    RankedMovieItemDTO,
    RecordDuelResponseDTO,
)
from library.watches.models import LibraryEntryModel


async def _load_owner_library_context(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
) -> tuple[
    dict[str, tuple[LibraryEntryModel, MovieModel]],
    dict[str, MovieRankModel],
]:
    lib_rows = (
        await session.execute(
            select(LibraryEntryModel, MovieModel)
            .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
            .where(LibraryEntryModel.owner_id == owner_id.value)
        )
    ).all()
    lib_by_movie = {movie.id: (entry, movie) for entry, movie in lib_rows}

    rank_rows = (
        await session.scalars(
            select(MovieRankModel)
            .where(MovieRankModel.owner_id == owner_id.value)
            .order_by(MovieRankModel.rank_position.asc())
        )
    ).all()
    rank_by_movie = {row.movie_id: row for row in rank_rows}
    return lib_by_movie, rank_by_movie


async def _persist_rank_states(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    next_states: tuple[RankedMovieState, ...],
    rank_by_movie: dict[str, MovieRankModel],
) -> bool:
    now = datetime.now(UTC)
    keep_ids = {s.movie_id for s in next_states}
    mutated = False
    for movie_id, model in list(rank_by_movie.items()):
        if movie_id not in keep_ids:
            await session.delete(model)
            rank_by_movie.pop(movie_id, None)
            mutated = True

    for state in next_states:
        existing_model = rank_by_movie.get(state.movie_id)
        if existing_model is None:
            new_model = MovieRankModel(
                owner_id=owner_id.value,
                movie_id=state.movie_id,
                rank_position=state.rank_position,
                duel_wins=state.duel_wins,
                duel_losses=state.duel_losses,
                created_at=now,
                updated_at=now,
            )
            session.add(new_model)
            rank_by_movie[state.movie_id] = new_model
            mutated = True
        elif (
            existing_model.rank_position != state.rank_position
            or existing_model.duel_wins != state.duel_wins
            or existing_model.duel_losses != state.duel_losses
        ):
            existing_model.rank_position = state.rank_position
            existing_model.duel_wins = state.duel_wins
            existing_model.duel_losses = state.duel_losses
            existing_model.updated_at = now
            mutated = True
    if mutated:
        await session.flush()
    return mutated


async def sync_and_load_owner_ranks(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
) -> tuple[
    tuple[RankedMovieState, ...],
    dict[str, tuple[LibraryEntryModel, MovieModel]],
    dict[str, MovieRankModel],
    bool,
]:
    """Tier-seed any unranked watched movies and prune deleted ones."""
    lib_by_movie, rank_by_movie = await _load_owner_library_context(session, owner_id=owner_id)
    candidates = [
        RankCandidate(
            movie_id=movie_id,
            current_rating=float(entry.current_rating),
            last_watched_at=entry.last_watched_at,
        )
        for movie_id, (entry, _) in lib_by_movie.items()
    ]
    existing_states = [
        RankedMovieState(
            movie_id=row.movie_id,
            rank_position=row.rank_position,
            current_rating=float(lib_by_movie[row.movie_id][0].current_rating)
            if row.movie_id in lib_by_movie
            else 0.0,
            duel_wins=row.duel_wins,
            duel_losses=row.duel_losses,
        )
        for row in rank_by_movie.values()
    ]
    next_states = seed_unranked_movies(existing_states, candidates)
    mutated = await _persist_rank_states(
        session, owner_id=owner_id, next_states=next_states, rank_by_movie=rank_by_movie
    )
    return next_states, lib_by_movie, rank_by_movie, mutated


def _to_item_dto(
    scoped_rank: int,
    state: RankedMovieState,
    lib_by_movie: dict[str, tuple[LibraryEntryModel, MovieModel]],
) -> RankedMovieItemDTO:
    entry, movie = lib_by_movie[state.movie_id]
    return RankedMovieItemDTO(
        scoped_rank=scoped_rank,
        global_rank=state.rank_position,
        movie_id=movie.id,
        tmdb_id=movie.tmdb_id,
        title=movie.title,
        year=movie.year,
        poster_url=movie.poster_url,
        director=movie.director,
        genre_ids=[int(g) for g in (movie.genre_ids or ())],
        current_rating=float(entry.current_rating),
        watch_count=int(entry.watch_count),
        duel_wins=state.duel_wins,
        duel_losses=state.duel_losses,
    )


async def _count_completed_duels(session: AsyncSession, *, owner_id: OwnerId) -> int:
    return int(
        await session.scalar(
            select(func.count(MovieDuelModel.id)).where(
                MovieDuelModel.owner_id == owner_id.value,
                MovieDuelModel.skipped.is_(False),
            )
        )
        or 0
    )


async def query_scoped_leaderboard(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    year: int | None = None,
    genre_id: int | None = None,
    commit_if_mutated: bool = False,
) -> LeaderboardResponseDTO:
    """Return owner's #1..#N personal leaderboard optionally scoped by release year or genre."""
    states, lib_by_movie, _, mutated = await sync_and_load_owner_ranks(session, owner_id=owner_id)
    if commit_if_mutated and mutated:
        await session.commit()
    available_years = sorted(
        {movie.year for _, movie in lib_by_movie.values() if movie.year is not None},
        reverse=True,
    )
    allowed_ids: frozenset[str] | None = None
    if year is not None or genre_id is not None:
        allowed_ids = frozenset(
            movie_id
            for movie_id, (_, movie) in lib_by_movie.items()
            if (year is None or movie.year == year)
            and (genre_id is None or genre_id in [int(g) for g in (movie.genre_ids or ())])
        )
    scoped = filter_scoped_leaderboard(states, allowed_movie_ids=allowed_ids)
    total_duels = await _count_completed_duels(session, owner_id=owner_id)
    return LeaderboardResponseDTO(
        total_ranked=len(states),
        total_duels=total_duels,
        available_years=available_years,
        items=[_to_item_dto(rank, state, lib_by_movie) for rank, state in scoped],
    )


async def query_next_duel(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    exclude: Sequence[str] = (),
    commit_if_mutated: bool = False,
) -> NextDuelResponseDTO:
    """Return the next binary-insertion duel pair for the owner."""
    states, lib_by_movie, _, mutated = await sync_and_load_owner_ranks(session, owner_id=owner_id)
    if commit_if_mutated and mutated:
        await session.commit()
    total_duels = await _count_completed_duels(session, owner_id=owner_id)
    if len(states) < 2:
        return NextDuelResponseDTO(pair=None, total_ranked=len(states), total_duels=total_duels)

    exclude_keys: set[tuple[str, str]] = set()
    for token in exclude:
        parts = token.split(":", 1)
        if len(parts) == 2 and parts[0].strip() and parts[1].strip() and parts[0] != parts[1]:
            exclude_keys.add(canonical_pair_key(parts[0], parts[1]))

    duel_rows = (
        await session.execute(
            select(
                MovieDuelModel.winner_movie_id,
                MovieDuelModel.loser_movie_id,
                MovieDuelModel.skipped,
            ).where(MovieDuelModel.owner_id == owner_id.value)
        )
    ).all()
    compared: set[tuple[str, str]] = set()
    skipped_db: set[tuple[str, str]] = set()
    for w_id, l_id, is_skipped in duel_rows:
        key = canonical_pair_key(str(w_id), str(l_id))
        if is_skipped:
            skipped_db.add(key)
        else:
            compared.add(key)

    excl_frozen = frozenset(exclude_keys)
    comp_frozen = frozenset(compared)
    pair = select_next_duel_pair(
        states,
        compared_pairs=comp_frozen,
        skipped_pairs=frozenset(skipped_db | exclude_keys),
    )
    if pair is None:
        pair = select_next_duel_pair(
            states,
            compared_pairs=comp_frozen,
            skipped_pairs=excl_frozen,
        )
    if pair is None:
        return NextDuelResponseDTO(pair=None, total_ranked=len(states), total_duels=total_duels)

    by_id = {s.movie_id: s for s in states}
    left_state = by_id[pair.left_movie_id]
    right_state = by_id[pair.right_movie_id]
    return NextDuelResponseDTO(
        pair=DuelPairDTO(
            left=_to_item_dto(left_state.rank_position, left_state, lib_by_movie),
            right=_to_item_dto(right_state.rank_position, right_state, lib_by_movie),
            reason=pair.reason,
        ),
        total_ranked=len(states),
        total_duels=total_duels,
    )


async def record_duel_outcome(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    left_movie_id: str,
    right_movie_id: str,
    winner_movie_id: str | None,
    skipped: bool,
) -> RecordDuelResponseDTO:
    """Persist a duel win/loss or skip and update affected MovieRankModel positions."""
    canonical_pair_key(left_movie_id, right_movie_id)
    states, _, rank_by_movie, _ = await sync_and_load_owner_ranks(session, owner_id=owner_id)
    if left_movie_id not in rank_by_movie or right_movie_id not in rank_by_movie:
        raise KeyError("Both duel movies must exist in the caller's watched library.")

    if skipped:
        session.add(
            MovieDuelModel(
                owner_id=owner_id.value,
                winner_movie_id=left_movie_id,
                loser_movie_id=right_movie_id,
                skipped=True,
                created_at=datetime.now(UTC),
            )
        )
    else:
        if winner_movie_id not in (left_movie_id, right_movie_id):
            raise ValueError("winner_movie_id must match either left_movie_id or right_movie_id.")
        loser_movie_id = right_movie_id if winner_movie_id == left_movie_id else left_movie_id
        next_states = apply_duel_outcome(
            states, winner_movie_id=winner_movie_id, loser_movie_id=loser_movie_id
        )
        await _persist_rank_states(
            session, owner_id=owner_id, next_states=next_states, rank_by_movie=rank_by_movie
        )
        session.add(
            MovieDuelModel(
                owner_id=owner_id.value,
                winner_movie_id=winner_movie_id,
                loser_movie_id=loser_movie_id,
                skipped=False,
                created_at=datetime.now(UTC),
            )
        )
    await session.flush()
    total_duels = await _count_completed_duels(session, owner_id=owner_id)
    return RecordDuelResponseDTO(recorded=not skipped, skipped=skipped, total_duels=total_duels)


async def manual_reorder_ranking(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    movie_id: str,
    new_position: int,
) -> LeaderboardResponseDTO:
    """Manually move a movie to new_position and return the refreshed All-Time leaderboard."""
    states, _, rank_by_movie, _ = await sync_and_load_owner_ranks(session, owner_id=owner_id)
    next_states = reorder_ranked_movie(states, movie_id=movie_id, new_position=new_position)
    await _persist_rank_states(
        session, owner_id=owner_id, next_states=next_states, rank_by_movie=rank_by_movie
    )
    return await query_scoped_leaderboard(session, owner_id=owner_id)
