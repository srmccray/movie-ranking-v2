"""SpecOps file limits, DDD purity, DAG, IDs, registries, links, and supply-chain checks."""

from __future__ import annotations

import argparse
import ast
import re
import sys
import tomllib
from pathlib import Path

_REPO_ROOT_STR = str(Path(__file__).resolve().parent.parent)
if _REPO_ROOT_STR not in sys.path:
    sys.path.insert(0, _REPO_ROOT_STR)

from scripts.export_openapi import render_openapi_json  # noqa: E402
from scripts.specops_guard import check_specops_graph, parse_frontmatter  # noqa: E402
from scripts.supply_chain_invariants import find_supply_chain_violations  # noqa: E402

_SOURCE_ROOTS = ("src", "tests", "scripts", "alembic", "web", "infra")
_SOURCE_EXTS = frozenset({".py", ".ts", ".tsx", ".js", ".mjs", ".css", ".html"})
_SECRET_SCAN_EXTS = _SOURCE_EXTS | frozenset({".json", ".yml", ".yaml", ".toml"})
_SECRET_IGNORE_NAMES = frozenset({"package-lock.json", "uv.lock"})
_IGNORE_DIRS = frozenset(
    {"node_modules", ".cdk.out", "__pycache__", ".venv", ".git", "dist", "site", "mutants"}
)
_GENERATED_NAMES = frozenset({"schema.generated.ts"})
_ARTIFACT_GROUPS = ("adrs", "product", "backlog", "user_stories")
_FILENAME_NUM_RE = re.compile(r"^(adr|prd|us)-(\d{4})-", re.IGNORECASE)
_MD_LINK_RE = re.compile(r"(?<!!)\[[^\]]*\]\(([^)\s]+)(?:\s+[\"'][^\"']*[\"'])?\)")
_EXTERNAL_PREFIXES = ("http://", "https://", "mailto:", "file://", "#")
_FORBIDDEN_DOMAIN_IMPORTS = frozenset(
    {"fastapi", "starlette", "sqlalchemy", "httpx", "boto3", "identity_client", "alembic"}
)
_BC_NAMES = frozenset({"core", "composition", "catalog", "library", "analytics", "imports"})
_SECRET_PATTERNS = (
    re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
    re.compile(r"AKIA[0-9A-Z]{16}"),
    re.compile(r"ghp_[A-Za-z0-9]{36}"),
)
_CSS_COMMENT_RE = re.compile(r"/\*.*?\*/", re.DOTALL)
_CSS_DEF_RE = re.compile(r"(--[A-Za-z0-9_-]+)\s*:")
_CSS_VAR_RE = re.compile(r"var\(\s*(--[A-Za-z0-9_-]+)")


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


def _load_mutmut_domain_modules(root: Path) -> list[Path]:
    pyproject = root / "pyproject.toml"
    if not pyproject.is_file():
        return list((root / "src").glob("*/domain.py"))
    data = tomllib.loads(pyproject.read_text(encoding="utf-8"))
    raw_list = data.get("tool", {}).get("mutmut", {}).get("only_mutate", [])
    return [root / str(rel) for rel in raw_list]


def check_ddd_purity(root: Path) -> list[str]:
    """Ensure pure domain modules (synced with [tool.mutmut] only_mutate) import zero infra."""
    errors: list[str] = []
    candidates = _load_mutmut_domain_modules(root)
    candidate_set = {p.resolve() for p in candidates}
    for dom in sorted((root / "src").glob("*/domain.py")):
        if (root / "pyproject.toml").is_file() and dom.resolve() not in candidate_set:
            errors.append(
                f"Domain module {dom.relative_to(root)} missing from [tool.mutmut] only_mutate"
            )
    for mod_path in sorted(candidates, key=lambda p: p.as_posix()):
        if not mod_path.is_file():
            errors.append(f"Missing domain module in only_mutate: {mod_path.relative_to(root)}")
            continue
        tree = ast.parse(mod_path.read_text(encoding="utf-8"), filename=str(mod_path))
        for node in ast.walk(tree):
            tops: list[str] = []
            if isinstance(node, ast.Import):
                tops = [alias.name.split(".", 1)[0] for alias in node.names]
            elif isinstance(node, ast.ImportFrom) and node.module:
                tops = [node.module.split(".", 1)[0]]
            for top in tops:
                if top in _FORBIDDEN_DOMAIN_IMPORTS:
                    errors.append(
                        f"Forbidden domain import '{top}' in {mod_path.relative_to(root)}"
                    )
    return errors


_ALLOWED_BC_DEPS: dict[str, frozenset[str]] = {
    "core": frozenset(),
    "catalog": frozenset({"core"}),
    "library": frozenset({"core", "catalog"}),
    "imports": frozenset({"core", "catalog", "library"}),
    "analytics": frozenset({"core", "catalog", "library"}),
    "composition": frozenset({"core", "catalog", "library", "imports", "analytics"}),
}


