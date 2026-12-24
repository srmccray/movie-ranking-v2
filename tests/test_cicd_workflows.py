"""BDD and structural tests for CI/CD path gating and canary cost control (US-0040)."""

from __future__ import annotations

from pathlib import Path

from platform_ci.scaffold import run_smoke_checks
from platform_ci.supply_chain import run_supply_chain_checks
from pytest_bdd import given, scenarios, then, when

scenarios("features/cicd_pipeline.feature")

_ROOT = Path(__file__).resolve().parent.parent


@given("the GitHub Actions workflow definitions in .github/workflows", target_fixture="workflows")
def _load_workflows() -> dict[str, str]:
    wf_dir = _ROOT / ".github" / "workflows"
    return {
        "ci": (wf_dir / "ci.yml").read_text(encoding="utf-8"),
        "deploy": (wf_dir / "deploy.yml").read_text(encoding="utf-8"),
        "canary": (wf_dir / "canary.yml").read_text(encoding="utf-8"),
    }


@when(
    "checking trigger-level path filters and required status gates for docs-only changes",
    target_fixture="docs_gate_state",
)
def _inspect_docs_gating(workflows: dict[str, str]) -> dict[str, object]:
    return {
        "deploy": workflows["deploy"],
        "ci": workflows["ci"],
        "supply_chain_errors": list(run_supply_chain_checks(_ROOT).findings),
    }


@then("deploy.yml skips docs-only changes and ci.yml keeps the required gate with fast paths")
def _assert_docs_gating(docs_gate_state: dict[str, object]) -> None:
    deploy = str(docs_gate_state["deploy"])
    ci = str(docs_gate_state["ci"])
    assert docs_gate_state["supply_chain_errors"] == []
    assert "paths:" in deploy
    assert "'docs/**'" not in deploy
    assert "reusable-deploy-serverless.yml@" in deploy
    assert "name: SpecOps Invariant & Health Check" in ci
    assert "dorny/paths-filter@" in ci
    assert "'ruff.toml'" in ci
    assert "ruff format --check" in ci
    assert "srmccray/platform-ci/actions/setup-toolchain@" in ci
    assert "srmccray/platform-ci/actions/verify-cdk@" in ci
    assert "srmccray/platform-ci/actions/verify-lambda-container@" in ci
    assert "platform-ci specops-guard --verify-pr" in ci


@given(
    "the CI, deploy, and canary workflows along with the smoke_check client",
    target_fixture="perf_inputs",
)
def _load_perf_inputs() -> dict[str, object]:
    wf_dir = _ROOT / ".github" / "workflows"
    seen_urls: list[str] = []

    def fetcher(url: str, _timeout: float) -> tuple[int, dict[str, str], str]:
        seen_urls.append(url)
        if "/healthz" in url:
            return 200, {"content-type": "application/json"}, '{"status":"ok","db_checked":false}'
        return 200, {"content-type": "text/html"}, "<!doctype html><html><body>OK</body></html>"

    ok, smoke_results = run_smoke_checks(
        "https://movies.stephenmccray.com",
        retries=1,
        retry_delay=0.0,
        check_db=False,
        fetcher=fetcher,
    )
    assert ok is True

    return {
        "ci": (wf_dir / "ci.yml").read_text(encoding="utf-8"),
        "deploy": (wf_dir / "deploy.yml").read_text(encoding="utf-8"),
        "canary": (wf_dir / "canary.yml").read_text(encoding="utf-8"),
        "deploy_pages": (wf_dir / "deploy-pages.yml").read_text(encoding="utf-8"),
        "mutation": (wf_dir / "mutation.yml").read_text(encoding="utf-8"),
        "dependency_audit": (wf_dir / "dependency-audit.yml").read_text(encoding="utf-8"),
        "seen_urls": seen_urls,
        "smoke_results": smoke_results,
    }


@when(
    "inspecting container runners, caching, concurrency, and hourly canary probes without check_db",
    target_fixture="perf_state",
)
def _collect_perf_state(perf_inputs: dict[str, object]) -> dict[str, object]:
    return perf_inputs


@then("ci.yml and deploy.yml use native ARM64 caching and canary.yml skips hourly Neon wakeups")
def _assert_perf_state(perf_state: dict[str, object]) -> None:
    ci = str(perf_state["ci"])
    deploy = str(perf_state["deploy"])
    canary = str(perf_state["canary"])
    assert "ubuntu-24.04-arm" in ci
    assert "ubuntu-24.04-arm" in deploy
    assert "setup-qemu-action" not in ci
    assert "setup-qemu-action" not in deploy
    assert "actions/cache@" in ci
    assert "~/.cache/ms-playwright" in ci
    assert 'cache: "npm"' in ci
    assert "cancel-in-progress:" in ci
    assert "reusable-canary.yml@" in canary
    assert 'check-db-mode: "daily-hour"' in canary
    assert "reusable-deploy-pages.yml@" in str(perf_state["deploy_pages"])
    assert "reusable-mutation.yml@" in str(perf_state["mutation"])
    assert "reusable-dependency-audit.yml@" in str(perf_state["dependency_audit"])
    seen_urls = perf_state["seen_urls"]
    assert isinstance(seen_urls, list)
    assert "https://movies.stephenmccray.com/healthz" in seen_urls
    assert all("check_db=true" not in u for u in seen_urls)
