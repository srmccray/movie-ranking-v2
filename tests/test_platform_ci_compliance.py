"""This repository passes the shared platform-ci gates, checked through the CLI frontdoor."""

from __future__ import annotations

from pathlib import Path

import pytest

from tests.platform_ci_frontdoor import ROOT, run_cli, run_cli_json

REPO = ["--repo-root", str(ROOT)]


@pytest.mark.parametrize(
    "gate",
    [
        ["invariants", "--all", *REPO],
        ["supply-chain", *REPO],
        ["specops-guard", "--check-graph", *REPO],
    ],
    ids=["invariants", "supply-chain", "specops-graph"],
)
def test_repo_passes_platform_ci_gate(gate: list[str], capsys: pytest.CaptureFixture[str]) -> None:
    rc, report = run_cli_json(gate, capsys)
    assert rc == 0, report


def test_lambda_handler_serves_healthz_offline(capsys: pytest.CaptureFixture[str]) -> None:
    rc, report = run_cli_json(
        ["lambda-smoke", "--handler-module", "lambda_handler:handler", "--default-test-env"], capsys
    )
    assert rc == 0, report
    assert "/healthz" in str(report)


def test_repo_docs_build_into_diataxis_site_with_openapi(tmp_path: Path) -> None:
    site = tmp_path / "site"
    rc = run_cli(
        [
            "build-docs",
            "--docs-dir",
            str(ROOT / "docs"),
            "--out",
            str(site),
            "--base-url",
            "/movie-ranking-v2/",
            "--site-title",
            "Movie Ranking v2",
            "--openapi-file",
            str(ROOT / "web" / "openapi.json"),
        ]
    )
    assert rc == 0
    index_html = (site / "index.html").read_text(encoding="utf-8")
    for expected in (
        "Tutorials",
        "How-To",
        "Reference",
        "Explanation",
        "/movie-ranking-v2/tutorials/01-getting-started.html",
        "/movie-ranking-v2/reference/api-endpoints.html",
    ):
        assert expected in index_html
    assert (site / "openapi.json").is_file()
