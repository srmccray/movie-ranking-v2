"""BDD frontdoor tests for foundation readiness and local DX (US-0008, US-0009)."""

from __future__ import annotations

import asyncio
import json
from io import StringIO
from unittest.mock import patch

import httpx
from pytest_bdd import given, scenarios, then, when

from scripts.dev import DEFAULT_API_PORT, DEFAULT_IDENTITY_PORT, DEFAULT_WEB_PORT
from scripts.dev import main as dev_main

scenarios("features/foundation_dx.feature")


@given("the application is running with a migrated database", target_fixture="ctx")
def given_app_running(client: httpx.AsyncClient) -> dict[str, object]:
    return {"client": client}


@when("a client requests GET /healthz with check_db=true")
def when_request_healthz(ctx: dict[str, object]) -> None:
    client = ctx["client"]
    assert isinstance(client, httpx.AsyncClient)
    ctx["response"] = asyncio.get_event_loop().run_until_complete(
        client.get("/healthz", params={"check_db": "true"})
    )


@then("the response status is 200 and includes an X-Request-ID header")
def then_healthz_ok(ctx: dict[str, object]) -> None:
    resp = ctx["response"]
    assert isinstance(resp, httpx.Response)
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"
    assert resp.json()["db_checked"] is True
    assert resp.headers.get("X-Request-ID")


@given("the local developer CLI is invoked", target_fixture="cli_ctx")
def given_cli_invoked() -> dict[str, object]:
    return {}


@when("scripts/dev.py doctor --json runs")
def when_doctor_runs(cli_ctx: dict[str, object]) -> None:
    buf = StringIO()
    with patch("sys.stdout", buf):
        exit_code = dev_main(["doctor", "--json"])
    cli_ctx["exit_code"] = exit_code
    cli_ctx["report"] = json.loads(buf.getvalue())


@then("the JSON report reports ok=true and non-conflicting default ports")
def then_doctor_ok(cli_ctx: dict[str, object]) -> None:
    assert cli_ctx["exit_code"] == 0
    report = cli_ctx["report"]
    assert isinstance(report, dict)
    assert report["ok"] is True
    assert len({DEFAULT_API_PORT, DEFAULT_WEB_PORT, DEFAULT_IDENTITY_PORT}) == 3
