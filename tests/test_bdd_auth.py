"""BDD frontdoor tests for Cookie BFF OIDC auth and signed webhooks (US-0001, US-0002)."""

from __future__ import annotations

import asyncio
import json
from collections.abc import AsyncIterator
from urllib.parse import parse_qs, urlsplit

import httpx
import pytest
from identity_client.testing import LocalIssuer, sign_test_webhook
from pytest_bdd import given, scenarios, then, when

from composition.app import create_app
from core.config import Settings
from core.owner import OwnerId

scenarios("features/identity_auth.feature")


def _build_mock_identity_transport(issuer: LocalIssuer) -> httpx.MockTransport:
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/.well-known/jwks.json":
            return httpx.Response(200, json=issuer.jwks())
        if request.url.path == "/oauth/token":
            body = parse_qs(request.content.decode("utf-8"))
            grant = body.get("grant_type", [""])[0]
            if grant == "authorization_code":
                access = issuer.mint_token(sub="usr_sam_v1")
                return httpx.Response(
                    200,
                    json={"access_token": access, "refresh_token": "rt_initial_1"},
                )
            if grant == "refresh_token":
                access = issuer.mint_token(sub="usr_sam_v1")
                return httpx.Response(
                    200,
                    json={"access_token": access, "refresh_token": "rt_rotated_2"},
                )
        return httpx.Response(404, json={"detail": "not found"})

    return httpx.MockTransport(handler)


@pytest.fixture
async def bff_ctx(test_settings: Settings) -> AsyncIterator[dict[str, object]]:
    issuer = LocalIssuer(
        issuer=test_settings.identity_issuer,
        audience=test_settings.identity_client_id,
    )
    transport = _build_mock_identity_transport(issuer)
    app = create_app(
        test_settings,
        verifier=issuer.verifier(),
        identity_http_transport=transport,
    )
    purged_owners: list[str] = []

    async def _record_purge(_session: object, owner_id: OwnerId) -> int:
        purged_owners.append(owner_id.value)
        return 3

    app.state.purge_handlers.append(_record_purge)
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
        follow_redirects=False,
    ) as client:
        yield {
            "app": app,
            "client": client,
            "issuer": issuer,
            "settings": test_settings,
            "purged_owners": purged_owners,
        }
    await app.state.engine.dispose()


@given("an unauthenticated browser session", target_fixture="auth_ctx")
def given_unauth_session(bff_ctx: dict[str, object]) -> dict[str, object]:
    return bff_ctx


@when("the user requests GET /api/v1/auth/login")
def when_get_login(auth_ctx: dict[str, object]) -> None:
    client = auth_ctx["client"]
    assert isinstance(client, httpx.AsyncClient)
    resp = asyncio.get_event_loop().run_until_complete(
        client.get("/api/v1/auth/login", params={"return_to": "/library"})
    )
    auth_ctx["login_resp"] = resp


@then(
    "the response redirects to the identity authorize endpoint with S256 PKCE "
    "and sets an HttpOnly state cookie"
)
def then_login_redirect(auth_ctx: dict[str, object]) -> None:
    resp = auth_ctx["login_resp"]
    assert isinstance(resp, httpx.Response)
    assert resp.status_code == 302
    loc = resp.headers["location"]
    parsed = urlsplit(loc)
    qs = parse_qs(parsed.query)
    assert parsed.path == "/oauth/authorize"
    assert qs["client_id"] == ["movie-ranking-web"]
    assert qs["code_challenge_method"] == ["S256"]
    assert qs["idp_hint"] == ["google"]
    assert "mr_oidc_state" in resp.cookies


@given(
    "the user starts a login flow and identity-service issues an authorization code",
    target_fixture="auth_ctx",
)
def given_started_login(bff_ctx: dict[str, object]) -> dict[str, object]:
    client = bff_ctx["client"]
    assert isinstance(client, httpx.AsyncClient)
    login_resp = asyncio.get_event_loop().run_until_complete(
        client.get("/api/v1/auth/login", params={"return_to": "/library"})
    )
    qs = parse_qs(urlsplit(login_resp.headers["location"]).query)
    bff_ctx["oidc_state"] = qs["state"][0]
    return bff_ctx


@when("the browser follows the callback with the code and state")
def when_callback(auth_ctx: dict[str, object]) -> None:
    client = auth_ctx["client"]
    assert isinstance(client, httpx.AsyncClient)
    cb_resp = asyncio.get_event_loop().run_until_complete(
        client.get(
            "/api/v1/auth/callback",
            params={"code": "auth_code_1", "state": str(auth_ctx["oidc_state"])},
        )
    )
    auth_ctx["cb_resp"] = cb_resp


@then(
    "HttpOnly access and refresh cookies and csrf_token are set "
    "and GET /api/v1/auth/me returns the owner sub"
)
def then_cookies_and_me(auth_ctx: dict[str, object]) -> None:
    cb_resp = auth_ctx["cb_resp"]
    assert isinstance(cb_resp, httpx.Response)
    assert cb_resp.status_code == 302
    assert cb_resp.headers["location"] == "/library"
    client = auth_ctx["client"]
    assert isinstance(client, httpx.AsyncClient)
    assert client.cookies.get("mr_access_token")
    assert client.cookies.get("mr_refresh_token")
    assert client.cookies.get("csrf_token")
    me = asyncio.get_event_loop().run_until_complete(client.get("/api/v1/auth/me"))
    assert me.status_code == 200
    assert me.json()["owner_id"] == "usr_sam_v1"


