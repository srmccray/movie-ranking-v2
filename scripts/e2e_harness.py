"""All-in-one E2E backend + local mock OIDC server for Playwright BDD verification."""

from __future__ import annotations

import asyncio
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlencode

import uvicorn
from fastapi import FastAPI, Form, Query
from fastapi.responses import RedirectResponse
from identity_client.testing import LocalIssuer

_REPO_ROOT = Path(__file__).resolve().parent.parent
_SRC_DIR = _REPO_ROOT / "src"
for _path in (str(_SRC_DIR), str(_REPO_ROOT)):
    if _path not in sys.path:
        sys.path.insert(0, _path)

from alembic import command as alembic_command  # noqa: E402
from composition.app import create_app  # noqa: E402
from core.config import Settings  # noqa: E402
from scripts._ops_helpers import build_alembic_config  # noqa: E402


def _build_mock_oidc_app(issuer: LocalIssuer) -> FastAPI:
    oidc = FastAPI(title="E2E Mock OIDC")
    seq = 0
    code_subs: dict[str, str] = {}
    refresh_subs: dict[str, str] = {}

    @oidc.get("/oauth/authorize")
    async def authorize(
        redirect_uri: str = Query(...),
        state: str = Query(...),
    ) -> RedirectResponse:
        nonlocal seq
        seq += 1
        code = f"e2e_auth_code_{seq}"
        code_subs[code] = f"usr_sam_e2e_{seq}"
        qs = urlencode({"code": code, "state": state})
        return RedirectResponse(url=f"{redirect_uri}?{qs}", status_code=302)

    @oidc.post("/oauth/token")
    async def token(
        grant_type: str = Form(...),
        code: str = Form(default=""),
        refresh_token: str = Form(default=""),
    ) -> dict[str, str]:
        nonlocal seq
        if grant_type == "refresh_token":
            sub = refresh_subs.get(refresh_token, "usr_sam_e2e")
        else:
            sub = code_subs.pop(code, "usr_sam_e2e")
        seq += 1
        next_rt = f"rt_e2e_{seq}"
        refresh_subs[next_rt] = sub
        access = issuer.mint_token(sub=sub, email="sam@example.com")
        return {"access_token": access, "refresh_token": next_rt}

    return oidc


async def _serve_all() -> None:
    tmp_dir = Path(tempfile.mkdtemp(prefix="mr_e2e_"))
    db_url = f"sqlite+aiosqlite:///{tmp_dir / 'e2e.db'}"
    cfg = build_alembic_config(_REPO_ROOT, db_url)
    await asyncio.to_thread(alembic_command.upgrade, cfg, "head")

    issuer_url = "http://127.0.0.1:8101"
    issuer = LocalIssuer(issuer=issuer_url, audience="movie-ranking-web")
    settings = Settings(
        app_env="test",
        database_url=db_url,
        identity_issuer=issuer_url,
        identity_client_id="movie-ranking-web",
        public_base_url="http://localhost:5173",
        tmdb_mode="fake",
    )
    app = create_app(settings, verifier=issuer.verifier())
    oidc_app = _build_mock_oidc_app(issuer)

    srv_api = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=8100, log_level="warning"))
    srv_oidc = uvicorn.Server(
        uvicorn.Config(oidc_app, host="127.0.0.1", port=8101, log_level="warning")
    )
    await asyncio.gather(srv_api.serve(), srv_oidc.serve())


if __name__ == "__main__":
    asyncio.run(_serve_all())
