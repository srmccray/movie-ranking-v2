"""Pydantic DTOs for standalone head-to-head rankings and duels (PRD-0016, TASK-0158)."""

from __future__ import annotations

from pydantic import BaseModel, Field

from library.rankings.domain import DuelReason


class RankedMovieItemDTO(BaseModel):
    """Single movie entry on the owner's personal leaderboard."""

    scoped_rank: int
    global_rank: int
    movie_id: str
    tmdb_id: int
    title: str
    year: int | None
    poster_url: str | None
    director: str | None
    genre_ids: list[int]
    current_rating: float
    watch_count: int
    duel_wins: int
    duel_losses: int


class LeaderboardResponseDTO(BaseModel):
    """Scoped #1..#N personal movie leaderboard response."""

    total_ranked: int
    total_duels: int
    available_years: list[int]
    items: list[RankedMovieItemDTO]


class DuelPairDTO(BaseModel):
    """Pairwise head-to-head duel matchup."""

    left: RankedMovieItemDTO
    right: RankedMovieItemDTO
    reason: DuelReason


class NextDuelResponseDTO(BaseModel):
    """Next recommended head-to-head duel pair for the owner."""

    pair: DuelPairDTO | None
    total_ranked: int
    total_duels: int


class RecordDuelRequestDTO(BaseModel):
    """Request payload for recording a duel winner or skipping a matchup."""

    left_movie_id: str = Field(min_length=1, max_length=36)
    right_movie_id: str = Field(min_length=1, max_length=36)
    winner_movie_id: str | None = Field(default=None, min_length=1, max_length=36)
    skipped: bool = False


class RecordDuelResponseDTO(BaseModel):
    """Confirmation payload after recording or skipping a duel."""

    recorded: bool
    skipped: bool
    total_duels: int


class ReorderRankRequestDTO(BaseModel):
    """Request payload for manually moving a movie to a target 1-based rank position."""

    new_position: int = Field(ge=1)
