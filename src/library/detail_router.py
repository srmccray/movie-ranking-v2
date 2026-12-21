"""DB-only HTTP sub-router for inspecting rich movie details and watch history."""

from __future__ import annotations

from collections.abc import Awaitable, Callable

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from catalog.models import MovieModel
from core.database import get_db_session
from core.errors import NotFoundProblem
from core.owner import OwnerId
from library.models import LibraryEntryModel
from library.schemas import MovieDetailResponseDTO, serialize_movie_detail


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
        stmt = (
            select(LibraryEntryModel, MovieModel)
            .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
            .options(selectinload(LibraryEntryModel.watches))
            .where(
                LibraryEntryModel.owner_id == owner_id.value,
                LibraryEntryModel.movie_id == movie_id,
            )
        )
        row = (await session.execute(stmt)).first()
        if row is None:
            raise NotFoundProblem(f"Movie '{movie_id}' not found in your library.")
        return serialize_movie_detail(row[0], row[1])

    return router
