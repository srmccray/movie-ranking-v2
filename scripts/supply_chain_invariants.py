"""Automated supply-chain pinning and zero-CDN invariant checks (ADR-0011, ADR-0020)."""

from __future__ import annotations

import json
import re
import tomllib
from pathlib import Path

_ACTION_SHA_RE = re.compile(r"@[0-9a-f]{40}(?:\s|$|#)")
_DOCKER_DIGEST_RE = re.compile(r"@sha256:[0-9a-f]{64}(?:\s|$)")
_RANGE_PIN_RE = re.compile(r"^(?:[~^*]|>=|<=|>|<|latest\b|\*)", re.IGNORECASE)
_USES_RE = re.compile(r"^\s*(?:-\s*)?uses:\s*['\"]?([^'\"#\s]+)['\"]?")
_VERSION_LATEST_RE = re.compile(r"^\s*version:\s*['\"]?latest['\"]?\s*(?:#.*)?$", re.IGNORECASE)
_DOCKER_FROM_RE = re.compile(r"^\s*FROM\s+(?:--platform=\S+\s+)?(\S+)", re.IGNORECASE)
_DOCKER_COPY_FROM_RE = re.compile(r"^\s*COPY\s+.*--from=(\S+)", re.IGNORECASE)
_WF_IMAGE_RE = re.compile(r"^\s*(?:-\s*)?image:\s*['\"]?([^'\"#\s]+)['\"]?")
_DOCKER_RUN_IMG_RE = re.compile(
    r"^\s*(?:-\s*)?([a-z0-9._/-]+:[a-z0-9._-]+(?:@sha256:[0-9a-f]+)?)\s+image\b",
    re.IGNORECASE,
)
_UVX_RE = re.compile(r"(?<![A-Za-z0-9_/-])uvx\s+")
_CDN_SCRIPT_RE = re.compile(r"<script\b[^>]*\bsrc=['\"]https?://", re.IGNORECASE)
_CDN_LINK_RE = re.compile(r"<link\b[^>]*\bhref=['\"]https?://", re.IGNORECASE)
_SHA40_RE = re.compile(r"^[0-9a-f]{40}$")
_DOCKER_GIT_SHA_RE = re.compile(r"identity-service\.git@([0-9a-f]{40})")
_LOCK_GIT_SHA_RE = re.compile(
    r'name\s*=\s*"identity-client".*?source\s*=\s*\{\s*git\s*=\s*"[^"]*?rev=([0-9a-f]{40})',
    re.DOTALL,
)


def is_sha_pinned_action(action_ref: str) -> bool:
    """Return True if a GitHub Action reference is pinned to a 40-char hex SHA or local path."""
    ref = action_ref.strip()
    if ref.startswith("./") or ref.startswith("docker://"):
        return ref.startswith("./") or bool(_DOCKER_DIGEST_RE.search(ref))
    return bool(_ACTION_SHA_RE.search(ref))


def is_digest_pinned_image(image_ref: str) -> bool:
    """Return True if a container image reference includes an immutable @sha256 digest."""
    return bool(_DOCKER_DIGEST_RE.search(image_ref.strip()))


def is_exact_npm_version(spec: str) -> bool:
    """Return True if an npm dependency specifier is an exact version (no ranges or latest)."""
    val = spec.strip()
    if not val or _RANGE_PIN_RE.match(val):
        return False
    return bool(re.match(r"^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$", val))


def _workflow_and_action_yaml_files(repo_root: Path) -> list[Path]:
    files: list[Path] = []
    wf_dir = repo_root / ".github" / "workflows"
    if wf_dir.is_dir():
        files.extend(sorted(wf_dir.glob("*.yml")))
    actions_dir = repo_root / ".github" / "actions"
    if actions_dir.is_dir():
        files.extend(sorted(actions_dir.rglob("*.yml")))
        files.extend(sorted(actions_dir.rglob("*.yaml")))
    return files


