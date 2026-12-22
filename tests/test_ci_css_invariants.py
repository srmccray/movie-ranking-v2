"""Tests and property invariants for static CSS var(--token) checks."""

from __future__ import annotations

from pathlib import Path

from hypothesis import given
from hypothesis import strategies as st

from scripts.ci_invariants import check_css_custom_properties

_IDENT = st.from_regex(r"[a-z][a-z0-9-]{2,20}", fullmatch=True)


def test_repo_stylesheets_have_zero_undefined_css_vars() -> None:
    root = Path(__file__).resolve().parent.parent
    assert check_css_custom_properties(root) == []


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
