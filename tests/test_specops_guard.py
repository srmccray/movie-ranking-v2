"""BDD frontdoor tests for the mechanical SpecOps lifecycle gate (US-0024).

The commit-msg gate is exercised through ``platform-ci specops-guard
--verify-commit-msg`` against a temporary git workspace with staged changes,
exactly as the installed ``commit-msg`` hook runs it.
"""

from __future__ import annotations

import os
import subprocess
from pathlib import Path

import pytest
from pytest_bdd import given, scenarios, then, when

from tests.platform_ci_frontdoor import run_cli

scenarios("features/specops_guardrails.feature")


@pytest.fixture(autouse=True)
def _isolate_from_host_git(monkeypatch: pytest.MonkeyPatch) -> None:
    """Drop inherited GIT_* (set when pytest runs inside a git hook) for the in-process CLI."""
    for key in [k for k in os.environ if k.startswith("GIT_")]:
        monkeypatch.delenv(key)


def _git(repo: Path, *args: str) -> None:
    # Drop inherited GIT_* so a hook-driven test run never touches the host repository.
    env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
    subprocess.run(
        ["git", "-c", "user.name=t", "-c", "user.email=t@example.invalid", "-C", str(repo), *args],
        check=True,
        capture_output=True,
        env=env,
    )


def _write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def _write_task(backlog: Path, folder: str, tid: str, status: str) -> None:
    _write(
        backlog / folder / f"{tid}-task.md",
        f"---\nid: '{tid}'\ntitle: 'Task {tid}'\nstatus: {status}\n---\n",
    )


def _verify(
    ws: Path, staged: dict[str, str], message: str, capsys: pytest.CaptureFixture[str]
) -> int:
    """Stage ``staged``, verify ``message`` with the commit-msg gate, then reset."""
    for rel, text in staged.items():
        _write(ws / rel, text)
    _git(ws, "add", "-A")
    msg = ws / ".git" / "COMMIT_EDITMSG"
    msg.write_text(message, encoding="utf-8")
    rc = run_cli(["specops-guard", "--repo-root", str(ws), "--verify-commit-msg", str(msg)])
    capsys.readouterr()
    _git(ws, "reset", "-q", "--hard", "HEAD")
    return rc


@given(
    "a SpecOps workspace with TASK-0018 Complete, TASK-0002 Proposed, and TASK-0019 Refined",
    target_fixture="specops_ws",
)
def _seed_ws(tmp_path: Path) -> Path:
    ws = tmp_path / "ws"
    backlog = ws / "docs" / "project" / "backlog"
    _write_task(backlog, "complete", "0018", "Complete")
    _write_task(backlog, "proposed", "0002", "Proposed")
    _write_task(backlog, "refined", "0019", "Refined")
    _git(tmp_path, "init", "-q", "-b", "main", str(ws))
    _git(ws, "add", "-A")
    _git(ws, "commit", "-q", "--no-verify", "-m", "base")
    return ws


@when(
    "evaluating non-docs changes without a trailer or citing Complete or Proposed tasks",
    target_fixture="guard_results",
)
def _eval_invalid(specops_ws: Path, capsys: pytest.CaptureFixture[str]) -> dict[str, int]:
    return {
        "missing": _verify(specops_ws, {"src/app.py": "x = 1\n"}, "feat: quick fix", capsys),
        "complete": _verify(
            specops_ws, {"src/app.py": "x = 2\n"}, "feat: reuse\n\nSpecOps-Task: TASK-0018", capsys
        ),
        "proposed": _verify(
            specops_ws,
            {"web/src/App.tsx": "export {};\n"},
            "feat: unrefined\n\nSpecOps-Task: TASK-0002",
            capsys,
        ),
    }


@then("the active-task gate returns lifecycle violations")
def _assert_rejected(guard_results: dict[str, int]) -> None:
    assert guard_results == {"missing": 1, "complete": 1, "proposed": 1}


@when(
    "evaluating non-docs changes citing TASK-0019 or docs-only curation changes",
    target_fixture="valid_results",
)
def _eval_valid(specops_ws: Path, capsys: pytest.CaptureFixture[str]) -> dict[str, int]:
    return {
        "refined": _verify(
            specops_ws,
            {"scripts/guard.py": "x = 1\n"},
            "feat: guard\n\nSpecOps-Task: TASK-0019",
            capsys,
        ),
        "docs_only": _verify(
            specops_ws,
            {"docs/project/backlog/PRIORITY.md": "# Priority\n"},
            "docs(specops): update backlog",
            capsys,
        ),
    }


@then("the active-task gate returns zero violations")
def _assert_valid(valid_results: dict[str, int]) -> None:
    assert valid_results == {"refined": 0, "docs_only": 0}