def find_unpinned_github_actions(repo_root: Path) -> list[str]:
    """Check all workflow & composite action YAML files for SHA-pinned uses."""
    violations: list[str] = []
    for wf in _workflow_and_action_yaml_files(repo_root):
        rel = wf.relative_to(repo_root)
        for line_no, line in enumerate(wf.read_text(encoding="utf-8").splitlines(), 1):
            if line.lstrip().startswith("#"):
                continue
            m_uses = _USES_RE.match(line)
            if m_uses and not is_sha_pinned_action(m_uses.group(1)):
                ref = m_uses.group(1)
                violations.append(f"{rel}:{line_no}: unpinned Action '{ref}' (need 40-char SHA)")
            if _VERSION_LATEST_RE.match(line):
                violations.append(f"{rel}:{line_no}: floating version 'latest' is forbidden")
    return violations


def find_unpinned_docker_images(repo_root: Path) -> list[str]:
    """Check Dockerfile, workflows, and compose files for @sha256 digests and --require-hashes."""
    violations: list[str] = []
    dockerfile = repo_root / "Dockerfile"
    if dockerfile.is_file():
        stages: set[str] = set()
        text = dockerfile.read_text(encoding="utf-8")
        for line_no, line in enumerate(text.splitlines(), 1):
            if line.strip().startswith("#"):
                continue
            m_from = _DOCKER_FROM_RE.match(line)
            if m_from:
                if not is_digest_pinned_image(m_from.group(1)):
                    violations.append(f"Dockerfile:{line_no}: unpinned base '{m_from.group(1)}'")
                m_as = re.search(r"\bAS\s+(\S+)", line, re.IGNORECASE)
                if m_as:
                    stages.add(m_as.group(1).lower())
            m_copy = _DOCKER_COPY_FROM_RE.match(line)
            if m_copy:
                src = m_copy.group(1)
                if src.lower() not in stages and not is_digest_pinned_image(src):
                    violations.append(f"Dockerfile:{line_no}: unpinned COPY --from '{src}'")
        if "--no-hashes" in text:
            violations.append("Dockerfile: '--no-hashes' is forbidden; keep wheel hashes")
        joined = text.replace("\\\n", " ")
        for cmd in re.split(r"&&|;", joined):
            if "uv pip install" not in cmd:
                continue
            if "git+https://" in cmd:
                if not _DOCKER_GIT_SHA_RE.search(cmd) or "--no-deps" not in cmd:
                    violations.append(
                        "Dockerfile: git 'uv pip install' must pin a 40-char SHA "
                        "and pass '--no-deps'"
                    )
            elif "--require-hashes" not in cmd:
                violations.append("Dockerfile: PyPI 'uv pip install' must pass '--require-hashes'")

    wf_dir = repo_root / ".github" / "workflows"
    if wf_dir.is_dir():
        for wf in sorted(wf_dir.glob("*.yml")):
            rel = wf.relative_to(repo_root)
            for line_no, line in enumerate(wf.read_text(encoding="utf-8").splitlines(), 1):
                if line.lstrip().startswith("#"):
                    continue
                m_img = _WF_IMAGE_RE.match(line)
                if m_img and not is_digest_pinned_image(m_img.group(1)):
                    violations.append(f"{rel}:{line_no}: unpinned service '{m_img.group(1)}'")
                m_run = _DOCKER_RUN_IMG_RE.match(line)
                if m_run and not is_digest_pinned_image(m_run.group(1)):
                    violations.append(f"{rel}:{line_no}: unpinned docker '{m_run.group(1)}'")

    for compose in sorted(
        list(repo_root.glob("*compose*.yml")) + list(repo_root.glob("*compose*.yaml"))
    ):
        rel = compose.relative_to(repo_root)
        for line_no, line in enumerate(compose.read_text(encoding="utf-8").splitlines(), 1):
            if line.lstrip().startswith("#"):
                continue
            m_img = _WF_IMAGE_RE.match(line)
            if m_img and not is_digest_pinned_image(m_img.group(1)):
                violations.append(f"{rel}:{line_no}: unpinned compose '{m_img.group(1)}'")
    return violations


