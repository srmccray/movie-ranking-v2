"""Unit tests for scripts/check_mutation_score.py."""

from __future__ import annotations

from scripts.check_mutation_score import evaluate_mutation_gate, parse_mutmut_results_text


def test_parse_mutmut_results_text_and_gate_threshold() -> None:
    sample = "\n".join(
        [
            "core.owner.x_1: killed",
            "core.owner.x_2: killed",
            "core.owner.x_3: timeout",
            "core.owner.x_4: killed",
            "core.owner.x_5: survived",
        ]
    )
    killed, survived, timeout, suspicious = parse_mutmut_results_text(sample)
    assert (killed, survived, timeout, suspicious) == (3, 1, 1, 0)
    report = evaluate_mutation_gate(
        killed=killed, survived=survived, timeout=timeout, min_score=80.0
    )
    assert report.score_pct == 80.0
    assert report.passed is True
