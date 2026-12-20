"""SpecOps file-length, DDD purity, ID uniqueness, link, and secret checks."""

from __future__ import annotations

import argparse
import ast
import re
import sys
from pathlib import Path

_SOURCE_ROOTS = ("src", "tests", "scripts", "alembic", "web", "infra")
_SOURCE_EXTS = frozenset({".py", ".ts", ".tsx", ".js", ".mjs", ".css", ".html"})
_IGNORE_DIRS = frozenset(
    {"node_modules", ".cdk.out", "__pycache__", ".venv", ".git", "dist", "site", "mutants"}
)
_GENERATED_NAMES = frozenset({"schema.generated.ts"})
_ARTIFACT_GROUPS = ("adrs", "product", "backlog", "user_stories")
_ID_RE = re.compile(r"^id:\s*['\"]?([A-Za-z0-9_-]+)['\"]?\s*$", re.MULTILINE)
_MD_LINK_RE = re.compile(r"(?<!!)\[[^\]]*\]\(([^)\s]+)(?:\s+[\"'][^\"']*[\"'])?\)")
_EXTERNAL_PREFIXES = ("http://", "https://", "mailto:", "file://", "#")
_FORBIDDEN_DOMAIN_IMPORTS = frozenset(
    {"fastapi", "starlette", "sqlalchemy", "httpx", "boto3", "identity_client", "alembic"}
)
_SECRET_PATTERNS = (
    re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
    re.compile(r"AKIA[0-9A-Z]{16}"),
    re.compile(r"ghp_[A-Za-z0-9]{36}"),
)


def check_file_limits(root: Path, *, max_lines: int = 499, warn_lines: int = 400) -> list[str]:
    """Return errors for files exceeding max_lines or warn_lines."""
    errors: list[str] = []
    for folder in _SOURCE_ROOTS:
        p = root / folder
        if not p.is_dir():
            continue
        for f in sorted(p.rglob("*")):
            if (
                f.is_file()
                and f.suffix in _SOURCE_EXTS
                and f.name not in _GENERATED_NAMES
                and not any(part in _IGNORE_DIRS for part in f.parts)
            ):
                lines = len(f.read_text(encoding="utf-8").splitlines())
                if lines > max_lines:
                    errors.append(
                        f"Hard file limit (>{max_lines}): {f.relative_to(root)} ({lines} lines)"
                    )
                elif lines >= warn_lines:
                    errors.append(
                        f"Proactive limit (>={warn_lines}): {f.relative_to(root)} ({lines} lines)"
                    )
    return errors


def check_ddd_purity(root: Path) -> list[str]:
    """Ensure pure domain modules never import web, DB, HTTP, or cloud frameworks."""
    errors: list[str] = []
    candidates = list((root / "src").glob("*/domain.py"))
    owner_file = root / "src" / "core" / "owner.py"
    pkce_file = root / "src" / "core" / "pkce.py"
    for extra in (owner_file, pkce_file):
        if extra.is_file():
            candidates.append(extra)
    for mod_path in sorted(candidates):
        tree = ast.parse(mod_path.read_text(encoding="utf-8"), filename=str(mod_path))
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for alias in node.names:
                    top = alias.name.split(".", 1)[0]
                    if top in _FORBIDDEN_DOMAIN_IMPORTS:
                        errors.append(
                            f"Forbidden domain import '{top}' in {mod_path.relative_to(root)}"
                        )
            elif isinstance(node, ast.ImportFrom) and node.module:
                top = node.module.split(".", 1)[0]
                if top in _FORBIDDEN_DOMAIN_IMPORTS:
                    errors.append(
                        f"Forbidden domain import '{top}' in {mod_path.relative_to(root)}"
                    )
    return errors


def check_ids_and_priority(root: Path) -> list[str]:
    """Verify unique YAML frontmatter IDs and PRIORITY.md synchronization."""
    errors: list[str] = []
    docs_proj = root / "docs" / "project"
    for group in _ARTIFACT_GROUPS:
        gdir = docs_proj / group
        if not gdir.is_dir():
            continue
        seen: dict[str, list[Path]] = {}
        for md in sorted(gdir.rglob("*.md")):
            txt = md.read_text(encoding="utf-8")
            if txt.startswith("---"):
                parts = txt.split("---", 2)
                if len(parts) >= 3:
                    match = _ID_RE.search(parts[1])
                    if match:
                        seen.setdefault(match.group(1).strip(), []).append(md)
        for aid, paths in seen.items():
            if len(paths) > 1:
                errors.append(f"Duplicate ID {aid} in {group}: {[str(x) for x in paths]}")

    backlog = docs_proj / "backlog"
    prio_file = backlog / "PRIORITY.md"
    if prio_file.is_file():
        indexed = {
            f"TASK-{m.zfill(4)}"
            for m in re.findall(
                r"TASK-0*(\d+)", prio_file.read_text(encoding="utf-8"), re.IGNORECASE
            )
        }
        on_disk: set[str] = set()
        for sub in ("refined", "proposed", "complete"):
            sdir = backlog / sub
            if sdir.is_dir():
                for md in sorted(sdir.glob("*.md")):
                    stem = md.stem.split("-")[0]
                    if stem.isdigit():
                        on_disk.add(f"TASK-{stem.zfill(4)}")
        for missing in sorted(on_disk - indexed):
            errors.append(f"Unindexed task in PRIORITY.md: {missing}")
        for orphan in sorted(indexed - on_disk):
            errors.append(f"Missing task file for PRIORITY.md: {orphan}")
    return errors


def check_links_and_secrets(root: Path) -> list[str]:
    """Verify relative markdown links in docs/ and scan source files for secret patterns."""
    errors: list[str] = []
    docs_dir = root / "docs"
    if docs_dir.is_dir():
        for md in sorted(docs_dir.rglob("*.md")):
            in_fence = False
            for line in md.read_text(encoding="utf-8").splitlines():
                if line.strip().startswith("```"):
                    in_fence = not in_fence
                    continue
                if in_fence:
                    continue
                for target in _MD_LINK_RE.findall(line):
                    if target.startswith(_EXTERNAL_PREFIXES) or target == "visualizer/":
                        continue
                    clean = target.split("#", 1)[0]
                    if clean and not (md.parent / clean).resolve().exists():
                        errors.append(f"Broken link in {md.relative_to(root)}: {target}")

    for folder in ("src", "tests", "scripts", "alembic"):
        p = root / folder
        if not p.is_dir():
            continue
        for f in sorted(p.rglob("*.py")):
            text = f.read_text(encoding="utf-8")
            for pat in _SECRET_PATTERNS:
                if pat.search(text):
                    errors.append(f"Secret pattern matched in {f.relative_to(root)}")
    return errors


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run SpecOps repository invariants.")
    parser.add_argument("--all", action="store_true", help="Run all invariant checks.")
    parser.parse_args(argv)
    root = Path(__file__).resolve().parent.parent
    errors = [
        *check_file_limits(root),
        *check_ddd_purity(root),
        *check_ids_and_priority(root),
        *check_links_and_secrets(root),
    ]
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print("All SpecOps CI invariants passed (file limits, DDD purity, IDs, links, secrets).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
