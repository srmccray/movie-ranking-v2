"""Stateless Cookie Backend-for-Frontend (BFF) OIDC PKCE routes (ADR-0016)."""

from __future__ import annotations

import hmac
import secrets
import time
from collections.abc import Awaitable, Callable
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, Depends, Query, Request, Response, status
from fastapi.responses import RedirectResponse
from identity_client import JWTVerifier, Principal, TokenVerificationError
from pydantic import BaseModel

from composition.auth_acl import (
    ACCESS_COOKIE_NAME,
    CSRF_COOKIE_NAME,
    CSRF_HEADER_NAME,
    REFRESH_COOKIE_NAME,
)
from core.config import Settings
from core.errors import ForbiddenProblem, UnauthorizedProblem
from core.pkce import (
    decode_signed_state,
    encode_signed_state,
    generate_pkce_pair,
    sanitize_return_to,
)

_OIDC_STATE_COOKIE = "mr_oidc_state"
_AUTH_PREFIX = "/api/v1/auth"


class AuthMeResponseDTO(BaseModel):
    """Typed response for GET /api/v1/auth/me."""

    owner_id: str
    email: str | None = None


def _callback_uri(settings: Settings) -> str:
    return f"{settings.public_base_url.rstrip('/')}{_AUTH_PREFIX}/callback"


def _set_session_cookies(
    response: Response,
    *,
    settings: Settings,
    access_token: str,
    refresh_token: str | None,
) -> None:
    response.set_cookie(
        key=ACCESS_COOKIE_NAME,
        value=access_token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        path="/api",
    )
    if refresh_token:
        response.set_cookie(
            key=REFRESH_COOKIE_NAME,
            value=refresh_token,
            httponly=True,
            secure=settings.cookie_secure,
            samesite="lax",
            path=f"{_AUTH_PREFIX}/refresh",
        )
    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=secrets.token_urlsafe(24),
        httponly=False,
        secure=settings.cookie_secure,
        samesite="lax",
        path="/",
    )


def _clear_session_cookies(response: Response, *, settings: Settings) -> None:
    response.delete_cookie(ACCESS_COOKIE_NAME, path="/api", secure=settings.cookie_secure)
    response.delete_cookie(
        REFRESH_COOKIE_NAME, path=f"{_AUTH_PREFIX}/refresh", secure=settings.cookie_secure
    )
    response.delete_cookie(CSRF_COOKIE_NAME, path="/", secure=settings.cookie_secure)


def _require_csrf(request: Request) -> None:
    cookie_val = request.cookies.get(CSRF_COOKIE_NAME, "")
    header_val = request.headers.get(CSRF_HEADER_NAME, "")
    if not cookie_val or not header_val or not hmac.compare_digest(cookie_val, header_val):
        raise ForbiddenProblem("CSRF token missing or invalid.")


async def _exchange_token(
    request: Request,
    settings: Settings,
    data: dict[str, str],
) -> dict[str, str]:
    shared_client: httpx.AsyncClient | None = getattr(
        request.app.state, "identity_http_client", None
    )
    if shared_client is not None:
        resp = await shared_client.post("/oauth/token", data=data)
    else:
        transport: httpx.AsyncBaseTransport | None = getattr(
            request.app.state, "identity_http_transport", None
        )
        async with httpx.AsyncClient(
            transport=transport,
            base_url=settings.identity_issuer.rstrip("/"),
            timeout=10.0,
        ) as client:
            resp = await client.post("/oauth/token", data=data)
    if resp.status_code != 200:
        raise UnauthorizedProblem(f"Identity token exchange failed ({resp.status_code}).")
    payload = resp.json()
    return {
        "access_token": str(payload.get("access_token", "")),
        "refresh_token": str(payload.get("refresh_token", "")),
    }


