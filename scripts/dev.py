"""Local developer experience CLI for Movie Ranking v2 (`up` and `doctor`)."""

from __future__ import annotations

import argparse
import json
import os
import shutil
import socket
import subprocess
import sys
from pathlib import Path

_REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_API_PORT = 8100
DEFAULT_WEB_PORT = 5173
DEFAULT_IDENTITY_PORT = 8000


def _is_port_open(port: int, host: str = "127.0.0.1") -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.25)
        return sock.connect_ex((host, port)) == 0


def collect_doctor_report(*, identity_dir: Path | None = None) -> dict[str, object]:
    """Collect machine-readable readiness checks for local development."""
    sibling = identity_dir or (_REPO_ROOT.parent / "identity-service")
    docker_bin = shutil.which("docker")
    uv_bin = shutil.which("uv")
    node_bin = shutil.which("node")
    py_ver = f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}"
    return {
        "ok": sys.version_info >= (3, 13) and bool(uv_bin),
        "python_version": py_ver,
        "uv_available": bool(uv_bin),
        "docker_available": bool(docker_bin),
        "node_available": bool(node_bin),
        "sibling_identity_dir": str(sibling),
        "sibling_identity_present": sibling.is_dir(),
        "ports": {
            "api_8100_in_use": _is_port_open(DEFAULT_API_PORT),
            "web_5173_in_use": _is_port_open(DEFAULT_WEB_PORT),
            "identity_8000_in_use": _is_port_open(DEFAULT_IDENTITY_PORT),
        },
    }


def _run_migrations(db_url: str) -> None:
    env = dict(os.environ)
    env["DATABASE_URL"] = db_url
    subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=_REPO_ROOT,
        env=env,
        check=True,
    )


def cmd_up(args: argparse.Namespace) -> int:
    """Start local database migrations and FastAPI development server."""
    if args.db == "sqlite":
        db_url = "sqlite+aiosqlite:///./.local/dev.db"
        (_REPO_ROOT / ".local").mkdir(parents=True, exist_ok=True)
    else:
        subprocess.run(
            ["docker", "compose", "-f", "compose.dev.yml", "up", "-d", "--wait"],
            cwd=_REPO_ROOT,
            check=True,
        )
        db_url = "postgresql+asyncpg://postgres:postgres@127.0.0.1:54330/movie_ranking_v2"

    _run_migrations(db_url)

    env = dict(os.environ)
    env["APP_ENV"] = "local"
    env["DATABASE_URL"] = db_url
    env.setdefault("TMDB_MODE", "fake")
    if args.offline:
        env["IDENTITY_ISSUER"] = f"http://127.0.0.1:{args.port}"

    cmd = [
        sys.executable,
        "-m",
        "uvicorn",
        "composition.app:create_app",
        "--factory",
        "--host",
        "127.0.0.1",
        "--port",
        str(args.port),
        "--reload",
    ]
    return subprocess.call(cmd, cwd=_REPO_ROOT, env=env)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Movie Ranking v2 local developer CLI.")
    sub = parser.add_subparsers(dest="command", required=True)

    p_doc = sub.add_parser("doctor", help="Check local sandbox readiness.")
    p_doc.add_argument("--json", action="store_true", help="Emit JSON report.")

    p_up = sub.add_parser("up", help="Start local migrations and FastAPI dev server.")
    p_up.add_argument("--db", choices=("sqlite", "postgres"), default="postgres")
    p_up.add_argument("--port", type=int, default=DEFAULT_API_PORT)
    p_up.add_argument(
        "--offline", action="store_true", help="Run without sibling identity-service."
    )

    args = parser.parse_args(argv)
    if args.command == "doctor":
        report = collect_doctor_report()
        if args.json:
            print(json.dumps(report, indent=2))
        else:
            py = report["python_version"]
            uv_ok = report["uv_available"]
            sib = report["sibling_identity_present"]
            print(f"Python {py} | uv={uv_ok} | sibling={sib}")
        return 0 if report["ok"] else 1
    if args.command == "up":
        return cmd_up(args)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
