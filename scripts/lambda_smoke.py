"""In-container and local Lambda handler smoke verification."""

from __future__ import annotations

import importlib
import json
import os
import sys
from pathlib import Path
from typing import Any


def _make_http_v2_event(method: str, path: str) -> dict[str, Any]:
    return {
        "version": "2.0",
        "routeKey": f"{method} {path}",
        "rawPath": path,
        "rawQueryString": "",
        "headers": {"host": "movies-2.stephenmccray.com"},
        "requestContext": {
            "http": {
                "method": method,
                "path": path,
                "protocol": "HTTP/1.1",
                "sourceIp": "127.0.0.1",
            }
        },
        "isBase64Encoded": False,
    }


def verify_lambda_handler() -> dict[str, int]:
    """Import lambda_handler and smoke-invoke offline /healthz via API Gateway v2 event."""
    os.environ.setdefault("APP_ENV", "test")
    os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///:memory:")
    os.environ.setdefault("BFF_STATE_SIGNING_KEY", "ci-smoke-signing-key-not-used-in-prod")
    os.environ.setdefault("IDENTITY_WEBHOOK_SECRET", "ci-smoke-webhook-secret-not-used-in-prod")

    task_root = os.environ.get("LAMBDA_TASK_ROOT", "").strip()
    for path_candidate in (
        task_root,
        str(Path(task_root) / "src") if task_root else "",
        str(Path(__file__).resolve().parent.parent),
        str(Path(__file__).resolve().parent.parent / "src"),
    ):
        if path_candidate and path_candidate not in sys.path:
            sys.path.insert(0, path_candidate)

    mod = importlib.import_module("lambda_handler")
    resp = mod.handler(_make_http_v2_event("GET", "/healthz"), {})
    status_code = int(resp.get("statusCode", 0))
    if status_code != 200:
        raise RuntimeError(f"/healthz returned HTTP {status_code}: {resp}")
    body = json.loads(resp.get("body", "{}"))
    if body.get("status") != "ok":
        raise RuntimeError(f"Unexpected /healthz payload: {body}")
    return {"/healthz": status_code}


def main() -> int:
    statuses = verify_lambda_handler()
    summary = ", ".join(f"{path}={code}" for path, code in statuses.items())
    sys.stdout.write(f"OK: lambda_handler smoke passed ({summary})\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