def check_bounded_context_dag(root: Path) -> list[str]:
    """Ensure bounded contexts strictly follow the acyclic dependency DAG."""
    errors: list[str] = []
    src_dir = root / "src"
    if not src_dir.is_dir():
        return errors
    for py in sorted(src_dir.rglob("*.py")):
        rel = py.relative_to(src_dir)
        bc = rel.parts[0]
        if bc not in _BC_NAMES:
            continue
        allowed = _ALLOWED_BC_DEPS[bc]
        tree = ast.parse(py.read_text(encoding="utf-8"), filename=str(py))
        for node in ast.walk(tree):
            targets: list[str] = []
            if isinstance(node, ast.Import):
                targets = [a.name.split(".", 1)[0] for a in node.names]
            elif isinstance(node, ast.ImportFrom) and node.module:
                targets = [node.module.split(".", 1)[0]]
            for target in targets:
                if target in _BC_NAMES and target != bc and target not in allowed:
                    errors.append(f"DAG violation: src/{rel} ('{bc}') imports '{target}'")
    return errors


def check_ids_registries_and_priority(root: Path) -> list[str]:
    """Verify unique YAML IDs, complete REGISTRY.md files, and PRIORITY.md sync."""
    errors: list[str] = []
    docs_proj = root / "docs" / "project"
    for group in _ARTIFACT_GROUPS:
        gdir = docs_proj / group
        if not gdir.is_dir():
            continue
        seen: dict[str, list[Path]] = {}
        for md in sorted(gdir.rglob("*.md")):
            fm = parse_frontmatter(md.read_text(encoding="utf-8"))
            aid = str(fm.get("id", "")).strip()
            if aid:
                seen.setdefault(aid, []).append(md)
        for aid, paths in seen.items():
            if len(paths) > 1:
                errors.append(f"Duplicate ID {aid} in {group}: {[str(x) for x in paths]}")

    checks = [
        ("adrs", "ADR", ("accepted",)),
        ("product", "PRD", ("idea", "shaped", "accepted", "shipped")),
        ("user_stories", "US", ("accepted",)),
    ]
    for group, prefix, subdirs in checks:
        gdir = docs_proj / group
        reg_file = gdir / "REGISTRY.md"
        reg_text = reg_file.read_text(encoding="utf-8") if reg_file.is_file() else ""
        for sub in subdirs:
            sdir = gdir / sub
            if not sdir.is_dir():
                continue
            for md in sorted(sdir.glob(f"{prefix.lower()}-*.md")):
                m = _FILENAME_NUM_RE.match(md.name)
                if m and f"{prefix}-{m.group(2)}" not in reg_text:
                    errors.append(f"Missing {prefix}-{m.group(2)} in {group}/REGISTRY.md")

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
    """Verify relative markdown links in docs/ and scan all source roots for secrets."""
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

    for folder in _SOURCE_ROOTS:
        p = root / folder
        if not p.is_dir():
            continue
        for f in sorted(p.rglob("*")):
            if (
                not f.is_file()
                or f.suffix not in _SECRET_SCAN_EXTS
                or f.name in _SECRET_IGNORE_NAMES
                or any(part in _IGNORE_DIRS for part in f.parts)
            ):
                continue
            text = f.read_text(encoding="utf-8")
            for pat in _SECRET_PATTERNS:
                if pat.search(text):
                    errors.append(f"Secret pattern matched in {f.relative_to(root)}")
    return errors


def check_css_custom_properties(root: Path) -> list[str]:
    """Fail if any var(--token) in web/src/styles/*.css is undefined across stylesheets."""
    styles_dir = root / "web" / "src" / "styles"
    if not styles_dir.is_dir():
        return []
    css_files = sorted(styles_dir.glob("*.css"))
    stripped: dict[Path, str] = {}
    defined: set[str] = set()
    for css_file in css_files:
        clean = _CSS_COMMENT_RE.sub("", css_file.read_text(encoding="utf-8"))
        stripped[css_file] = clean
        defined.update(_CSS_DEF_RE.findall(clean))
    errors: list[str] = []
    for css_file, clean in stripped.items():
        for match in _CSS_VAR_RE.finditer(clean):
            token = match.group(1)
            if token not in defined:
                errors.append(
                    f"Undefined CSS custom property '{token}' in {css_file.relative_to(root)}"
                )
    return errors


def check_openapi_drift(root: Path) -> list[str]:
    """Fail if web/openapi.json drifts from the FastAPI app OpenAPI schema."""
    snapshot = root / "web" / "openapi.json"
    if not (root / "src").is_dir() or not snapshot.is_file():
        return []
    if snapshot.read_text(encoding="utf-8") != render_openapi_json():
        return ["OpenAPI schema drift detected in web/openapi.json. Run scripts/export_openapi.py."]
    return []


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run SpecOps repository invariants.")
    parser.add_argument("--all", action="store_true", help="Run all invariant checks.")
    parser.parse_args(argv)
    root = Path(__file__).resolve().parent.parent
    errors = [
        *check_file_limits(root),
        *check_ddd_purity(root),
        *check_bounded_context_dag(root),
        *check_ids_registries_and_priority(root),
        *check_links_and_secrets(root),
        *check_css_custom_properties(root),
        *check_openapi_drift(root),
        *check_specops_graph(root),
        *find_supply_chain_violations(root),
    ]
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print(
        "All SpecOps CI invariants passed "
        "(file limits, DDD purity, DAG, IDs, registries, links, secrets, OpenAPI, supply-chain)."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
