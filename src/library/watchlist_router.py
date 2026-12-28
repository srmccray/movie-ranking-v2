"""Watchlist HTTP sub-router for adding, merging, editing, and deleting recommendations."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from catalog.models import MovieModel, upsert_from_catalog
from catalog.ports import MovieMetadataPort
from core.database import get_db_session
from core.errors import ConflictProblem, NotFoundProblem, ValidationProblem
from core.owner import OwnerId
from library.watchlist_domain import AlreadyWatchedMovieError
from library.watchlist_repository import (
    delete_watchlist_entry,
    update_watchlist_entry,
    upsert_watchlist_entry,
)
from library.watchlist_schemas import (
    AddWatchlistRequestDTO,
    EditWatchlistRequestDTO,
    WatchlistItemDTO,
    serialize_watchlist_item,
)


def _has_rich_metadata(movie: MovieModel | None) -> bool:
    return (
        movie is not None
        and movie.runtime_minutes is not None
        and movie.director is not None
        and movie.overview is not None
    )


def build_watchlist_router(
    current_owner_dep: Callable[..., Awaitable[OwnerId]],
) -> APIRouter:
    """Create the owner-scoped Watchlist CRUD router."""
    router = APIRouter(prefix="/watchlist", tags=["watchlist"])

    @router.post("", response_model=WatchlistItemDTO, status_code=status.HTTP_201_CREATED)
    async def add_to_watchlist(
        request: Request,
        response: Response,
        body: AddWatchlistRequestDTO,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> WatchlistItemDTO:
        existing_movie = await session.scalar(
            select(MovieModel).where(MovieModel.tmdb_id == body.tmdb_id)
        )
        if _has_rich_metadata(existing_movie):
            assert existing_movie is not None
            movie_model = existing_movie
        else:
            port: MovieMetadataPort = request.app.state.movie_metadata_port
            catalog_movie = await port.get_movie(body.tmdb_id)
            if catalog_movie is None:
                raise NotFoundProblem(f"Movie tmdb_id={body.tmdb_id} not found in catalog.")
            movie_model = await upsert_from_catalog(session, catalog_movie)

        recommended_at = body.recommended_at or datetime.now(UTC)
        try:
            entry, created = await upsert_watchlist_entry(
                session,
                owner_id=owner_id,
                movie=movie_model,
                recommended_at=recommended_at,
                recommended_by=body.recommended_by,
                tags=body.tags,
                notes=body.notes,
            )
        except AlreadyWatchedMovieError as exc:
            raise ConflictProblem(str(exc)) from exc
        except ValueError as exc:
            raise ValidationProblem(str(exc)) from exc

        await session.commit()
        response.status_code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
        return serialize_watchlist_item(entry, movie_model)

    @router.patch("/{watchlist_id}", response_model=WatchlistItemDTO)
    async def edit_watchlist_item(
        watchlist_id: str,
        body: EditWatchlistRequestDTO,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> WatchlistItemDTO:
        try:
            row = await update_watchlist_entry(
                session,
                owner_id=owner_id,
                watchlist_id=watchlist_id,
                recommended_at=body.recommended_at,
                recommended_by=body.recommended_by,
                tags=body.tags,
                notes=body.notes,
                notes_provided="notes" in body.model_fields_set,
            )
        except ValueError as exc:
            raise ValidationProblem(str(exc)) from exc
        if row is None:
            raise NotFoundProblem(f"Watchlist item '{watchlist_id}' not found.")
        await session.commit()
        return serialize_watchlist_item(row[0], row[1], row[2])

    @router.delete("/{watchlist_id}", status_code=status.HTTP_204_NO_CONTENT)
    async def remove_from_watchlist(
        watchlist_id: str,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> None:
        deleted = await delete_watchlist_entry(
            session, owner_id=owner_id, watchlist_id=watchlist_id
        )
        if not deleted:
            raise NotFoundProblem(f"Watchlist item '{watchlist_id}' not found.")
        await session.commit()

    return router
