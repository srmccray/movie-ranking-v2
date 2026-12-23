"""HTTP router for owner-scoped viewing analytics."""

from __future__ import annotations

from collections.abc import Awaitable, Callable

from fastapi import APIRouter

from analytics.dashboard_router import build_dashboard_router
from analytics.drilldown_router import build_drilldown_router
from analytics.wrapped_router import build_wrapped_router
from core.owner import OwnerId


def build_analytics_router(current_owner_dep: Callable[..., Awaitable[OwnerId]]) -> APIRouter:
    """Create the viewing analytics router mounting dashboard, drilldown, and wrapped."""
    router = APIRouter(prefix="/api/v1/analytics", tags=["analytics"])
    router.include_router(build_dashboard_router(current_owner_dep))
    router.include_router(build_drilldown_router(current_owner_dep))
    router.include_router(build_wrapped_router(current_owner_dep))
    return router