@then("POST /api/v1/auth/refresh without X-CSRF-Token returns 403")
def then_refresh_requires_csrf(auth_ctx: dict[str, object]) -> None:
    client = auth_ctx["client"]
    assert isinstance(client, httpx.AsyncClient)
    resp = asyncio.get_event_loop().run_until_complete(client.post("/api/v1/auth/refresh"))
    assert resp.status_code == 403


@then("POST /api/v1/auth/refresh with X-CSRF-Token rotates the session cookies")
def then_refresh_rotates(auth_ctx: dict[str, object]) -> None:
    client = auth_ctx["client"]
    assert isinstance(client, httpx.AsyncClient)
    csrf = client.cookies.get("csrf_token") or ""
    resp = asyncio.get_event_loop().run_until_complete(
        client.post("/api/v1/auth/refresh", headers={"X-CSRF-Token": csrf})
    )
    assert resp.status_code == 204
    assert client.cookies.get("mr_refresh_token") == "rt_rotated_2"


@given("an application with a registered owner purge handler", target_fixture="wh_ctx")
def given_webhook_app(bff_ctx: dict[str, object]) -> dict[str, object]:
    return bff_ctx


@when("identity-service posts a validly signed user.deleted webhook twice")
def when_post_webhook_twice(wh_ctx: dict[str, object]) -> None:
    client = wh_ctx["client"]
    settings = wh_ctx["settings"]
    assert isinstance(client, httpx.AsyncClient)
    assert isinstance(settings, Settings)
    body, headers = sign_test_webhook(
        settings.identity_webhook_secret,
        "user.deleted",
        {"user_id": "usr_sam_v1"},
        event_id="evt_delete_1",
    )
    wh_ctx["first"] = asyncio.get_event_loop().run_until_complete(
        client.post("/api/v1/webhooks/identity", content=body, headers=headers)
    )
    wh_ctx["second"] = asyncio.get_event_loop().run_until_complete(
        client.post("/api/v1/webhooks/identity", content=body, headers=headers)
    )


@then("the first delivery runs the purge handler once and the duplicate delivery is a no-op")
def then_purge_idempotent(wh_ctx: dict[str, object]) -> None:
    first = wh_ctx["first"]
    second = wh_ctx["second"]
    assert isinstance(first, httpx.Response) and isinstance(second, httpx.Response)
    assert first.status_code == 200 and first.json()["purged_rows"] == 3
    assert second.status_code == 200 and second.json()["duplicate"] is True
    assert wh_ctx["purged_owners"] == ["usr_sam_v1"]


@then("an invalid webhook signature returns 401")
def then_invalid_webhook_401(wh_ctx: dict[str, object]) -> None:
    client = wh_ctx["client"]
    assert isinstance(client, httpx.AsyncClient)
    payload = json.dumps({"event_id": "evt_bad", "event_type": "user.deleted"}).encode("utf-8")
    resp = asyncio.get_event_loop().run_until_complete(
        client.post(
            "/api/v1/webhooks/identity",
            content=payload,
            headers={"X-Identity-Signature": "t=1,v1=invalid"},
        )
    )
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_failed_refresh_preserves_set_cookie_clear_headers(
    test_settings: Settings,
) -> None:
    issuer = LocalIssuer(
        issuer=test_settings.identity_issuer,
        audience=test_settings.identity_client_id,
    )

    def _reject_refresh(request: httpx.Request) -> httpx.Response:
        return httpx.Response(401, json={"error": "invalid_grant"})

    app = create_app(
        test_settings,
        verifier=issuer.verifier(),
        identity_http_transport=httpx.MockTransport(_reject_refresh),
    )
    try:
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app),
            base_url="http://testserver",
            cookies={
                "mr_access_token": "stale_acc",
                "mr_refresh_token": "stale_ref",
                "csrf_token": "csrf_ok",
            },
        ) as client:
            resp = await client.post(
                "/api/v1/auth/refresh",
                headers={"X-CSRF-Token": "csrf_ok"},
            )
            assert resp.status_code == 401
            assert resp.headers["content-type"].startswith("application/problem+json")
            set_cookies = resp.headers.get_list("set-cookie")
            joined = "\n".join(set_cookies)
            for cookie_name in ("mr_access_token=", "mr_refresh_token=", "csrf_token="):
                assert cookie_name in joined
            assert any(
                "Max-Age=0" in header or "expires=" in header.lower() for header in set_cookies
            )
    finally:
        await app.state.engine.dispose()


@pytest.mark.asyncio
async def test_invalid_webhook_owner_id_returns_422_validation_problem(
    test_settings: Settings,
) -> None:
    issuer = LocalIssuer(
        issuer=test_settings.identity_issuer,
        audience=test_settings.identity_client_id,
    )
    app = create_app(test_settings, verifier=issuer.verifier())
    try:
        body, headers = sign_test_webhook(
            test_settings.identity_webhook_secret,
            "user.deleted",
            {"user_id": "bad\x00owner"},
            event_id="evt_bad_owner",
        )
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app),
            base_url="http://testserver",
        ) as client:
            resp = await client.post("/api/v1/webhooks/identity", content=body, headers=headers)
            assert resp.status_code == 422
            assert resp.json()["title"] == "Validation Error"
    finally:
        await app.state.engine.dispose()
