"""BDD and unit tests for mechanical SpecOps lifecycle & graph enforcement (US-0024)."""

from __future__ import annotations

from pathlib import Path

from platform_ci.core import Finding
from platform_ci.specops_guard import check_specops_graph, evaluate_active_task_gate
from pytest_bdd import given, scenarios, then, when

scenarios("features/specops_guardrails.feature")


def _write_task(path: Path, tid: str, status: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        f"---\nid: '{tid}'\ntitle: 'Task {tid}'\nstatus: {status}\n---\n",
        encoding="utf-8",
    )


@given(
    "a SpecOps workspace with TASK-0018 Complete, TASK-0002 Proposed, and TASK-0019 Refined",
    target_fixture="specops_ws",
)
def _seed_ws(tmp_path: Path) -> Path:
    backlog = tmp_path / "docs" / "project" / "backlog"
    _write_task(backlog / "complete" / "0018-done.md", "0018", "Complete")
    _write_task(backlog / "proposed" / "0002-prop.md", "0002", "Proposed")
    _write_task(backlog / "refined" / "0019-active.md", "0019", "Refined")
    return tmp_path


@when(
    "evaluating non-docs changes without a trailer or citing Complete or Proposed tasks",
    target_fixture="guard_results",
)
def _eval_invalid(specops_ws: Path) -> dict[str, list[Finding]]:
    return {
        "missing": evaluate_active_task_gate(
            specops_ws, changed_files=["src/app.py"], commit_messages=["feat: quick fix"]
        ),
        "complete": evaluate_active_task_gate(
            specops_ws,
            changed_files=["src/app.py"],
            commit_messages=["feat: reuse\n\nSpecOps-Task: TASK-0018"],
        ),
        "proposed": evaluate_active_task_gate(
            specops_ws,
            changed_files=["web/src/App.tsx"],
            commit_messages=["feat: unrefined\n\nSpecOps-Task: TASK-0002"],
        ),
    }


@then("the active-task gate returns lifecycle violations")
def _assert_rejected(guard_results: dict[str, list[Finding]]) -> None:
    assert guard_results["missing"]
    assert "active Refined task" in guard_results["complete"][0].message
    assert "active Refined task" in guard_results["proposed"][0].message


@when(
    "evaluating non-docs changes citing TASK-0019 or docs-only curation changes",
    target_fixture="valid_results",
)
def _eval_valid(specops_ws: Path) -> dict[str, list[Finding]]:
    return {
        "refined": evaluate_active_task_gate(
            specops_ws,
            changed_files=["scripts/specops_guard.py"],
            commit_messages=["feat: guard\n\nSpecOps-Task: TASK-0019"],
        ),
        "docs_only": evaluate_active_task_gate(
            specops_ws,
            changed_files=["docs/project/backlog/PRIORITY.md"],
            commit_messages=["docs(specops): update backlog"],
        ),
    }


@then("the active-task gate returns zero violations")
def _assert_valid(valid_results: dict[str, list[str]]) -> None:
    assert valid_results["refined"] == []
    assert valid_results["docs_only"] == []


def test_repo_specops_graph_has_zero_violations() -> None:
    root = Path(__file__).resolve().parent.parent
    assert check_specops_graph(root) == []
