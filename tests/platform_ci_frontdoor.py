"""Run the dev-only ``platform-ci`` CLI frontdoor in-process (TASK-0115).

Repo tests call ``platform-ci`` only through its CLI entry point, never through
``platform_ci.*`` helper modules, whose layout is platform-ci's private concern.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest
from platform_ci.cli.main import main

ROOT = Path(__file__).resolve().parent.parent


def run_cli(args: list[str]) -> int:
    """Invoke ``platform-ci <args>`` and return its exit code."""
    return main(args)


def run_cli_json(args: list[str], capsys: pytest.CaptureFixture[str]) -> tuple[int, dict[str, Any]]:
    """Invoke ``platform-ci <args> --json`` and parse its report."""
    capsys.readouterr()
    rc = main([*args, "--json"])
    return rc, json.loads(capsys.readouterr().out)
