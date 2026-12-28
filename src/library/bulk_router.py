"""Transactional bulk watch enrichment router (TASK-0056)."""

from __future__ import annotations

from collections.abc import Awaitable, Callable

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db_session
from core.errors import NotFoundProblem, ValidationProblem
from core.owner import OwnerId
from library.bulk_schemas import BulkEditWatchesRequestDTO, BulkEditWatchesResponseDTO
from library.queries import query_recommended_by_map
from library.repository import bulk_update_watches_in_library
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
            raise ValidationProblem("watch_ids must contain at least one non-empty ID.")

        try:
            result = await bulk_update_watches_in_library(
                session,
                owner_id=owner_id,
                watch_ids=unique_ids,
                watch_format=body.watch_format,
                watch_format_provided="watch_format" in body.model_fields_set,
                watch_platform=body.watch_platform,
                watch_platform_provided="watch_platform" in body.model_fields_set,
                add_standout_aspects=body.add_standout_aspects,
                has_exact_date=body.has_exact_date,
                would_not_rewatch=body.would_not_rewatch,
                add_watched_with=body.add_watched_with,
                is_favorite=body.is_favorite,
                add_tags=body.add_tags,
            )
        except ValueError as exc:
            await session.rollback()
            raise ValidationProblem(str(exc)) from exc

        if result is None:
            raise NotFoundProblem("One or more watch events were not found.")

        updated_ids, entry_pairs = result
        rec_map = await query_recommended_by_map(
            session, owner_id=owner_id, movie_ids=[movie.id for _, movie in entry_pairs]
        )
        await session.commit()
        return BulkEditWatchesResponseDTO(
            updated_count=len(updated_ids),
            updated_watch_ids=updated_ids,
            entries=[
                serialize_entry(entry, movie, recommended_by=rec_map.get(movie.id, ()))
                for entry, movie in entry_pairs
            ],
        )

    return router
