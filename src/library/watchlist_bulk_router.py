"""Bulk Watchlist HTTP sub-router for batch enrichment and deletion."""

from __future__ import annotations

from collections.abc import Awaitable, Callable

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db_session
from core.errors import NotFoundProblem, ValidationProblem
from core.owner import OwnerId
from library.watchlist_repository import bulk_modify_watchlist_entries
from library.watchlist_schemas import (
    BulkEditWatchlistRequestDTO,
    BulkEditWatchlistResponseDTO,
)


def build_watchlist_bulk_router(
    current_owner_dep: Callable[..., Awaitable[OwnerId]],
) -> APIRouter:
    """Create the owner-scoped bulk Watchlist mutation router."""
    router = APIRouter()

    @router.patch("/bulk", response_model=BulkEditWatchlistResponseDTO)
    async def bulk_edit_watchlist(
        payload: BulkEditWatchlistRequestDTO,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> BulkEditWatchlistResponseDTO:
        try:
            result = await bulk_modify_watchlist_entries(
                session,
                owner_id=owner_id,
                watchlist_ids=payload.watchlist_ids,
                add_recommended_by=payload.add_recommended_by,
                add_tags=payload.add_tags,
                delete=payload.delete,
            )
        except ValueError as exc:
            raise ValidationProblem(str(exc)) from exc
        if result is None:
            raise NotFoundProblem("One or more watchlist entries were not found.")
        updated_count, deleted_count = result
        await session.commit()
        return BulkEditWatchlistResponseDTO(
            updated_count=updated_count,
            deleted_count=deleted_count,
        )

    return router
