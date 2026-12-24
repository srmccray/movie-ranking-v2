"""Tests and property invariants for static CSS var(--token) checks."""

from __future__ import annotations

import re
from pathlib import Path

from hypothesis import given
from hypothesis import strategies as st
from platform_ci.invariants import check_css_custom_properties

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
        assert f"--missing-{missing_name}" in errors[0].message


def test_milestone16_anchored_fades_and_ambient_motion_css() -> None:
    root = Path(__file__).resolve().parent.parent
    motion_css = (root / "web" / "src" / "styles" / "motion.css").read_text(encoding="utf-8")
    backdrops_css = (root / "web" / "src" / "styles" / "backdrops.css").read_text(encoding="utf-8")

    for keyframe_name in (
        "mr-stage-settle",
        "mr-card-cascade",
        "mr-kpi-glide",
        "wrapped-reveal",
        "wrapped-stagger-rise",
    ):
        line = next(
            (ln for ln in motion_css.splitlines() if f"@keyframes {keyframe_name}" in ln),
            None,
        )
        assert line is not None, f"missing @keyframes {keyframe_name}"
        assert "opacity: 0" in line and "opacity: 1" in line
        assert "translate" not in line.lower()

    assert "@keyframes wrapped-podium-rise" in motion_css
    assert "scaleY(0.92)" in motion_css

    assert ".ambient-backdrop.is-genre_aura::before { animation: mr-aura-drift-a 26s" in motion_css
    assert (
        ".ambient-backdrop.is-velvet_cinema::before { animation: mr-aura-drift-a 24s" in motion_css
    )
    assert ".ambient-latest-img { animation: mr-ambient-ken-burns 28s" in motion_css
    assert ".ambient-mosaic-grid { animation: mr-mosaic-pan 36s" in motion_css
    assert ".is-minimal" not in motion_css
    assert ".ambient-backdrop::before" in motion_css
    assert "animation: none !important;" in motion_css
    assert "--aura-1:" in backdrops_css
    assert "inset: -64px;" in backdrops_css
