"""BDD frontdoor tests for Cookie BFF OIDC auth and signed webhooks (US-0001, US-0002)."""

from __future__ import annotations

import json
from collections.abc import Iterator
from contextlib import AsyncExitStack
from typing import Any
from urllib.parse import parse_qs, urlsplit

import httpx
import pytest
from identity_client.testing import LocalIssuer, sign_test_webhook
from pytest_bdd import given, scenarios, then, when

from core.config import Settings
from core.owner import OwnerId
from tests.conftest import SyncBddHarness, open_auth_client

scenarios("features/identity_auth.feature")


def _build_mock_identity_transport(issuer: LocalIssuer) -> httpx.MockTransport:
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/.well-known/jwks.json":
            return httpx.Response(200, json=issuer.jwks())
        if request.url.path == "/oauth/token":
            body = parse_qs(request.content.decode("utf-8"))
            grant = body.get("grant_type", [""])[0]
            if grant in {"authorization_code", "refresh_token"}:
                access = issuer.mint_token(sub="usr_sam_v1")
                refresh = "rt_rotated_2" if grant == "refresh_token" else "rt_initial_1"
                return httpx.Response(200, json={"access_token": access, "refresh_token": refresh})
        return httpx.Response(404, json={"detail": "not found"})

    return httpx.MockTransport(handler)


@pytest.fixture
def bff_ctx(
    test_settings: Settings,
    issuer: LocalIssuer,
    bdd_runner: SyncBddHarness,
) -> Iterator[dict[str, Any]]:
    transport = _build_mock_identity_transport(issuer)
    stack = AsyncExitStack()
    app, client = bdd_runner.run(
        stack.enter_async_context(
            open_auth_client(
                test_settings,
                issuer,
                follow_redirects=False,
                identity_http_transport=transport,
            )
        )
    )
    purged_owners: list[str] = []

    async def _record_purge(_session: object, owner_id: OwnerId) -> int:
        purged_owners.append(owner_id.value)
        return 3

    app.state.purge_handlers.append(_record_purge)
    try:
        yield {
            "app": app,
            "client": client,
            "issuer": issuer,
            "settings": test_settings,
            "purged_owners": purged_owners,
            "run": bdd_runner.run,
        }
    finally:
        bdd_runner.run(stack.aclose())


@given("an unauthenticated browser session", target_fixture="auth_ctx")
def given_unauth_session(bff_ctx: dict[str, Any]) -> dict[str, Any]:
    return bff_ctx


@when("the user requests GET /api/v1/auth/login")
def when_get_login(auth_ctx: dict[str, Any]) -> None:
    client = auth_ctx["client"]
    assert isinstance(client, httpx.AsyncClient)
    auth_ctx["login_resp"] = auth_ctx["run"](
        client.get("/api/v1/auth/login", params={"return_to": "/library"})
    )


@then(
    "the response redirects to the identity authorize endpoint with S256 PKCE "
    "and sets an HttpOnly state cookie"
)
def then_login_redirect(auth_ctx: dict[str, Any]) -> None:
    resp = auth_ctx["login_resp"]
    assert isinstance(resp, httpx.Response)
    assert resp.status_code == 302
    parsed = urlsplit(resp.headers["location"])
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
def given_started_login(bff_ctx: dict[str, Any]) -> dict[str, Any]:
    client = bff_ctx["client"]
    assert isinstance(client, httpx.AsyncClient)
    login_resp = bff_ctx["run"](client.get("/api/v1/auth/login", params={"return_to": "/library"}))
    qs = parse_qs(urlsplit(login_resp.headers["location"]).query)
    bff_ctx["oidc_state"] = qs["state"][0]
    return bff_ctx


@when("the browser follows the callback with the code and state")
def when_callback(auth_ctx: dict[str, Any]) -> None:
    client = auth_ctx["client"]
    assert isinstance(client, httpx.AsyncClient)
    auth_ctx["cb_resp"] = auth_ctx["run"](
        client.get(
            "/api/v1/auth/callback",
            params={"code": "auth_code_1", "state": str(auth_ctx["oidc_state"])},
        )
    )


@then(
    "HttpOnly access and refresh cookies and csrf_token are set "
    "and GET /api/v1/auth/me returns the owner sub"
)
def then_cookies_and_me(auth_ctx: dict[str, Any]) -> None:
    cb_resp = auth_ctx["cb_resp"]
    assert isinstance(cb_resp, httpx.Response)
    assert cb_resp.status_code == 302 and cb_resp.headers["location"] == "/library"
    client = auth_ctx["client"]
    assert isinstance(client, httpx.AsyncClient)
    assert client.cookies.get("mr_access_token")
    assert client.cookies.get("mr_refresh_token")
    assert client.cookies.get("csrf_token")
    me = auth_ctx["run"](client.get("/api/v1/auth/me"))
    assert me.status_code == 200 and me.json()["sub"] == "usr_sam_v1"


@then("POST /api/v1/auth/refresh without X-CSRF-Token returns 403")
def then_refresh_requires_csrf(auth_ctx: dict[str, Any]) -> None:
    client = auth_ctx["client"]
    assert isinstance(client, httpx.AsyncClient)
    assert auth_ctx["run"](client.post("/api/v1/auth/refresh")).status_code == 403


@then("POST /api/v1/auth/refresh with X-CSRF-Token rotates the session cookies")
def then_refresh_rotates(auth_ctx: dict[str, Any]) -> None:
    client = auth_ctx["client"]
    assert isinstance(client, httpx.AsyncClient)
    csrf = client.cookies.get("csrf_token") or ""
    resp = auth_ctx["run"](client.post("/api/v1/auth/refresh", headers={"X-CSRF-Token": csrf}))
    assert resp.status_code == 204
    assert client.cookies.get("mr_refresh_token") == "rt_rotated_2"


