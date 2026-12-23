"""Transactional bulk watch enrichment router (TASK-0056)."""

from __future__ import annotations

from collections.abc import Awaitable, Callable

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from catalog.models import MovieModel
from core.database import get_db_session
from core.errors import NotFoundProblem
from core.owner import OwnerId
from library.bulk_schemas import BulkEditWatchesRequestDTO, BulkEditWatchesResponseDTO
from library.domain import merge_entry_tags, merge_watched_with, normalize_watch_format
from library.models import LibraryEntryModel, WatchEventModel
from library.schemas import serialize_entry


def build_bulk_router(current_owner_dep: Callable[..., Awaitable[OwnerId]]) -> APIRouter:
    """Create the owner-scoped transactional bulk watch enrichment router."""
    router = APIRouter()

    @router.patch("/watches/bulk", response_model=BulkEditWatchesResponseDTO)
    async def bulk_edit_watches(
        body: BulkEditWatchesRequestDTO,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> BulkEditWatchesResponseDTO:
        unique_ids = list(dict.fromkeys(w.strip() for w in body.watch_ids if w.strip()))
        if not unique_ids:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="watch_ids must contain at least one non-empty ID.",
            )

        watch_rows = list(
            (
                await session.scalars(
                    select(WatchEventModel)
                    .where(
                        WatchEventModel.owner_id == owner_id.value,
                        WatchEventModel.id.in_(unique_ids),
                    )
                )
            ).all()
        )
        if len(watch_rows) != len(unique_ids):
            raise NotFoundProblem("One or more watch events were not found.")

        entry_ids = list(dict.fromkeys(w.library_entry_id for w in watch_rows))
        entry_pairs = (
            await session.execute(
                select(LibraryEntryModel, MovieModel)
                .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
                .options(selectinload(LibraryEntryModel.watches))
                .where(
                    LibraryEntryModel.owner_id == owner_id.value,
                    LibraryEntryModel.id.in_(entry_ids),
                )
            )
        ).all()
        entry_rows = [pair[0] for pair in entry_pairs]
        movies_by_entry = {pair[0].id: pair[1] for pair in entry_pairs}
        entries_by_id = {e.id: e for e in entry_rows}

        has_format = "watch_format" in body.model_fields_set
        try:
            next_fmt = normalize_watch_format(body.watch_format) if has_format else None
            for w in watch_rows:
                if has_format:
                    w.watch_format = next_fmt
                if body.would_not_rewatch is not None:
                    w.would_not_rewatch = body.would_not_rewatch
                if body.add_watched_with:
                    w.watched_with = list(merge_watched_with(w.watched_with, body.add_watched_with))

            for entry in entries_by_id.values():
                if body.is_favorite is not None:
                    entry.is_favorite = body.is_favorite
                if body.add_tags:
                    entry.tags = list(merge_entry_tags(entry.tags, body.add_tags))
        except ValueError as exc:
            await session.rollback()
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
            ) from exc

        await session.commit()
        for entry in entries_by_id.values():
            await session.refresh(entry)

        return BulkEditWatchesResponseDTO(
            updated_count=len(watch_rows),
            updated_watch_ids=[w.id for w in watch_rows],
            entries=[serialize_entry(e, movies_by_entry[e.id]) for e in entry_rows],
        )

    return router
