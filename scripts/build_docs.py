"""Self-contained static Diataxis documentation and OpenAPI builder for GitHub Pages."""

from __future__ import annotations

import argparse
import html
import re
import shutil
import sys
from pathlib import Path

_REPO_ROOT = Path(__file__).resolve().parent.parent
_MD_LINK_RE = re.compile(r"\[([^\]]+)\]\(([^)\s]+)\)")
_INLINE_CODE_RE = re.compile(r"`([^`]+)`")
_BOLD_RE = re.compile(r"\*\*([^*]+)\*\*")
_EXTERNAL_PREFIXES = ("http://", "https://", "mailto:", "#", "data:")
_FRONTMATTER_RE = re.compile(r"^---\s*\n.*?\n---\s*\n", re.DOTALL)

_CSS = (
    "body{margin:0;font-family:system-ui,sans-serif;color:#e2e8f0;background:#0f172a;"
    "display:flex;min-height:100vh}nav{width:260px;flex-shrink:0;background:#020617;"
    "padding:20px;border-right:1px solid #1e293b}nav a{display:block;color:#cbd5e1;"
    "text-decoration:none;font-size:13px;padding:4px 0}nav a:hover{color:#fff}"
    "main{flex:1;max-width:900px;padding:32px 48px;line-height:1.6}"
    "pre{background:#020617;padding:14px;border-radius:8px;overflow-x:auto}"
    "code{background:#1e293b;padding:2px 5px;border-radius:4px}a{color:#a78bfa}"
)


def normalize_base_url(base_url: str) -> str:
    """Normalize a URL base prefix so it starts and ends with '/'."""
    cleaned = (base_url or "/").strip()
    if not cleaned or cleaned == "/":
        return "/"
    return "/" + cleaned.strip("/") + "/"


def _rewrite_link(target: str) -> str:
    raw = target.strip()
    if not raw or raw.startswith(_EXTERNAL_PREFIXES):
        return raw
    path_part, sep, frag = raw.partition("#")
    if path_part.lower().endswith(".md"):
        return f"{path_part[:-3]}.html{sep}{frag}"
    return raw


def _render_inline(text: str) -> str:
    tokens: list[str] = []

    def _stash(fragment: str) -> str:
        idx = len(tokens)
        tokens.append(fragment)
        return f"\x00T{idx}\x00"

    working = _INLINE_CODE_RE.sub(
        lambda m: _stash(f"<code>{html.escape(m.group(1), quote=True)}</code>"), text
    )
    working = _MD_LINK_RE.sub(
        lambda m: _stash(
            f'<a href="{html.escape(_rewrite_link(m.group(2)), quote=True)}">'
            f"{html.escape(m.group(1), quote=True)}</a>"
        ),
        working,
    )
    escaped = _BOLD_RE.sub(r"<strong>\1</strong>", html.escape(working, quote=True))
    for idx, fragment in enumerate(tokens):
        escaped = escaped.replace(f"\x00T{idx}\x00", fragment)
    return escaped


def render_markdown_to_html(md_text: str) -> str:
    """Convert basic Markdown to HTML."""
    body = _FRONTMATTER_RE.sub("", md_text, count=1)
    out: list[str] = []
    in_code = False
    for line in body.splitlines():
        if line.strip().startswith("```"):
            out.append("</pre>" if in_code else "<pre><code>")
            in_code = not in_code
            continue
        if in_code:
            out.append(html.escape(line))
            continue
        if line.startswith("# "):
            out.append(f"<h1>{_render_inline(line[2:])}</h1>")
        elif line.startswith("## "):
            out.append(f"<h2>{_render_inline(line[3:])}</h2>")
        elif line.startswith("### "):
            out.append(f"<h3>{_render_inline(line[4:])}</h3>")
        elif line.startswith("- "):
            out.append(f"<p>• {_render_inline(line[2:])}</p>")
        elif line.strip():
            out.append(f"<p>{_render_inline(line)}</p>")
    return "\n".join(out)


def build_static_site(out_dir: Path, *, base_url: str = "/") -> int:
    """Compile docs/ Markdown files and web/openapi.json into out_dir."""
    docs_dir = _REPO_ROOT / "docs"
    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    prefix = normalize_base_url(base_url)

    md_files = sorted(docs_dir.rglob("*.md"))
    nav_links = [
        f'<a href="{prefix}{p.relative_to(docs_dir).with_suffix(".html").as_posix()}">'
        f"{html.escape(p.stem)}</a>"
        for p in md_files[:35]
    ]
    nav_html = f"<nav><h2>Movie Ranking v2</h2>{''.join(nav_links)}</nav>"

    for md in md_files:
        rel_html = md.relative_to(docs_dir).with_suffix(".html")
        dest = out_dir / rel_html
        dest.parent.mkdir(parents=True, exist_ok=True)
        content_html = render_markdown_to_html(md.read_text(encoding="utf-8"))
        page = (
            "<!doctype html><html lang='en'><head><meta charset='utf-8'/>"
            f"<title>{html.escape(md.stem)}</title><style>{_CSS}</style></head>"
            f"<body>{nav_html}<main>{content_html}</main></body></html>"
        )
        dest.write_text(page, encoding="utf-8")

    openapi_src = _REPO_ROOT / "web" / "openapi.json"
    if openapi_src.is_file():
        (out_dir / "openapi.json").write_text(
            openapi_src.read_text(encoding="utf-8"), encoding="utf-8"
        )
    return len(md_files)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Build static Diataxis docs site.")
    parser.add_argument("--out", type=Path, default=_REPO_ROOT / "site")
    parser.add_argument("--base-url", default="/")
    args = parser.parse_args(argv)
    count = build_static_site(args.out, base_url=args.base_url)
    sys.stdout.write(f"Built {count} documentation pages to {args.out}\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
