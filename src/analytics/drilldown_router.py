"""HTTP router for time-scoped analytics drill-down flyout queries."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from dataclasses import asdict
from datetime import UTC, date, datetime

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from analytics.dashboard_models import DashboardScope
from analytics.dashboard_router import load_dashboard_samples
from analytics.drilldown import DrilldownKind, compute_drilldown_report
from catalog.domain import TMDB_GENRE_NAMES
from core.database import get_db_session
from core.owner import OwnerId


class DrilldownMovieItemDTO(BaseModel):
    """Single watched film row in an analytics drill-down flyout."""

    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    watches: int
    latest_rating: int
    average_rating: float
    last_watched_date: date
    is_favorite: bool


class DrilldownResponseDTO(BaseModel):
    """Time-scoped analytics drill-down payload."""

    kind: DrilldownKind
    value: str
    label: str
    scope: DashboardScope
    selected_year: int | None
    total_watches: int
    unique_movies: int
    average_rating: float
    items: list[DrilldownMovieItemDTO]


def build_drilldown_router(current_owner_dep: Callable[..., Awaitable[OwnerId]]) -> APIRouter:
    """Create the /api/v1/analytics/drilldown router."""
    router = APIRouter()

    @router.get("/drilldown", response_model=DrilldownResponseDTO)
    async def get_analytics_drilldown(
        kind: DrilldownKind = Query(...),
        value: str = Query(min_length=1, max_length=120),
        scope: DashboardScope = Query(default="all"),
        year: int | None = Query(default=None, ge=1900, le=2100),
        today: date | None = Query(default=None),
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> DrilldownResponseDTO:
        ref_date = today or datetime.now(UTC).date()
        samples = await load_dashboard_samples(session, owner_id)
        report = compute_drilldown_report(
            samples,
            kind=kind,
            value=value,
            scope=scope,
            requested_year=year,
            reference_date=ref_date,
            genre_names_map=TMDB_GENRE_NAMES,
        )
        return DrilldownResponseDTO(
            kind=report.kind,
            value=report.value,
            label=report.label,
            scope=report.scope,
            selected_year=report.selected_year,
            total_watches=report.total_watches,
            unique_movies=report.unique_movies,
            average_rating=report.average_rating,
            items=[DrilldownMovieItemDTO(**asdict(item)) for item in report.items],
        )

    return router
