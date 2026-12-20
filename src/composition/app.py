"""FastAPI composition root, X-Request-ID middleware, and readiness probe."""

from __future__ import annotations

import uuid
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Query, Request, Response
from sqlalchemy.ext.asyncio import AsyncSession

from core.config import Settings, get_settings
from core.database import check_db_ready, create_engine_and_sessionmaker, get_db_session
from core.errors import ServiceUnavailableProblem, register_problem_handlers


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create and configure the FastAPI application."""
    runtime_settings = settings or get_settings()
    engine, session_factory = create_engine_and_sessionmaker(runtime_settings)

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

    return app
