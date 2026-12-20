"""FastAPI composition root, X-Request-ID middleware, and readiness probe."""

from __future__ import annotations

import uuid
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager

import httpx
from fastapi import Depends, FastAPI, Query, Request, Response
from identity_client import JWKSClient, JWTVerifier
from sqlalchemy.ext.asyncio import AsyncSession

from composition.auth_acl import build_verifier, create_auth_dependencies
from composition.auth_bff import build_auth_bff_router
from composition.webhooks import OwnerPurgeHandler, build_webhook_router
from core.config import Settings, get_settings
from core.database import check_db_ready, create_engine_and_sessionmaker, get_db_session
from core.errors import ServiceUnavailableProblem, register_problem_handlers


def create_app(
    settings: Settings | None = None,
    *,
    jwks_client: JWKSClient | None = None,
    verifier: JWTVerifier | None = None,
    identity_http_transport: httpx.AsyncBaseTransport | None = None,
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
    current_principal, current_owner_id = create_auth_dependencies(jwt_verifier)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        try:
            yield
        finally:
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
    app.state.current_principal_dep = current_principal
    app.state.current_owner_id_dep = current_owner_id
    purge_handlers: list[OwnerPurgeHandler] = []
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

    @app.get("/healthz", tags=["system"])
    async def healthz(
        check_db: bool = Query(default=False),
        session: AsyncSession = Depends(get_db_session),
    ) -> dict[str, object]:
        if check_db and not await check_db_ready(session):
            raise ServiceUnavailableProblem("Database readiness probe failed.")
        return {
            "status": "ok",
            "env": runtime_settings.app_env,
            "db_checked": check_db,
        }

    app.include_router(build_auth_bff_router(runtime_settings, jwt_verifier, current_principal))
    app.include_router(build_webhook_router(runtime_settings))

    return app
