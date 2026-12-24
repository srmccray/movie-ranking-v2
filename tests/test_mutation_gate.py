"""Unit and Hypothesis property tests for scripts/check_mutation_score.py."""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from hypothesis import given
from hypothesis import strategies as st
from platform_ci.cli.main import main
from platform_ci.specops_guard import (
    compute_mutation_score,
    evaluate_mutation_gate,
    parse_mutmut_results_text,
)


def test_parse_mutmut_results_text_and_gate_threshold() -> None:
    sample = "\n".join(
        [
            "core.owner.x_1: killed",
            "core.owner.x_2: killed",
            "core.owner.x_3: timeout",
            "core.owner.x_4: killed",
            "core.owner.x_5: survived",
            "core.owner.x_6: suspicious",
        ]
    )
    counts = parse_mutmut_results_text(sample)
    assert (
        counts["killed"],
        counts["survived"],
        counts["timeout"],
        counts["suspicious"],
    ) == (3, 1, 1, 1)
    report = evaluate_mutation_gate(
        killed=counts["killed"],
        survived=counts["survived"],
        timeout=counts["timeout"],
        suspicious=counts["suspicious"],
        min_score=80.0,
    )
    assert report.total_scored == 6
    assert round(report.score, 2) == 66.67
    assert report.passed is False


def test_parse_summary_format_and_cli_flags(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    assert parse_mutmut_results_text("killed: 8\nsurvived: 1\ntimeout: 1\nsuspicious: 0\n") == {
        "killed": 8,
        "survived": 1,
        "timeout": 1,
        "suspicious": 0,
    }
    res_file = tmp_path / "mutmut.txt"
    res_file.write_text("core.owner.x_1: killed\ncore.owner.x_2: killed\n", encoding="utf-8")
    assert (
        main(["mutation-gate", "--results-file", str(res_file), "--min-score", "80", "--json"]) == 0
    )
    payload = json.loads(capsys.readouterr().out)
    assert payload["passed"] is True and payload["score"] == 100.0

    empty_file = tmp_path / "empty.txt"
    empty_file.write_text("core.owner.x_1: skipped\n", encoding="utf-8")
    assert (
        main(
            [
                "mutation-gate",
                "--results-file",
                str(empty_file),
                "--require-mutants",
                "--json",
            ]
        )
        == 1
    )
    err_payload = json.loads(capsys.readouterr().out)
    assert err_payload["passed"] is False and err_payload["total_scored"] == 0


@given(
    killed=st.integers(min_value=0, max_value=500),
    survived=st.integers(min_value=0, max_value=500),
    timeout=st.integers(min_value=0, max_value=100),
    suspicious=st.integers(min_value=0, max_value=100),
)
def test_mutation_score_properties(
    killed: int, survived: int, timeout: int, suspicious: int
) -> None:
    score = compute_mutation_score(
        killed=killed, survived=survived, timeout=timeout, suspicious=suspicious
    )
    assert 0.0 <= score <= 100.0
    if killed + timeout > 0 and suspicious > 0:
        without_susp = compute_mutation_score(
            killed=killed, survived=survived, timeout=timeout, suspicious=0
        )
        assert score <= without_susp
