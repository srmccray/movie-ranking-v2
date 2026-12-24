"""Unit tests for the service-owned bootstrap_ssm and register_oidc_client scripts."""

from __future__ import annotations

import json
from typing import Any

import httpx

from scripts.bootstrap_ssm import (
    BootstrapConfig,
    apply_ssm_parameters,
    build_ssm_parameters,
    format_redacted_preview,
)
from scripts.register_oidc_client import (
    apply_client_registration,
    plan_client_registration,
)


class _FakeSsm:
    def __init__(self) -> None:
        self.writes: list[dict[str, Any]] = []

    def get_parameter(self, *, Name: str, WithDecryption: bool = True) -> dict[str, Any]:
        return {"Parameter": {"Name": Name, "Value": "copied-" + "tmdb-val"}}

    def put_parameter(self, *, Name: str, Value: str, Type: str, Overwrite: bool) -> dict[str, Any]:
        self.writes.append({"Name": Name, "Type": Type, "Overwrite": Overwrite, "Len": len(Value)})
        return {"Version": 1}


def test_bootstrap_ssm_redacts_secrets_and_applies_secure_strings() -> None:
    cfg = BootstrapConfig(
        database_url="postgresql+asyncpg://user:pass@ep.neon.tech/db",
        database_url_unpooled="postgresql+asyncpg://user:pass@ep-unpooled.neon.tech/db",
        tmdb_api_key="example-tmdb-value",
    )
    params = build_ssm_parameters(cfg)
    assert params["/movie-ranking-v2/prod/PUBLIC_BASE_URL"] == "https://movies.stephenmccray.com"
    preview = format_redacted_preview(params)
    assert preview["/movie-ranking-v2/prod/DATABASE_URL"].startswith("[REDACTED")
    assert preview["/movie-ranking-v2/prod/TMDB_API_KEY"].startswith("[REDACTED")
    assert preview["/movie-ranking-v2/prod/TMDB_MODE"] == "http"

    fake_ssm = _FakeSsm()
    res = apply_ssm_parameters(params, apply=True, ssm_client=fake_ssm)
    assert res["applied"] is True
    assert all(w["Type"] == "SecureString" and w["Overwrite"] is True for w in fake_ssm.writes)


def test_register_oidc_client_preserves_existing_uris_and_appends_movies_2() -> None:
    plan = plan_client_registration(
        [
            {
                "client_id": "movie-ranking-web",
                "redirect_uris": ["http://localhost:5173/api/v1/auth/callback"],
            }
        ]
    )
    assert plan["action"] == "update"
    assert plan["payload"]["redirect_uris"] == [
        "http://localhost:5173/api/v1/auth/callback",
        "https://movies.stephenmccray.com/api/v1/auth/callback",
    ]
    pruned = plan_client_registration(
        [
            {
                "client_id": "movie-ranking-web",
                "redirect_uris": [
                    "http://localhost:5173/api/v1/auth/callback",
                    "https://movies-2.stephenmccray.com/api/v1/auth/callback",
                ],
            }
        ],
        replace_redirect_uris=True,
    )
    assert pruned["payload"]["redirect_uris"] == [
        "http://localhost:5173/api/v1/auth/callback",
        "https://movies.stephenmccray.com/api/v1/auth/callback",
    ]

    patched: list[dict[str, Any]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        if request.method == "GET" and request.url.path == "/v1/admin/clients":
            return httpx.Response(
                200,
                json={
                    "items": [
                        {
                            "client_id": "movie-ranking-web",
                            "redirect_uris": ["http://localhost:5173/api/v1/auth/callback"],
                        }
                    ]
                },
            )
        if request.method == "PATCH" and request.url.path == "/v1/admin/clients/movie-ranking-web":
            patched.append(json.loads(request.content.decode("utf-8")))
            return httpx.Response(200, json={"client_id": "movie-ranking-web"})
        return httpx.Response(404)

    transport = httpx.MockTransport(handler)
    with httpx.Client(base_url="https://auth.example.test", transport=transport) as client:
        out = apply_client_registration(client, admin_key="adm-" + "test", apply=True)
    assert out["applied"] is True
    assert len(patched) == 1
