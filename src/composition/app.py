"""FastAPI composition root, X-Request-ID middleware, and bounded-context wiring."""

from __future__ import annotations

import uuid
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
from typing import Literal

import httpx
from fastapi import FastAPI, Query, Request, Response
from identity_client import JWKSClient, JWTVerifier
from pydantic import BaseModel

from analytics.router import build_analytics_router
from catalog.fake_adapter import FakeMovieMetadataAdapter
from catalog.ports import MovieMetadataPort
from catalog.router import build_catalog_router
from catalog.tmdb_adapter import TmdbMovieMetadataAdapter
from composition.auth_acl import (
    build_bff_config,
    build_verifier,
    create_auth_dependencies,
    mount_bff_router,
)
from composition.webhooks import OwnerPurgeHandler, build_webhook_router
from core.config import Settings, get_settings
from core.database import check_db_ready, create_engine_and_sessionmaker
from core.errors import ServiceUnavailableProblem, register_problem_handlers
from imports.v1_migration_router import build_v1_migration_router
from library.router import build_library_router
from library.watches.queries import lookup_library_overlays_by_tmdb
from library.watches.repository import purge_owner_library


class HealthResponseDTO(BaseModel):
    """Typed response for GET /healthz."""

    status: Literal["ok"]
    service: str
    env: str
    db_checked: bool


def _build_metadata_port(
    settings: Settings, override: MovieMetadataPort | None
) -> MovieMetadataPort:
    if override is not None:
        return override
    if settings.tmdb_mode == "http" and settings.tmdb_api_key.strip():
        return TmdbMovieMetadataAdapter(
            settings.tmdb_api_key,
            base_url=settings.tmdb_base_url,
        )
    return FakeMovieMetadataAdapter()


def create_app(
    settings: Settings | None = None,
    *,
    jwks_client: JWKSClient | None = None,
    verifier: JWTVerifier | None = None,
    identity_http_transport: httpx.AsyncBaseTransport | None = None,
    movie_metadata_port: MovieMetadataPort | None = None,
) -> FastAPI:
    """Create and configure the FastAPI application."""
    runtime_settings = settings or get_settings()
    engine, session_factory = create_engine_and_sessionmaker(runtime_settings)
    jwt_verifier = build_verifier(
        runtime_settings,
        jwks_client=jwks_client,
        verifier=verifier,
        transport=identity_http_transport,
    )
    bff_config = build_bff_config(runtime_settings)
    current_principal, current_owner_id = create_auth_dependencies(bff_config, jwt_verifier)
    identity_http_client = httpx.AsyncClient(
        transport=identity_http_transport,
        base_url=runtime_settings.identity_issuer.rstrip("/"),
        timeout=10.0,
    )

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        try:
            yield
        finally:
            aclose = getattr(app.state.movie_metadata_port, "aclose", None)
            if callable(aclose):
                await aclose()
            await identity_http_client.aclose()
            await engine.dispose()

    app = FastAPI(
        title="Movie Ranking v2",
        version="2.0.0",
        lifespan=lifespan,
    )
    app.state.settings = runtime_settings
    app.state.engine = engine
    app.state.sessionmaker = session_factory
    app.state.identity_http_transport = identity_http_transport
    app.state.identity_http_client = identity_http_client
    app.state.movie_metadata_port = _build_metadata_port(runtime_settings, movie_metadata_port)
    app.state.library_overlay_lookup = lookup_library_overlays_by_tmdb
    app.state.current_principal_dep = current_principal
    app.state.current_owner_id_dep = current_owner_id
    purge_handlers: list[OwnerPurgeHandler] = [purge_owner_library]
    app.state.purge_handlers = purge_handlers

    register_problem_handlers(app)

    @app.middleware("http")
    async def _request_id_middleware(
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        req_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        request.state.request_id = req_id
        response = await call_next(request)
        response.headers["X-Request-ID"] = req_id
        return response

    @app.get("/healthz", tags=["system"], response_model=HealthResponseDTO)
    async def healthz(
        request: Request,
        check_db: bool = Query(default=False),
    ) -> HealthResponseDTO:
        if check_db:
            async with request.app.state.sessionmaker() as session:
                if not await check_db_ready(session):
                    raise ServiceUnavailableProblem("Database readiness probe failed.")
        return HealthResponseDTO(
            status="ok",
            service="movie-ranking-v2",
            env=runtime_settings.app_env,
            db_checked=check_db,
        )

    app.include_router(
        mount_bff_router(
            bff_config,
            jwt_verifier,
            current_principal,
            transport=identity_http_transport,
            http_client=identity_http_client,
        )
    )
    app.include_router(build_webhook_router(runtime_settings))
    app.include_router(build_catalog_router(current_owner_id))
    app.include_router(build_library_router(current_owner_id))
    app.include_router(build_analytics_router(current_owner_id))
    if runtime_settings.enable_v1_migration:
        app.include_router(build_v1_migration_router(current_owner_id))

    return app
