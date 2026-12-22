"""Frontdoor tests for watch enrichment, tags, favorites, and rewatch exclusion (US-0030)."""

from __future__ import annotations

import httpx
import pytest
from identity_client.testing import LocalIssuer

from composition.app import create_app
from core.config import Settings


@pytest.mark.asyncio
async def test_watch_enrichment_filters_and_would_not_rewatch_exclusion(
    test_settings: Settings,
) -> None:
    issuer = LocalIssuer(
        issuer=test_settings.identity_issuer,
        audience=test_settings.identity_client_id,
    )
    app = create_app(test_settings, verifier=issuer.verifier())
    sam_headers = {"Authorization": f"Bearer {issuer.mint_token(sub='usr_sam')}"}

    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    ) as client:
        # 1. Default 2-tap quick-add works unchanged without optional enrichment fields
        quick = await client.post(
            "/api/v1/library/watches",
            json={"tmdb_id": 693134, "rating": 5},
            headers=sam_headers,
        )
        assert quick.status_code == 201
        q_body = quick.json()
        assert q_body["is_favorite"] is False
        assert q_body["tags"] == []
        watch_1_id = q_body["watches"][0]["id"]

        # 2. Enrich existing watch via PATCH (would_not_rewatch=True excludes from Rewatch Picker)
        patched = await client.patch(
            f"/api/v1/library/watches/{watch_1_id}",
            json={
                "notes": "Incredible theater sound design, but exhausting.",
                "would_not_rewatch": True,
                "watch_format": "home",
                "is_favorite": True,
                "tags": ["Sci-Fi", "date night"],
            },
            headers=sam_headers,
        )
        assert patched.status_code == 200
        p_body = patched.json()
        assert p_body["is_favorite"] is True
        assert p_body["tags"] == ["sci-fi", "date-night"]
        assert p_body["watches"][0]["would_not_rewatch"] is True
        assert p_body["watches"][0]["watch_format"] == "home"

        # 3. Rewatch Picker excludes entries with would_not_rewatch=True
        no_pick = await client.get("/api/v1/library/rewatch-pick", headers=sam_headers)
        assert no_pick.status_code == 404

        # 4. Log Arrival (rating 5, rewatchable) -> Rewatch Picker selects Arrival
        arrival = await client.post(
            "/api/v1/library/watches",
            json={
                "tmdb_id": 329865,
                "rating": 5,
                "watch_format": "theater",
                "tags": ["comfort-movie"],
            },
            headers=sam_headers,
        )
        assert arrival.status_code == 201
        pick = await client.get("/api/v1/library/rewatch-pick", headers=sam_headers)
        assert pick.status_code == 200
        assert pick.json()["title"] == "Arrival"

        # 5. Library filters: favorites_only, tag, exclude_would_not_rewatch
        favs = await client.get(
            "/api/v1/library/watches", params={"favorites_only": "true"}, headers=sam_headers
        )
        assert favs.status_code == 200
        assert favs.json()["total"] == 1
        assert favs.json()["items"][0]["title"] == "Dune: Part Two"

        by_tag = await client.get(
            "/api/v1/library/watches", params={"tag": "comfort-movie"}, headers=sam_headers
        )
        assert by_tag.status_code == 200
        assert by_tag.json()["total"] == 1
        assert by_tag.json()["items"][0]["title"] == "Arrival"

        # 6. Invalid and removed watch_format values rejected with 422
        for rejected_fmt in ("invalid_fmt", "imax", "streaming"):
            bad = await client.post(
                "/api/v1/library/watches",
                json={"tmdb_id": 329865, "rating": 4, "watch_format": rejected_fmt},
                headers=sam_headers,
            )
            assert bad.status_code == 422

    await app.state.engine.dispose()
