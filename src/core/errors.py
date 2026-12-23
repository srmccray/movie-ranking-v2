"""RFC 7807 Problem Details exception hierarchy and FastAPI handlers."""

from __future__ import annotations

from collections.abc import Sequence

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

_PROBLEM_MEDIA_TYPE = "application/problem+json"


class ProblemException(Exception):
    """Base HTTP exception rendered as RFC 7807 application/problem+json."""

    status_code: int = status.HTTP_400_BAD_REQUEST
    error_type: str = "https://movies.stephenmccray.com/problems/bad-request"
    title: str = "Bad Request"

    def __init__(
        self,
        detail: str,
        *,
        headers: dict[str, str] | None = None,
        raw_headers: Sequence[tuple[bytes, bytes]] | None = None,
    ) -> None:
        super().__init__(detail)
        self.detail = detail
        self.headers = headers or {}
        self.raw_headers: tuple[tuple[bytes, bytes], ...] = (
            tuple(raw_headers) if raw_headers else ()
        )


class UnauthorizedProblem(ProblemException):
    """401 Unauthorized RFC 7807 error."""

    status_code = status.HTTP_401_UNAUTHORIZED
    error_type = "https://movies.stephenmccray.com/problems/unauthorized"
    title = "Unauthorized"


class ForbiddenProblem(ProblemException):
    """403 Forbidden RFC 7807 error."""

    status_code = status.HTTP_403_FORBIDDEN
    error_type = "https://movies.stephenmccray.com/problems/forbidden"
    title = "Forbidden"


class NotFoundProblem(ProblemException):
    """404 Not Found RFC 7807 error."""

    status_code = status.HTTP_404_NOT_FOUND
    error_type = "https://movies.stephenmccray.com/problems/not-found"
    title = "Not Found"


class ConflictProblem(ProblemException):
    """409 Conflict RFC 7807 error."""

    status_code = status.HTTP_409_CONFLICT
    error_type = "https://movies.stephenmccray.com/problems/conflict"
    title = "Conflict"


class ValidationProblem(ProblemException):
    """422 Unprocessable Content RFC 7807 error."""

    status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
    error_type = "https://movies.stephenmccray.com/problems/validation-error"
    title = "Validation Error"


class ServiceUnavailableProblem(ProblemException):
    """503 Service Unavailable RFC 7807 error."""

    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    error_type = "https://movies.stephenmccray.com/problems/service-unavailable"
    title = "Service Unavailable"


def _problem_response(
    request: Request,
    *,
    status_code: int,
    error_type: str,
    title: str,
    detail: str,
    headers: dict[str, str] | None = None,
    raw_headers: Sequence[tuple[bytes, bytes]] = (),
) -> JSONResponse:
    request_id = getattr(request.state, "request_id", None)
    payload: dict[str, object] = {
        "type": error_type,
        "title": title,
        "status": status_code,
        "detail": detail,
        "instance": str(request.url.path),
    }
    if request_id:
        payload["request_id"] = request_id
    response = JSONResponse(
        status_code=status_code,
        content=payload,
        media_type=_PROBLEM_MEDIA_TYPE,
        headers=headers,
    )
    if raw_headers:
        response.raw_headers.extend(raw_headers)
    return response


def register_problem_handlers(app: FastAPI) -> None:
    """Attach RFC 7807 Problem Details handlers to FastAPI."""

    @app.exception_handler(ProblemException)
    async def _handle_problem(request: Request, exc: ProblemException) -> JSONResponse:
        return _problem_response(
            request,
            status_code=exc.status_code,
            error_type=exc.error_type,
            title=exc.title,
            detail=exc.detail,
            headers=exc.headers,
            raw_headers=exc.raw_headers,
        )

    @app.exception_handler(HTTPException)
    async def _handle_http_exc(request: Request, exc: HTTPException) -> JSONResponse:
        return _problem_response(
            request,
            status_code=exc.status_code,
            error_type=f"https://httpstatuses.com/{exc.status_code}",
            title="HTTP Error",
            detail=str(exc.detail),
            headers=dict(exc.headers) if exc.headers else None,
        )

    @app.exception_handler(RequestValidationError)
    async def _handle_validation(request: Request, exc: RequestValidationError) -> JSONResponse:
        return _problem_response(
            request,
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            error_type="https://movies.stephenmccray.com/problems/validation-error",
            title="Validation Error",
            detail=str(exc.errors()),
        )
