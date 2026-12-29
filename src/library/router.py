"""Thin bounded-context HTTP router aggregator for /api/v1/library."""

from __future__ import annotations

from collections.abc import Awaitable, Callable

from fastapi import APIRouter

from core.owner import OwnerId
from library.rankings.router import build_ranking_router
from library.vault.export_router import build_export_router
from library.vault.vocabulary_router import build_vocabulary_router
from library.watches.bulk_router import build_bulk_router
from library.watches.detail_router import build_movie_detail_router
from library.watches.router import build_watches_router
from library.watchlist.router import build_watchlist_router


def build_library_router(current_owner_dep: Callable[..., Awaitable[OwnerId]]) -> APIRouter:
    """Mount all library sub-package routers under /api/v1/library."""
    router = APIRouter(prefix="/api/v1/library", tags=["library"])
    router.include_router(build_bulk_router(current_owner_dep))
    router.include_router(build_movie_detail_router(current_owner_dep))
    router.include_router(build_watchlist_router(current_owner_dep))
    router.include_router(build_export_router(current_owner_dep))
    router.include_router(build_ranking_router(current_owner_dep))
    router.include_router(build_vocabulary_router(current_owner_dep))
    router.include_router(build_watches_router(current_owner_dep))
    return router
