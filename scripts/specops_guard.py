"""Mechanical SpecOps lifecycle gate & bidirectional relational graph verifier (US-0024)."""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

_PERSONA_HEADING_RE = re.compile(r"^##\s+([A-Za-z0-9_-]+)\s+[—-]")
_GHERKIN_BLOCK_RE = re.compile(r"```gherkin\s+.*?Scenario:", re.DOTALL)
_TRAILER_LINE_RE = re.compile(r"^SpecOps-Task:\s*(.+)$", re.IGNORECASE | re.MULTILINE)
_TASK_ID_RE = re.compile(r"\bTASK-?(\d+)\b", re.IGNORECASE)


def parse_frontmatter(text: str) -> dict[str, object]:
    """Parse simple YAML frontmatter key/value and list entries without external stubs."""
    if not text.startswith("---"):
        return {}
    parts = text.split("---", 2)
    if len(parts) < 3:
        return {}
    data: dict[str, object] = {}
    current_list_key: str | None = None
    for raw_line in parts[1].splitlines():
        if not raw_line.strip() or raw_line.lstrip().startswith("#"):
            continue
        stripped = raw_line.strip()
        if stripped.startswith("- ") and current_list_key is not None:
            val = stripped[2:].strip().strip("'\"")
            existing = data.setdefault(current_list_key, [])
            if isinstance(existing, list):
                existing.append(val)
            continue
        current_list_key = None
        if ":" not in raw_line:
            continue
        key, raw_val = raw_line.split(":", 1)
        key = key.strip()
        val = raw_val.strip()
        if not val:
            data[key] = []
            current_list_key = key
        elif val.startswith("[") and val.endswith("]"):
            items = [x.strip().strip("'\"") for x in val[1:-1].split(",") if x.strip()]
            data[key] = items
        else:
            data[key] = val.strip("'\"")
    return data


def _norm_id(prefix: str, raw: object) -> str:
    val = str(raw or "").strip().strip("'\"")
    if not val:
        return ""
    m = re.match(rf"^(?:{prefix}-?)?(\d+)$", val, re.IGNORECASE)
    return f"{prefix}-{m.group(1).zfill(4)}" if m else val.upper()


def _as_list(raw: object) -> list[str]:
    if isinstance(raw, list):
        return [str(x).strip() for x in raw if str(x).strip()]
    if isinstance(raw, str) and raw.strip():
        return [raw.strip()]
    return []


def _load_personas(docs_proj: Path) -> set[str]:
    personas_file = docs_proj / "user_stories" / "PERSONAS.md"
    if not personas_file.is_file():
        return set()
    return {
        m.group(1).strip()
        for line in personas_file.read_text(encoding="utf-8").splitlines()
        for m in [_PERSONA_HEADING_RE.match(line)]
        if m
    }


def check_specops_graph(root: Path) -> list[str]:
    """Verify PRD -> User Story -> Backlog Task -> ADR -> Persona -> Gherkin completeness."""
    errors: list[str] = []
    docs_proj = root / "docs" / "project"
    if not docs_proj.is_dir():
        return errors

    personas = _load_personas(docs_proj)
    adrs = {
        _norm_id("ADR", parse_frontmatter(md.read_text(encoding="utf-8")).get("id"))
        for md in (docs_proj / "adrs" / "accepted").glob("adr-*.md")
    }
    adr_registry = docs_proj / "adrs" / "REGISTRY.md"
    if adr_registry.is_file():
        adrs.update(re.findall(r"ADR-\d{4}", adr_registry.read_text(encoding="utf-8")))
    prd_files = sorted((docs_proj / "product" / "accepted").glob("prd-*.md"))
    prds = {
        _norm_id("PRD", parse_frontmatter(md.read_text(encoding="utf-8")).get("id")): md
        for md in prd_files
    }
    prd_texts = {pid: md.read_text(encoding="utf-8") for pid, md in prds.items()}

    story_files = sorted((docs_proj / "user_stories" / "accepted").glob("us-*.md"))
    stories: dict[str, Path] = {}
    for md in story_files:
        text = md.read_text(encoding="utf-8")
        fm = parse_frontmatter(text)
        sid = _norm_id("US", fm.get("id"))
        if not sid:
            errors.append(f"Story missing frontmatter id: {md.relative_to(root)}")
            continue
        stories[sid] = md
        persona = str(fm.get("persona", "")).strip()
        if personas and persona not in personas:
            errors.append(f"{sid}: unregistered persona '{persona}' in {md.name}")
        gov_prd = _norm_id("PRD", fm.get("governing_prd"))
        if gov_prd not in prds:
            errors.append(f"{sid}: missing governing_prd '{gov_prd}' in {md.name}")
        elif md.name not in prd_texts[gov_prd]:
            errors.append(f"{sid}: not linked in governing PRD {prds[gov_prd].name}")
        if not _GHERKIN_BLOCK_RE.search(text):
            errors.append(f"{sid}: missing executable ```gherkin Scenario in {md.name}")

    stories_cited_by_tasks: set[str] = set()
    tasks_linked_in_prds: set[str] = set()
    for pid, text in prd_texts.items():
        if "us-" not in text:
            errors.append(f"{pid}: must link at least one accepted user story")
        if "/backlog/" not in text:
            errors.append(f"{pid}: must link at least one backlog task")
        for m in re.findall(r"TASK-\d{4}", text):
            tasks_linked_in_prds.add(m)

    for bucket, expected_status in (("refined", "Refined"), ("complete", "Complete")):
        for md in sorted((docs_proj / "backlog" / bucket).glob("*.md")):
            fm = parse_frontmatter(md.read_text(encoding="utf-8"))
            tid = _norm_id("TASK", fm.get("id"))
            if str(fm.get("status", "")).strip() != expected_status:
                errors.append(
                    f"{tid or md.name}: expected status '{expected_status}' in {bucket}/"
                )
            persona = str(fm.get("persona", "")).strip()
            if personas and persona not in personas:
                errors.append(f"{tid or md.name}: unregistered persona '{persona}'")
            for aid in _as_list(fm.get("governing_adrs")):
                if _norm_id("ADR", aid) not in adrs:
                    errors.append(f"{tid or md.name}: unknown ADR '{aid}'")
            for pid in _as_list(fm.get("governing_prds")):
                if _norm_id("PRD", pid) not in prds:
                    errors.append(f"{tid or md.name}: unknown PRD '{pid}'")
            gov_stories = [_norm_id("US", s) for s in _as_list(fm.get("governing_stories"))]
            if not gov_stories:
                errors.append(f"{tid or md.name}: must cite at least one governing_stories entry")
            for sid in gov_stories:
                stories_cited_by_tasks.add(sid)
                if sid not in stories:
                    errors.append(f"{tid or md.name}: unknown story '{sid}'")
            if bucket == "complete" and not any(
                str(p).startswith("#") for p in _as_list(fm.get("prs"))
            ):
                errors.append(f"{tid or md.name}: complete task must record prs: ['#N']")

    for md in sorted((docs_proj / "backlog" / "proposed").glob("*.md")):
        fm = parse_frontmatter(md.read_text(encoding="utf-8"))
        for sid in _as_list(fm.get("governing_stories")):
            stories_cited_by_tasks.add(_norm_id("US", sid))

    for orphan_sid in sorted(set(stories) - stories_cited_by_tasks):
        errors.append(f"Orphan user story {orphan_sid}: not cited by any backlog task")
    return errors


