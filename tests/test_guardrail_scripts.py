"""Tests for supply-chain invariants, Lambda container smoke, HTTP smoke, and docs."""

from __future__ import annotations

import json
import subprocess
from pathlib import Path

import httpx

from scripts.build_docs import build_static_site
from scripts.lambda_smoke import verify_lambda_handler
from scripts.smoke_check import run_smoke_checks
from scripts.supply_chain_invariants import (
    find_supply_chain_violations,
    is_digest_pinned_image,
    is_exact_npm_version,
    is_sha_pinned_action,
)
from scripts.verify_branch_protection import (
    build_protection_payload,
    evaluate_branch_protection,
)
from scripts.verify_branch_protection import (
    main as bp_main,
)


def test_supply_chain_helpers_and_repo_compliance() -> None:
    assert is_sha_pinned_action("actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1")
    assert not is_sha_pinned_action("actions/checkout@v4")
    assert is_digest_pinned_image(
        "postgres:16@sha256:ecbbbb0453093dc78b6b392958709fe7a7c631c1e860f0123ef4938c2c5246ea"
    )
    assert not is_digest_pinned_image("postgres:16-alpine")
    assert is_exact_npm_version("18.3.1")
    assert not is_exact_npm_version("^18.3.1")
    assert find_supply_chain_violations(Path(__file__).resolve().parent.parent) == []


def test_lambda_smoke_verify_offline_handler() -> None:
    assert verify_lambda_handler() == {"/healthz": 200}


def test_smoke_check_against_mock_transport() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/healthz":
            return httpx.Response(200, json={"status": "ok", "db_checked": True})
        if request.url.path == "/":
            return httpx.Response(200, text="<!doctype html><html><body>OK</body></html>")
        return httpx.Response(404)

    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        results = run_smoke_checks(
            "https://movies-2.stephenmccray.com", retries=1, retry_delay=0.0, client=client
        )
    assert all(r.ok for r in results)


def test_branch_protection_payload_and_cli_evaluation() -> None:
    payload = build_protection_payload(["SpecOps Invariant & Health Check"])
    assert payload["required_status_checks"]["strict"] is True
    assert payload["enforce_admins"] is True
    assert payload["required_pull_request_reviews"] is None

    report = evaluate_branch_protection(payload, ["SpecOps Invariant & Health Check"])
    assert report.compliant is True

    rc = bp_main(
        ["--check"],
        gh_runner=lambda *_a, **_kw: subprocess.CompletedProcess(
            ["gh"], 0, stdout=json.dumps(payload), stderr=""
        ),
    )
    assert rc == 0


def test_build_static_site(tmp_path: Path) -> None:
    count = build_static_site(tmp_path / "site", base_url="/movie-ranking-v2/")
    assert count >= 1
    assert (tmp_path / "site" / "index.html").is_file()
    assert (tmp_path / "site" / "openapi.json").is_file()
