"""All-in-one E2E backend + local mock OIDC server for Playwright BDD verification."""

from __future__ import annotations

import asyncio
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlencode

import uvicorn
from alembic.config import Config as AlembicConfig
from fastapi import FastAPI, Form, Query
from fastapi.responses import RedirectResponse
from identity_client.testing import LocalIssuer

from alembic import command as alembic_command

_REPO_ROOT = Path(__file__).resolve().parent.parent
_SRC_DIR = _REPO_ROOT / "src"
if str(_SRC_DIR) not in sys.path:
    sys.path.insert(0, str(_SRC_DIR))

from composition.app import create_app  # noqa: E402
from core.config import Settings  # noqa: E402


def _build_mock_oidc_app(issuer: LocalIssuer) -> FastAPI:
    oidc = FastAPI(title="E2E Mock OIDC")

    @oidc.get("/oauth/authorize")
    async def authorize(
        redirect_uri: str = Query(...),
        state: str = Query(...),
    ) -> RedirectResponse:
        qs = urlencode({"code": "e2e_auth_code", "state": state})
        return RedirectResponse(url=f"{redirect_uri}?{qs}", status_code=302)

    @oidc.post("/oauth/token")
    async def token(grant_type: str = Form(...)) -> dict[str, str]:
        access = issuer.mint_token(sub="usr_sam_e2e", email="sam@example.com")
        refresh = "rt_e2e_2" if grant_type == "refresh_token" else "rt_e2e_1"
        return {"access_token": access, "refresh_token": refresh}

    return oidc


async def _serve_all() -> None:
    tmp_dir = Path(tempfile.mkdtemp(prefix="mr_e2e_"))
    db_url = f"sqlite+aiosqlite:///{tmp_dir / 'e2e.db'}"
    cfg = AlembicConfig(str(_REPO_ROOT / "alembic.ini"))
    cfg.set_main_option("script_location", str(_REPO_ROOT / "alembic"))
    cfg.set_main_option("sqlalchemy.url", db_url)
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
