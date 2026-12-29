"""HTTP router for owner-scoped Year-in-Review (Wrapped) analytics."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from datetime import UTC, date, datetime

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from analytics.loader import load_owner_watch_samples
from analytics.wrapped.dtos import WrappedResponseDTO, wrapped_report_to_dto
from analytics.wrapped.report import WrappedScope, compute_wrapped_report
from catalog.domain import TMDB_GENRE_NAMES
from core.database import get_db_session
from core.owner import OwnerId


def build_wrapped_router(current_owner_dep: Callable[..., Awaitable[OwnerId]]) -> APIRouter:
    """Create the Year-in-Review Wrapped router."""
    router = APIRouter()

    @router.get("/wrapped", response_model=WrappedResponseDTO)
    async def get_wrapped(
        year: int | None = Query(default=None, ge=1900, le=2100),
        scope: WrappedScope = Query(default="year"),
        today: date | None = Query(default=None),
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> WrappedResponseDTO:
        samples = await load_owner_watch_samples(session, owner_id)
        default_year = today.year if today is not None else datetime.now(UTC).year
        report = compute_wrapped_report(
            samples,
            requested_year=year,
            scope=scope,
            genre_names_map=TMDB_GENRE_NAMES,
            default_year=default_year,
        )
        return wrapped_report_to_dto(report)

    return router
