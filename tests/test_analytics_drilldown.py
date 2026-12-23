"""FastAPI frontdoor & owner-isolation tests for time-scoped analytics drill-down (US-0052)."""

from __future__ import annotations

import httpx
import pytest
from identity_client.testing import LocalIssuer

from composition.app import create_app
from core.config import Settings


@pytest.mark.asyncio
async def test_analytics_drilldown_endpoint_scopes_and_owner_isolation(
    test_settings: Settings,
) -> None:
    issuer = LocalIssuer(
        issuer=test_settings.identity_issuer,
        audience=test_settings.identity_client_id,
    )
    app = create_app(test_settings, verifier=issuer.verifier())
    sam_h = {"Authorization": f"Bearer {issuer.mint_token(sub='usr_sam')}"}
    bob_h = {"Authorization": f"Bearer {issuer.mint_token(sub='usr_bob')}"}

    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    ) as client:
        for payload in [
            {
                "tmdb_id": 693134,
                "rating": 5,
                "watched_at": "2026-12-01T20:00:00Z",
                "watch_format": "home",
                "tags": ["sci-fi"],
            },
            {
                "tmdb_id": 329865,
                "rating": 4,
                "watched_at": "2025-02-01T20:00:00Z",
                "tags": ["sci-fi"],
            },
        ]:
            assert (
                await client.post("/api/v1/library/watches", json=payload, headers=sam_h)
            ).status_code == 201
        assert (
            await client.post(
                "/api/v1/library/watches",
                json={"tmdb_id": 693134, "rating": 1, "tags": ["bob-tag"]},
                headers=bob_h,
            )
        ).status_code == 201

        all_dir = await client.get(
            "/api/v1/analytics/drilldown",
            params={"kind": "director", "value": "Denis Villeneuve", "scope": "all"},
            headers=sam_h,
        )
        assert all_dir.status_code == 200
        assert all_dir.json()["unique_movies"] == 2

        yr_dir = await client.get(
            "/api/v1/analytics/drilldown",
            params={
                "kind": "director",
                "value": "Denis Villeneuve",
                "scope": "year",
                "year": 2026,
            },
            headers=sam_h,
        )
        assert yr_dir.status_code == 200
        assert yr_dir.json()["unique_movies"] == 1
        assert yr_dir.json()["items"][0]["title"] == "Dune: Part Two"

        for params, expected_label in [
            ({"kind": "genre", "value": "878"}, "Science Fiction"),
            ({"kind": "cast", "value": "Amy Adams"}, "Amy Adams"),
            ({"kind": "decade", "value": "2020"}, "2020s"),
            ({"kind": "tag", "value": "sci-fi"}, "#sci-fi"),
            ({"kind": "day", "value": "2026-12-01"}, "Dec 1, 2026"),
            ({"kind": "rating", "value": "5"}, "5 ★ Watches"),
            ({"kind": "month", "value": "2026-12"}, "Dec 2026"),
            ({"kind": "weekday", "value": "1"}, "Tuesdays"),
            ({"kind": "format", "value": "home"}, "Home Watches"),
            ({"kind": "runtime", "value": "150m+"}, "Runtime: 150m+"),
            ({"kind": "language", "value": "en"}, "Language: EN"),
        ]:
            resp = await client.get("/api/v1/analytics/drilldown", params=params, headers=sam_h)
            assert resp.status_code == 200
            assert resp.json()["label"] == expected_label
            assert resp.json()["unique_movies"] >= 1

        iso = await client.get(
            "/api/v1/analytics/drilldown",
            params={"kind": "tag", "value": "bob-tag"},
            headers=sam_h,
        )
        assert iso.status_code == 200
        assert iso.json()["total_watches"] == 0

    await app.state.engine.dispose()