def _task_status_map(root: Path) -> dict[str, str]:
    statuses: dict[str, str] = {}
    backlog = root / "docs" / "project" / "backlog"
    for bucket, label in (
        ("refined", "Refined"),
        ("complete", "Complete"),
        ("proposed", "Proposed"),
    ):
        bdir = backlog / bucket
        if not bdir.is_dir():
            continue
        for md in sorted(bdir.glob("*.md")):
            fm = parse_frontmatter(md.read_text(encoding="utf-8"))
            tid = _norm_id("TASK", fm.get("id"))
            if tid:
                statuses[tid] = label
    return statuses


def extract_specops_tasks(commit_messages: list[str]) -> list[str]:
    """Extract normalized TASK-XXXX IDs from SpecOps-Task trailers."""
    found: list[str] = []
    for msg in commit_messages:
        for line in _TRAILER_LINE_RE.findall(msg):
            for num in _TASK_ID_RE.findall(line):
                tid = f"TASK-{num.zfill(4)}"
                if tid not in found:
                    found.append(tid)
    return found


def evaluate_active_task_gate(
    root: Path, *, changed_files: list[str], commit_messages: list[str]
) -> list[str]:
    """Enforce SpecOps-Task trailer pointing to an active Refined task on non-docs changes."""
    cleaned = [f.strip().replace("\\", "/") for f in changed_files if f.strip()]
    if not cleaned or all(f.startswith("docs/") for f in cleaned):
        return []

    cited = extract_specops_tasks(commit_messages)
    if not cited:
        return [
            "SpecOps Lifecycle Violation: Non-docs changes require a 'SpecOps-Task: TASK-XXXX' "
            "commit trailer referencing an active task in docs/project/backlog/refined/."
        ]

    statuses = _task_status_map(root)
    errors: list[str] = []
    for tid in cited:
        state = statuses.get(tid, "Missing")
        if state != "Refined":
            errors.append(
                f"SpecOps Lifecycle Violation: {tid} has status '{state}' (expected 'Refined' in "
                "docs/project/backlog/refined/). Create/curate a Refined task before coding."
            )
    return errors


def _git_lines(root: Path, args: list[str]) -> list[str]:
    res = subprocess.run(["git", *args], cwd=root, check=True, capture_output=True, text=True)
    return [line for line in res.stdout.splitlines() if line.strip()]


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Enforce SpecOps graph and active-task lifecycle.")
    parser.add_argument("--check-graph", action="store_true")
    parser.add_argument("--verify-commit-msg", type=Path, default=None)
    parser.add_argument("--verify-pr", action="store_true")
    parser.add_argument("--base-ref", default="origin/main")
    args = parser.parse_args(argv)

    root = Path(__file__).resolve().parent.parent
    errors: list[str] = []
    if args.check_graph:
        errors.extend(check_specops_graph(root))
    if args.verify_commit_msg is not None:
        staged = _git_lines(root, ["diff", "--cached", "--name-only"])
        msg = args.verify_commit_msg.read_text(encoding="utf-8")
        errors.extend(evaluate_active_task_gate(root, changed_files=staged, commit_messages=[msg]))
    if args.verify_pr:
        changed = _git_lines(root, ["diff", "--name-only", f"{args.base_ref}...HEAD"])
        raw_log = subprocess.run(
            ["git", "log", "--format=%B%n---COMMIT-SEP---", f"{args.base_ref}..HEAD"],
            cwd=root,
            check=True,
            capture_output=True,
            text=True,
        ).stdout
        msgs = [m for m in raw_log.split("---COMMIT-SEP---") if m.strip()]
        errors.extend(evaluate_active_task_gate(root, changed_files=changed, commit_messages=msgs))

    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print("SpecOps lifecycle & graph guardrails passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
