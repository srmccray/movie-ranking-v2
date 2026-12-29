"""DB-only HTTP sub-router for inspecting rich movie details and watch history."""

from __future__ import annotations

from collections.abc import Awaitable, Callable

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db_session
from core.errors import NotFoundProblem
from core.owner import OwnerId
from library.watches.schemas import MovieDetailResponseDTO, serialize_movie_detail
from library.watchlist.queries import get_movie_detail_with_provenance


def build_movie_detail_router(
    current_owner_dep: Callable[..., Awaitable[OwnerId]],
) -> APIRouter:
    """Create the DB-only movie detail drawer router."""
    router = APIRouter()

    @router.get("/movies/{movie_id}", response_model=MovieDetailResponseDTO)
    async def get_movie_detail(
        movie_id: str,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> MovieDetailResponseDTO:
        row = await get_movie_detail_with_provenance(session, owner_id, movie_id)
        if row is None:
            raise NotFoundProblem(f"Movie '{movie_id}' not found in your library or watchlist.")
        return serialize_movie_detail(row[1], row[0], row[2])

    return router