def build_auth_bff_router(
    settings: Settings,
    verifier: JWTVerifier,
    current_principal_dep: Callable[..., Awaitable[Principal]],
) -> APIRouter:
    """Create the Stateless Cookie BFF router."""
    router = APIRouter(prefix=_AUTH_PREFIX, tags=["auth"])

    @router.get("/login")
    async def login(return_to: str = Query(default="/")) -> RedirectResponse:
        code_verifier, code_challenge = generate_pkce_pair()
        state = secrets.token_urlsafe(24)
        signed = encode_signed_state(
            settings.bff_state_signing_key,
            state=state,
            code_verifier=code_verifier,
            return_to=sanitize_return_to(return_to),
            now_ts=int(time.time()),
        )
        query_params: dict[str, str] = {
            "response_type": "code",
            "client_id": settings.identity_client_id,
            "redirect_uri": _callback_uri(settings),
            "scope": "openid profile email offline_access",
            "state": state,
            "code_challenge": code_challenge,
            "code_challenge_method": "S256",
        }
        if settings.identity_idp_hint:
            query_params["idp_hint"] = settings.identity_idp_hint
        params = urlencode(query_params)
        target = f"{settings.identity_issuer.rstrip('/')}/oauth/authorize?{params}"
        resp = RedirectResponse(url=target, status_code=status.HTTP_302_FOUND)
        resp.set_cookie(
            key=_OIDC_STATE_COOKIE,
            value=signed,
            max_age=300,
            httponly=True,
            secure=settings.cookie_secure,
            samesite="lax",
            path=_AUTH_PREFIX,
        )
        return resp

    @router.get("/callback")
    async def callback(request: Request, code: str, state: str) -> RedirectResponse:
        raw_state = request.cookies.get(_OIDC_STATE_COOKIE, "")
        if not raw_state:
            raise UnauthorizedProblem("Missing OIDC state cookie.")
        try:
            state_data = decode_signed_state(
                settings.bff_state_signing_key, raw_state, now_ts=int(time.time())
            )
        except ValueError as exc:
            raise UnauthorizedProblem(str(exc)) from exc
        if not hmac.compare_digest(state_data["state"], state):
            raise UnauthorizedProblem("OIDC state mismatch.")

        tokens = await _exchange_token(
            request,
            settings,
            {
                "grant_type": "authorization_code",
                "client_id": settings.identity_client_id,
                "code": code,
                "redirect_uri": _callback_uri(settings),
                "code_verifier": state_data["code_verifier"],
            },
        )
        try:
            await verifier.verify_token(tokens["access_token"])
        except TokenVerificationError as exc:
            raise UnauthorizedProblem(f"Invalid access token: {exc}") from exc

        resp = RedirectResponse(url=state_data["return_to"], status_code=status.HTTP_302_FOUND)
        resp.delete_cookie(_OIDC_STATE_COOKIE, path=_AUTH_PREFIX, secure=settings.cookie_secure)
        _set_session_cookies(
            resp,
            settings=settings,
            access_token=tokens["access_token"],
            refresh_token=tokens["refresh_token"] or None,
        )
        return resp

    @router.post("/refresh", status_code=status.HTTP_204_NO_CONTENT)
    async def refresh(request: Request) -> Response:
        _require_csrf(request)
        refresh_token = request.cookies.get(REFRESH_COOKIE_NAME, "")
        if not refresh_token:
            raise UnauthorizedProblem("Missing refresh cookie.")
        try:
            tokens = await _exchange_token(
                request,
                settings,
                {
                    "grant_type": "refresh_token",
                    "client_id": settings.identity_client_id,
                    "refresh_token": refresh_token,
                },
            )
            await verifier.verify_token(tokens["access_token"])
        except (UnauthorizedProblem, TokenVerificationError) as exc:
            cookie_holder = Response()
            _clear_session_cookies(cookie_holder, settings=settings)
            raise UnauthorizedProblem(
                "Refresh session rejected.",
                raw_headers=cookie_holder.raw_headers,
            ) from exc

        out = Response(status_code=status.HTTP_204_NO_CONTENT)
        _set_session_cookies(
            out,
            settings=settings,
            access_token=tokens["access_token"],
            refresh_token=tokens["refresh_token"] or None,
        )
        return out

    @router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
    async def logout(request: Request) -> Response:
        _require_csrf(request)
        out = Response(status_code=status.HTTP_204_NO_CONTENT)
        _clear_session_cookies(out, settings=settings)
        return out

    @router.get("/me", response_model=AuthMeResponseDTO)
    async def get_me(
        principal: Principal = Depends(current_principal_dep),
    ) -> AuthMeResponseDTO:
        return AuthMeResponseDTO(
            owner_id=principal.sub,
            email=principal.email,
        )

    return router
