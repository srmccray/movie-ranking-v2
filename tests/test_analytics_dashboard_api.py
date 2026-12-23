"""Frontdoor API tests for M1-M7 time-scoped Bento analytics dashboard."""

from __future__ import annotations

import httpx
import pytest
from identity_client.testing import LocalIssuer

from composition.app import create_app
from core.config import Settings


@pytest.mark.asyncio
async def test_dashboard_endpoint_returns_scoped_m1_to_m7(test_settings: Settings) -> None:
    issuer = LocalIssuer(
        issuer=test_settings.identity_issuer,
        audience=test_settings.identity_client_id,
    )
    app = create_app(test_settings, verifier=issuer.verifier())
    headers = {"Authorization": f"Bearer {issuer.mint_token(sub='usr_sam')}"}

    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    ) as client:
        r1 = await client.post(
            "/api/v1/library/watches",
            json={
                "tmdb_id": 693134,
                "rating": 5,
                "watched_at": "2027-02-14T12:00:00Z",
                "watch_format": "theater",
                "is_favorite": True,
                "tags": ["sci-fi"],
                "watched_with": ["Alice"],
            },
            headers=headers,
        )
        assert r1.status_code == 201

        dash = await client.get(
            "/api/v1/analytics/dashboard",
            params={"scope": "year", "year": 2027, "today": "2027-03-01"},
            headers=headers,
        )
        assert dash.status_code == 200
        body = dash.json()
        assert body["selected_year"] == 2027
        assert 2027 in body["available_years"]
        assert body["hero"]["total_watches"] == 1
        assert body["hero"]["favorites_count"] == 1
        assert len(body["decades"]) == 1
        assert body["formats"][0]["watch_format"] == "theater"
        assert body["top_tags"][0]["tag"] == "sci-fi"
        assert body["companions"]["crew_watches"] == 1
        assert body["companions"]["companions"][0]["name"] == "Alice"
        assert any(t["watches"] >= 1 for t in body["budget_scale"]["tiers"])

    await app.state.engine.dispose()
