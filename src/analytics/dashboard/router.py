"""HTTP router for single-query M1-M7 time-scoped Bento analytics dashboard."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from datetime import UTC, date, datetime

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from analytics.dashboard.dtos import DashboardResponseDTO, report_to_dto
from analytics.dashboard.models import DashboardScope
from analytics.dashboard.report import compute_dashboard_report
from analytics.loader import load_owner_watch_samples, load_owner_watchlist_samples
from catalog.domain import TMDB_GENRE_NAMES
from core.database import get_db_session
from core.owner import OwnerId


def build_dashboard_router(current_owner_dep: Callable[..., Awaitable[OwnerId]]) -> APIRouter:
    """Create the consolidated /api/v1/analytics/dashboard router."""
    router = APIRouter()

    @router.get("/dashboard", response_model=DashboardResponseDTO)
    async def get_dashboard(
        scope: DashboardScope = Query(default="all"),
        year: int | None = Query(default=None, ge=1900, le=2100),
        today: date | None = Query(default=None),
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> DashboardResponseDTO:
        ref_date = today or datetime.now(UTC).date()
        samples = await load_owner_watch_samples(session, owner_id)
        watchlist_samples = await load_owner_watchlist_samples(session, owner_id)
        report = compute_dashboard_report(
            samples,
            scope=scope,
            requested_year=year,
            reference_date=ref_date,
            genre_names_map=TMDB_GENRE_NAMES,
            watchlist_samples=watchlist_samples,
        )
        return report_to_dto(report)

    return router
