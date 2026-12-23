"""Blackbox frontdoor tests for PATCH /api/v1/library/watches/bulk (TASK-0056)."""

from __future__ import annotations

import httpx
import pytest
from identity_client.testing import LocalIssuer

from composition.app import create_app
from core.config import Settings


@pytest.mark.asyncio
async def test_bulk_edit_watches_atomic_and_owner_isolated(test_settings: Settings) -> None:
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
        r1 = await client.post(
            "/api/v1/library/watches",
            json={"tmdb_id": 693134, "rating": 5, "tags": ["sci-fi"]},
            headers=sam_h,
        )
        r2 = await client.post(
            "/api/v1/library/watches",
            json={"tmdb_id": 693134, "rating": 4, "watched_at": "2026-12-01T12:00:00Z"},
            headers=sam_h,
        )
        r_bob = await client.post(
            "/api/v1/library/watches",
            json={"tmdb_id": 329865, "rating": 3},
            headers=bob_h,
        )
        assert r1.status_code == 201 and r2.status_code == 201 and r_bob.status_code == 201
        w1 = r1.json()["watches"][0]["id"]
        w2 = r2.json()["watches"][1]["id"]
        w_bob = r_bob.json()["watches"][0]["id"]

        # Cross-owner watch ID in batch rejects the whole batch
        cross = await client.patch(
            "/api/v1/library/watches/bulk",
            json={"watch_ids": [w1, w_bob], "watch_format": "theater"},
            headers=sam_h,
        )
        assert cross.status_code == 404

        # Same-entry rewatches deduplicated & updated transactionally
        ok = await client.patch(
            "/api/v1/library/watches/bulk",
            json={
                "watch_ids": [w1, w2],
                "watch_format": "theater",
                "add_tags": ["imax", "sci-fi"],
                "add_watched_with": ["Alice"],
                "is_favorite": True,
            },
            headers=sam_h,
        )
        assert ok.status_code == 200
        body = ok.json()
        assert body["updated_count"] == 2
        assert len(body["entries"]) == 1
        entry = body["entries"][0]
        assert entry["is_favorite"] is True
        assert entry["tags"] == ["sci-fi", "imax"]
        for w in entry["watches"]:
            assert w["watch_format"] == "theater"
            assert w["watched_with"] == ["Alice"]

    await app.state.engine.dispose()