def find_identity_client_sha_drift(repo_root: Path) -> list[str]:
    """Verify identity-client 40-char SHA matches across Dockerfile, pyproject.toml, uv.lock."""
    dockerfile = repo_root / "Dockerfile"
    pyproject = repo_root / "pyproject.toml"
    uv_lock = repo_root / "uv.lock"
    if not (dockerfile.is_file() and pyproject.is_file() and uv_lock.is_file()):
        return []
    m_docker = _DOCKER_GIT_SHA_RE.search(dockerfile.read_text(encoding="utf-8"))
    docker_sha = m_docker.group(1) if m_docker else ""

    py_data = tomllib.loads(pyproject.read_text(encoding="utf-8"))
    py_sha = str(
        py_data.get("tool", {})
        .get("uv", {})
        .get("sources", {})
        .get("identity-client", {})
        .get("rev", "")
    )

    m_lock = _LOCK_GIT_SHA_RE.search(uv_lock.read_text(encoding="utf-8"))
    lock_sha = m_lock.group(1) if m_lock else ""

    shas = {"Dockerfile": docker_sha, "pyproject.toml": py_sha, "uv.lock": lock_sha}
    missing = [name for name, val in shas.items() if not _SHA40_RE.match(val)]
    if missing:
        return [f"identity-client missing 40-char git SHA in: {', '.join(missing)}"]
    if len(set(shas.values())) != 1:
        return [f"identity-client SHA drift detected: {shas}"]
    return []


def find_unpinned_node_deps(repo_root: Path) -> list[str]:
    """Verify exact pins, committed package-lock.json, and .npmrc guards in infra/ and web/."""
    violations: list[str] = []
    for pkg_dir_name in ("infra", "web"):
        pkg_dir = repo_root / pkg_dir_name
        pkg_json = pkg_dir / "package.json"
        if not pkg_json.is_file():
            continue
        data = json.loads(pkg_json.read_text(encoding="utf-8"))
        for section in ("dependencies", "devDependencies"):
            deps = data.get(section, {})
            if isinstance(deps, dict):
                for name, spec in deps.items():
                    if not is_exact_npm_version(str(spec)):
                        violations.append(
                            f"{pkg_dir_name}/package.json: non-exact {section} pin "
                            f"'{name}': '{spec}'"
                        )
        if not (pkg_dir / "package-lock.json").is_file():
            violations.append(f"{pkg_dir_name}/package-lock.json: missing committed lockfile")
        npmrc = pkg_dir / ".npmrc"
        if not npmrc.is_file():
            violations.append(f"{pkg_dir_name}/.npmrc: missing script/pin guard file")
        else:
            txt = npmrc.read_text(encoding="utf-8")
            for req in ("ignore-scripts=true", "save-exact=true", "package-lock=true"):
                if req not in txt:
                    violations.append(f"{pkg_dir_name}/.npmrc: missing '{req}'")
    return violations


def find_unpinned_uvx_calls(repo_root: Path) -> list[str]:
    """Verify zero bare uvx invocations exist in workflows, actions, hooks, or specops.toml."""
    violations: list[str] = []
    targets: list[Path] = _workflow_and_action_yaml_files(repo_root)
    hooks_dir = repo_root / "scripts" / "hooks"
    if hooks_dir.is_dir():
        targets.extend(p for p in sorted(hooks_dir.iterdir()) if p.is_file())
    specops = repo_root / "specops.toml"
    if specops.is_file():
        targets.append(specops)
    for path in targets:
        rel = path.relative_to(repo_root)
        for line_no, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            if line.lstrip().startswith("#"):
                continue
            if _UVX_RE.search(line):
                violations.append(f"{rel}:{line_no}: unpinned 'uvx' call (use 'uv run')")
    return violations


def find_external_web_cdn_assets(repo_root: Path) -> list[str]:
    """Verify web HTML entrypoints load zero external CDN scripts or stylesheets."""
    violations: list[str] = []
    web_html = repo_root / "web" / "index.html"
    if web_html.is_file():
        for line_no, line in enumerate(web_html.read_text(encoding="utf-8").splitlines(), 1):
            if _CDN_SCRIPT_RE.search(line):
                violations.append(f"web/index.html:{line_no}: external CDN <script> is forbidden")
            if _CDN_LINK_RE.search(line):
                violations.append(f"web/index.html:{line_no}: external CDN <link> is forbidden")
    return violations


def find_supply_chain_violations(repo_root: Path) -> list[str]:
    """Run all supply-chain pinning and zero-CDN invariant checks."""
    return [
        *find_unpinned_github_actions(repo_root),
        *find_unpinned_docker_images(repo_root),
        *find_identity_client_sha_drift(repo_root),
        *find_unpinned_node_deps(repo_root),
        *find_unpinned_uvx_calls(repo_root),
        *find_external_web_cdn_assets(repo_root),
    ]
