"""Identity Anti-Corruption Layer mapping identity-client Principal to OwnerId."""

from __future__ import annotations

from collections.abc import Awaitable, Callable

import httpx
from fastapi import APIRouter, Depends
from identity_client import (
    BFFConfig,
    IdentityClientConfig,
    JWKSClient,
    JWTVerifier,
    Principal,
    build_bff_router,
    create_bff_principal_dependency,
    parse_owner_emails,
)
from identity_client.bff import PrincipalDep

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


def build_bff_config(settings: Settings) -> BFFConfig:
    """Translate runtime Settings into an identity_client.BFFConfig."""
    owners = parse_owner_emails(settings.identity_owner_emails)
    return BFFConfig(
        issuer=settings.identity_issuer,
        client_id=settings.identity_client_id,
        public_base_url=settings.public_base_url,
        state_signing_key=settings.bff_state_signing_key,
        cookie_prefix="mr",
        legacy_refresh_cookie_paths=("/api/v1/auth/refresh",),
        idp_hint=settings.identity_idp_hint or None,
        cookie_secure=settings.cookie_secure,
        owner_emails=owners or None,
    )


def create_auth_dependencies(
    bff_config: BFFConfig,
    verifier: JWTVerifier,
) -> tuple[PrincipalDep, Callable[..., Awaitable[OwnerId]]]:
    """Create FastAPI dependencies for Principal and domain OwnerId."""
    current_principal = create_bff_principal_dependency(bff_config, verifier)

    async def current_owner_id(
        principal: Principal = Depends(current_principal),
    ) -> OwnerId:
        try:
            return OwnerId(principal.sub)
        except ValueError as exc:
            raise UnauthorizedProblem("Invalid subject claim in access token.") from exc

    return current_principal, current_owner_id


def mount_bff_router(
    bff_config: BFFConfig,
    verifier: JWTVerifier,
    principal_dep: PrincipalDep,
    *,
    transport: httpx.AsyncBaseTransport | None = None,
    http_client: httpx.AsyncClient | None = None,
) -> APIRouter:
    """Create the upstream identity_client Stateless Cookie BFF router."""
    return build_bff_router(
        bff_config,
        verifier,
        principal_dep=principal_dep,
        transport=transport,
        http_client=http_client,
    )
