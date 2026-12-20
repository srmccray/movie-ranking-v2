"""Identity Anti-Corruption Layer mapping identity-client Principal to OwnerId."""

from __future__ import annotations

from collections.abc import Awaitable, Callable

import httpx
from fastapi import Depends, Request
from identity_client import (
    IdentityClientConfig,
    JWKSClient,
    JWTVerifier,
    Principal,
    create_principal_dependency,
)

from core.config import Settings
from core.errors import UnauthorizedProblem
from core.owner import OwnerId

ACCESS_COOKIE_NAME = "mr_access_token"
REFRESH_COOKIE_NAME = "mr_refresh_token"
CSRF_COOKIE_NAME = "csrf_token"
CSRF_HEADER_NAME = "X-CSRF-Token"


def build_verifier(
    settings: Settings,
    *,
    jwks_client: JWKSClient | None = None,
    verifier: JWTVerifier | None = None,
    transport: httpx.AsyncBaseTransport | None = None,
) -> JWTVerifier:
    """Build or reuse an offline EdDSA JWTVerifier configured for identity-service."""
    if verifier is not None:
        return verifier
    cfg = IdentityClientConfig(
        issuer=settings.identity_issuer,
        audience=settings.identity_client_id,
        jwks_url=settings.identity_jwks_url,
    )
    client = jwks_client or JWKSClient(cfg, transport=transport)
    return JWTVerifier(cfg, jwks_client=client)


def create_auth_dependencies(
    verifier: JWTVerifier,
) -> tuple[Callable[[Request], Awaitable[Principal]], Callable[..., Awaitable[OwnerId]]]:
    """Create FastAPI dependencies for Principal and domain OwnerId."""
    current_principal = create_principal_dependency(
        verifier,
        cookie_name=ACCESS_COOKIE_NAME,
        csrf_cookie_name=CSRF_COOKIE_NAME,
        csrf_header_name=CSRF_HEADER_NAME,
    )

    async def current_owner_id(
        principal: Principal = Depends(current_principal),
    ) -> OwnerId:
        try:
            return OwnerId(principal.sub)
        except ValueError as exc:
            raise UnauthorizedProblem("Invalid subject claim in access token.") from exc

    return current_principal, current_owner_id
