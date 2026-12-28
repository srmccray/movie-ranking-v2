"""HTTP router for standalone head-to-head ranking and leaderboard (PRD-0016, TASK-0158)."""

from __future__ import annotations

from collections.abc import Awaitable, Callable

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db_session
from core.errors import NotFoundProblem, ValidationProblem
from core.owner import OwnerId
from library.ranking_repository import (
    manual_reorder_ranking,
    query_next_duel,
    query_scoped_leaderboard,
    record_duel_outcome,
)
from library.ranking_schemas import (
    LeaderboardResponseDTO,
    NextDuelResponseDTO,
    RecordDuelRequestDTO,
    RecordDuelResponseDTO,
    ReorderRankRequestDTO,
)


def build_ranking_router(current_owner_dep: Callable[..., Awaitable[OwnerId]]) -> APIRouter:
    """Create owner-scoped /api/v1/library/rankings* router."""
    router = APIRouter()

    @router.get("/rankings", response_model=LeaderboardResponseDTO)
    async def get_rankings(
        year: int | None = Query(default=None, ge=1888, le=2100),
        genre_id: int | None = Query(default=None, ge=1),
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> LeaderboardResponseDTO:
        board = await query_scoped_leaderboard(
            session, owner_id=owner_id, year=year, genre_id=genre_id
        )
        await session.commit()
        return board

    @router.post("/rankings/seed", response_model=LeaderboardResponseDTO)
    async def seed_rankings(
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> LeaderboardResponseDTO:
        board = await query_scoped_leaderboard(session, owner_id=owner_id)
        await session.commit()
        return board

    @router.get("/rankings/next-duel", response_model=NextDuelResponseDTO)
    async def get_next_duel(
        exclude: list[str] = Query(default=[]),
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> NextDuelResponseDTO:
        res = await query_next_duel(session, owner_id=owner_id, exclude=exclude)
        await session.commit()
        return res

    @router.post("/rankings/duels", response_model=RecordDuelResponseDTO)
    async def record_duel(
        body: RecordDuelRequestDTO,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> RecordDuelResponseDTO:
        try:
            res = await record_duel_outcome(
                session,
                owner_id=owner_id,
                left_movie_id=body.left_movie_id,
                right_movie_id=body.right_movie_id,
                winner_movie_id=body.winner_movie_id,
                skipped=body.skipped,
            )
        except ValueError as exc:
            raise ValidationProblem(str(exc)) from exc
        except KeyError as exc:
            raise NotFoundProblem(str(exc)) from exc
        await session.commit()
        return res

    @router.patch("/rankings/{movie_id}", response_model=LeaderboardResponseDTO)
    async def reorder_ranking(
        movie_id: str,
        body: ReorderRankRequestDTO,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> LeaderboardResponseDTO:
        try:
            board = await manual_reorder_ranking(
                session,
                owner_id=owner_id,
                movie_id=movie_id,
                new_position=body.new_position,
            )
        except ValueError as exc:
            raise ValidationProblem(str(exc)) from exc
        except KeyError as exc:
            raise NotFoundProblem(str(exc)) from exc
        await session.commit()
        return board

    return router
