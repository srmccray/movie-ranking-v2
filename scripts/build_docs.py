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
_OL_ITEM_RE = re.compile(r"^\d+\.\s+(.*)$")
_TABLE_SEP_RE = re.compile(r"^\|?(?:\s*:?-{3,}:?\s*\|)+\s*$")
_EXTERNAL_PREFIXES = ("http://", "https://", "mailto:", "#", "data:")
_FRONTMATTER_RE = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.DOTALL)

_CSS = (
    "body{margin:0;font-family:system-ui,sans-serif;color:#e2e8f0;background:#0f172a;"
    "display:flex;min-height:100vh}nav{width:270px;flex-shrink:0;background:#020617;"
    "padding:20px;border-right:1px solid #1e293b}nav h3{margin:14px 0 6px;font-size:11px;"
    "text-transform:uppercase;letter-spacing:.08em;color:#94a3b8}nav ul{list-style:none;"
    "padding:0;margin:0}nav a{display:block;color:#cbd5e1;text-decoration:none;font-size:13px;"
    "padding:3px 0}nav a:hover{color:#fff}main{flex:1;max-width:920px;padding:32px 48px;"
    "line-height:1.6}pre{background:#020617;padding:14px;border-radius:8px;overflow-x:auto}"
    "code{background:#1e293b;padding:2px 5px;border-radius:4px}a{color:#a78bfa}"
    "table{width:100%;border-collapse:collapse;margin:16px 0;font-size:14px}"
    "th,td{border:1px solid #1e293b;padding:8px 10px;text-align:left}"
    "thead th{background:#020617;color:#f8fafc}"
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


def _split_pipe_row(line: str) -> list[str]:
    stripped = line.strip()
    if stripped.startswith("|"):
        stripped = stripped[1:]
    if stripped.endswith("|"):
        stripped = stripped[:-1]
    return [cell.strip() for cell in stripped.split("|")]


def _is_table_header(lines: list[str], idx: int) -> bool:
    return (
        idx + 1 < len(lines)
        and "|" in lines[idx]
        and bool(_TABLE_SEP_RE.match(lines[idx + 1].strip()))
    )


def render_markdown_to_html(md_text: str) -> str:
    """Convert Markdown (headings, lists, GFM tables, fenced code, inline) to HTML."""
    body = _FRONTMATTER_RE.sub("", md_text, count=1)
    lines = body.splitlines()
    out: list[str] = []
    in_code = False
    list_tag: str | None = None

    def _close_list() -> None:
        nonlocal list_tag
        if list_tag is not None:
            out.append(f"</{list_tag}>")
            list_tag = None

    idx = 0
    while idx < len(lines):
        line = lines[idx]
        if line.strip().startswith("```"):
            _close_list()
            out.append("</code></pre>" if in_code else "<pre><code>")
            in_code = not in_code
            idx += 1
            continue
        if in_code:
            out.append(html.escape(line))
            idx += 1
            continue
        if _is_table_header(lines, idx):
            _close_list()
            headers = _split_pipe_row(line)
            th_cells = "".join(f"<th>{_render_inline(h)}</th>" for h in headers)
            out.append(f"<table><thead><tr>{th_cells}</tr></thead><tbody>")
            idx += 2
            while idx < len(lines) and "|" in lines[idx] and lines[idx].strip():
                row = _split_pipe_row(lines[idx])
                td_cells = "".join(f"<td>{_render_inline(c)}</td>" for c in row)
                out.append(f"<tr>{td_cells}</tr>")
                idx += 1
            out.append("</tbody></table>")
            continue

        m_ol = _OL_ITEM_RE.match(line)
        if m_ol:
            if list_tag != "ol":
                _close_list()
                out.append("<ol>")
                list_tag = "ol"
            out.append(f"<li>{_render_inline(m_ol.group(1))}</li>")
        elif line.startswith("- "):
            if list_tag != "ul":
                _close_list()
                out.append("<ul>")
                list_tag = "ul"
            out.append(f"<li>{_render_inline(line[2:])}</li>")
        elif line.startswith("# "):
            _close_list()
            out.append(f"<h1>{_render_inline(line[2:])}</h1>")
        elif line.startswith("## "):
            _close_list()
            out.append(f"<h2>{_render_inline(line[3:])}</h2>")
        elif line.startswith("### "):
            _close_list()
            out.append(f"<h3>{_render_inline(line[4:])}</h3>")
        elif line.strip():
            _close_list()
            out.append(f"<p>{_render_inline(line)}</p>")
        else:
            _close_list()
        idx += 1

    _close_list()
    if in_code:
        out.append("</code></pre>")
    return "\n".join(out)


def _extract_doc_title(md_path: Path, raw_text: str) -> str:
    m_fm = _FRONTMATTER_RE.match(raw_text)
    if m_fm:
        for line in m_fm.group(1).splitlines():
            if line.strip().startswith("title:"):
                val = line.split(":", 1)[1].strip().strip("'\"")
                if val:
                    return val
    for line in raw_text.splitlines():
        if line.startswith("# "):
            return line[2:].strip()
    return md_path.stem


def _build_diataxis_nav(docs_dir: Path, md_files: list[Path], prefix: str) -> str:
    sections: list[tuple[str, list[Path]]] = [
        ("Overview", [p for p in md_files if p.parent == docs_dir]),
        ("Tutorials", [p for p in md_files if p.relative_to(docs_dir).parts[0] == "tutorials"]),
        ("How-To", [p for p in md_files if p.relative_to(docs_dir).parts[0] == "how-to"]),
        ("Reference", [p for p in md_files if p.relative_to(docs_dir).parts[0] == "reference"]),
        ("Explanation", [p for p in md_files if p.relative_to(docs_dir).parts[0] == "explanation"]),
    ]
    project_specs = [
        docs_dir / "project" / "adrs" / "REGISTRY.md",
        docs_dir / "project" / "product" / "REGISTRY.md",
        docs_dir / "project" / "user_stories" / "REGISTRY.md",
        docs_dir / "project" / "user_stories" / "PERSONAS.md",
        docs_dir / "project" / "backlog" / "ROADMAP.md",
        docs_dir / "project" / "backlog" / "PRIORITY.md",
        docs_dir / "project" / "SECURITY.md",
    ]
    sections.append(("Project Specs", [p for p in project_specs if p.is_file()]))

    blocks: list[str] = ["<h2>Movie Ranking v2</h2>"]
    for heading, paths in sections:
        if not paths:
            continue
        items = []
        for p in paths:
            href = f"{prefix}{p.relative_to(docs_dir).with_suffix('.html').as_posix()}"
            label = html.escape(_extract_doc_title(p, p.read_text(encoding="utf-8")))
            items.append(f'<li><a href="{href}">{label}</a></li>')
        blocks.append(f"<h3>{html.escape(heading)}</h3><ul>{''.join(items)}</ul>")
    return f"<nav>{''.join(blocks)}</nav>"


def build_static_site(out_dir: Path, *, base_url: str = "/") -> int:
    """Compile docs/ Markdown files and web/openapi.json into out_dir."""
    docs_dir = _REPO_ROOT / "docs"
    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    prefix = normalize_base_url(base_url)

    md_files = sorted(docs_dir.rglob("*.md"))
    nav_html = _build_diataxis_nav(docs_dir, md_files, prefix)

    for md in md_files:
        rel_html = md.relative_to(docs_dir).with_suffix(".html")
        dest = out_dir / rel_html
        dest.parent.mkdir(parents=True, exist_ok=True)
        raw_text = md.read_text(encoding="utf-8")
        content_html = render_markdown_to_html(raw_text)
        title = html.escape(_extract_doc_title(md, raw_text))
        page = (
            "<!doctype html><html lang='en'><head><meta charset='utf-8'/>"
            f"<title>{title}</title><style>{_CSS}</style></head>"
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