@given("an application with a registered owner purge handler", target_fixture="wh_ctx")
def given_webhook_app(bff_ctx: dict[str, Any]) -> dict[str, Any]:
    return bff_ctx


@when("identity-service posts a validly signed user.deleted webhook twice")
def when_post_webhook_twice(wh_ctx: dict[str, Any]) -> None:
    client = wh_ctx["client"]
    settings = wh_ctx["settings"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(settings, Settings)
    body, headers = sign_test_webhook(
        settings.identity_webhook_secret,
        "user.deleted",
        {"user_id": "usr_sam_v1"},
        event_id="evt_delete_1",
    )
    wh_ctx["first"] = wh_ctx["run"](
        client.post("/api/v1/webhooks/identity", content=body, headers=headers)
    )
    wh_ctx["second"] = wh_ctx["run"](
        client.post("/api/v1/webhooks/identity", content=body, headers=headers)
    )


@then("the first delivery runs the purge handler once and the duplicate delivery is a no-op")
def then_purge_idempotent(wh_ctx: dict[str, Any]) -> None:
    first, second = wh_ctx["first"], wh_ctx["second"]
    assert isinstance(first, httpx.Response) and isinstance(second, httpx.Response)
    assert first.status_code == 200 and first.json()["purged_rows"] == 3
    assert second.status_code == 200 and second.json()["duplicate"] is True
    assert wh_ctx["purged_owners"] == ["usr_sam_v1"]


@then("an invalid webhook signature returns 401")
def then_invalid_webhook_401(wh_ctx: dict[str, Any]) -> None:
    client = wh_ctx["client"]
    assert isinstance(client, httpx.AsyncClient)
    payload = json.dumps({"event_id": "evt_bad", "event_type": "user.deleted"}).encode("utf-8")
    resp = wh_ctx["run"](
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
    issuer: LocalIssuer,
) -> None:
    def _reject_refresh(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(401, json={"error": "invalid_grant"})

    async with open_auth_client(
        test_settings,
        issuer,
        identity_http_transport=httpx.MockTransport(_reject_refresh),
    ) as (_app, client):
        client.cookies.update(
            {"mr_access_token": "stale_acc", "mr_refresh_token": "stale_ref", "csrf_token": "ok"}
        )
        resp = await client.post("/api/v1/auth/refresh", headers={"X-CSRF-Token": "ok"})
        assert resp.status_code == 401
        assert resp.headers["content-type"].startswith("application/problem+json")
        set_cookies = resp.headers.get_list("set-cookie")
        joined = "\n".join(set_cookies)
        for cookie_name in ("mr_access_token=", "mr_refresh_token=", "csrf_token="):
            assert cookie_name in joined
        assert any("Max-Age=0" in h or "expires=" in h.lower() for h in set_cookies)


@pytest.mark.asyncio
async def test_invalid_webhook_owner_id_returns_422_validation_problem(
    test_settings: Settings,
    issuer: LocalIssuer,
) -> None:
    body, headers = sign_test_webhook(
        test_settings.identity_webhook_secret,
        "user.deleted",
        {"user_id": "bad\x00owner"},
        event_id="evt_bad_owner",
    )
    async with open_auth_client(test_settings, issuer) as (_app, client):
        resp = await client.post("/api/v1/webhooks/identity", content=body, headers=headers)
        assert resp.status_code == 422
        assert resp.json()["title"] == "Validation Error"


@pytest.mark.asyncio
async def test_auth_resume_refreshes_or_redirects_to_login(
    test_settings: Settings,
    issuer: LocalIssuer,
) -> None:
    transport = _build_mock_identity_transport(issuer)
    async with open_auth_client(
        test_settings,
        issuer,
        follow_redirects=False,
        identity_http_transport=transport,
    ) as (_app, client):
        unauth = await client.get("/api/v1/auth/resume", params={"return_to": "/library"})
        assert unauth.status_code == 302
        assert unauth.headers["location"].startswith("/api/v1/auth/login")

        client.cookies.set(
            "mr_refresh_token",
            "rt_initial_1",
            domain="testserver.local",
            path="/api/v1/auth",
        )
        resumed = await client.get("/api/v1/auth/resume", params={"return_to": "/library"})
        assert resumed.status_code == 302
        assert resumed.headers["location"] == "/library"
        assert client.cookies.get("mr_refresh_token", path="/api/v1/auth") == "rt_rotated_2"


@pytest.mark.asyncio
async def test_owner_emails_policy_rejects_non_owner_with_403(
    db_url: str,
    issuer: LocalIssuer,
) -> None:
    restricted = Settings(
        app_env="test",
        database_url=db_url,
        identity_issuer=issuer.issuer,
        identity_client_id=issuer.audience,
        identity_owner_emails="sam@example.com",
        tmdb_mode="fake",
    )
    async with open_auth_client(restricted, issuer) as (_app, client):
        sam_token = issuer.mint_token(sub="usr_sam", email="sam@example.com")
        ok = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {sam_token}"})
        assert ok.status_code == 200 and ok.json()["sub"] == "usr_sam"

        stranger_token = issuer.mint_token(sub="usr_stranger", email="stranger@example.com")
        denied = await client.get(
            "/api/v1/auth/me", headers={"Authorization": f"Bearer {stranger_token}"}
        )
        assert denied.status_code == 403
