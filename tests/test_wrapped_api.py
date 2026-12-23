"""Blackbox frontdoor HTTP tests for GET /api/v1/analytics/wrapped (US-0032)."""

from __future__ import annotations

import httpx
import pytest
from identity_client.testing import LocalIssuer

from composition.app import create_app
from core.config import Settings


@pytest.mark.asyncio
async def test_wrapped_api_default_latest_year_all_time_and_owner_isolation(
    test_settings: Settings,
) -> None:
    issuer = LocalIssuer(
        issuer=test_settings.identity_issuer,
        audience=test_settings.identity_client_id,
    )
    app = create_app(test_settings, verifier=issuer.verifier())
    sam_headers = {"Authorization": f"Bearer {issuer.mint_token(sub='usr_sam')}"}
    bob_headers = {"Authorization": f"Bearer {issuer.mint_token(sub='usr_bob')}"}

    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    ) as client:
        # Empty library
        empty = await client.get("/api/v1/analytics/wrapped", headers=sam_headers)
        assert empty.status_code == 200
        assert empty.json()["total_watches"] == 0
        assert empty.json()["slides_available"] == []

        # Sam logs 2025 Arrival & 2026 Dune: Part Two (with theater + favorite)
        await client.post(
            "/api/v1/library/watches",
            json={"tmdb_id": 329865, "rating": 5, "watched_at": "2025-05-10T12:00:00Z"},
            headers=sam_headers,
        )
        await client.post(
            "/api/v1/library/watches",
            json={
                "tmdb_id": 693134,
                "rating": 5,
                "watched_at": "2026-08-14T12:00:00Z",
                "watch_format": "theater",
                "is_favorite": True,
                "watched_with": ["Alice"],
                "tags": ["imax"],
            },
            headers=sam_headers,
        )

        # Default picks latest active year (2026) and handles sparse 1-watch year cleanly
        latest = await client.get("/api/v1/analytics/wrapped", headers=sam_headers)
        assert latest.status_code == 200
        l_body = latest.json()
        assert l_body["selected_year"] == 2026
        assert l_body["available_years"] == [2026, 2025]
        assert l_body["total_watches"] == 1
        assert l_body["era_span"] is None
        assert l_body["first_watch"]["title"] == "Dune: Part Two"
        assert l_body["latest_watch"]["title"] == "Dune: Part Two"
        assert len(l_body["opening_posters"]) == 1
        assert len(l_body["top_genre_posters"]) >= 1
        assert l_body["genres"][0]["representative_title"] == "Dune: Part Two"
        assert len(l_body["top_directors"][0]["sample_movies"]) >= 1
        assert l_body["hits"]["five_star_count"] == 1
        assert l_body["crew"]["top_companion"]["name"] == "Alice"
        assert l_body["world_passport"]["language_count"] >= 1
        assert l_body["format_breakdown"] == [{"watch_format": "theater", "count": 1}]

        # All-Time spans both 2016 (Arrival) and 2024 (Dune: Part Two)
        all_time = await client.get(
            "/api/v1/analytics/wrapped", params={"scope": "all"}, headers=sam_headers
        )
        assert all_time.status_code == 200
        a_body = all_time.json()
        assert a_body["selected_year"] is None
        assert a_body["total_watches"] == 2
        assert a_body["era_span"]["oldest_year"] == 2016
        assert a_body["era_span"]["newest_year"] == 2024

        # Owner isolation for Bob
        bob_wrapped = await client.get("/api/v1/analytics/wrapped", headers=bob_headers)
        assert bob_wrapped.status_code == 200
        assert bob_wrapped.json()["total_watches"] == 0

    await app.state.engine.dispose()
