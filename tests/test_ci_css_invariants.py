"""Tests and property invariants for static CSS var(--token) checks."""

from __future__ import annotations

import re
from pathlib import Path

from hypothesis import given
from hypothesis import strategies as st

from scripts.ci_invariants import check_css_custom_properties

_IDENT = st.from_regex(r"[a-z][a-z0-9-]{2,20}", fullmatch=True)


def test_repo_stylesheets_have_zero_undefined_css_vars() -> None:
    root = Path(__file__).resolve().parent.parent
    assert check_css_custom_properties(root) == []


def test_stylesheets_consolidated_under_300_lines_and_imported_in_main() -> None:
    root = Path(__file__).resolve().parent.parent
    styles_dir = root / "web" / "src" / "styles"
    css_files = sorted(styles_dir.glob("*.css"))
    assert len(css_files) == 12
    for css_file in css_files:
        line_count = len(css_file.read_text(encoding="utf-8").splitlines())
        assert line_count < 300, f"{css_file.name} has {line_count} lines (>=300)"

    main_src = (root / "web" / "src" / "main.tsx").read_text(encoding="utf-8")
    imported = set(re.findall(r'import\s+["\']\./styles/([^"\']+\.css)["\']', main_src))
    assert imported == {f.name for f in css_files}


@given(defined_name=_IDENT, missing_name=_IDENT)
def test_check_css_custom_properties_detects_missing_tokens(
    defined_name: str,
    missing_name: str,
) -> None:
    import tempfile

    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        styles = root / "web" / "src" / "styles"
        styles.mkdir(parents=True)
        (styles / "tokens.css").write_text(
            f":root {{ --{defined_name}: #fff; }}\n", encoding="utf-8"
        )
        (styles / "app.css").write_text(
            f".a {{ color: var(--{defined_name}); "
            f"border-color: var(--missing-{missing_name}); }}\n",
            encoding="utf-8",
        )
        errors = check_css_custom_properties(root)
        assert len(errors) == 1
        assert f"--missing-{missing_name}" in errors[0]
