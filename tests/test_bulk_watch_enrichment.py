"""Blackbox frontdoor tests for PATCH /api/v1/library/watches/bulk (TASK-0056)."""

from __future__ import annotations

import httpx
import pytest


@pytest.mark.asyncio
async def test_bulk_edit_watches_atomic_and_owner_isolated(
    auth_client: httpx.AsyncClient,
    sam_headers: dict[str, str],
    bob_headers: dict[str, str],
) -> None:
    r1 = await auth_client.post(
        "/api/v1/library/watches",
        json={"tmdb_id": 693134, "rating": 5, "tags": ["sci-fi"]},
        headers=sam_headers,
    )
    r2 = await auth_client.post(
        "/api/v1/library/watches",
        json={"tmdb_id": 693134, "rating": 4, "watched_at": "2026-12-01T12:00:00Z"},
        headers=sam_headers,
    )
    r_bob = await auth_client.post(
        "/api/v1/library/watches",
        json={"tmdb_id": 329865, "rating": 3},
        headers=bob_headers,
    )
    assert r1.status_code == 201 and r2.status_code == 201 and r_bob.status_code == 201
    w1 = r1.json()["watches"][0]["id"]
    w2 = r2.json()["watches"][1]["id"]
    w_bob = r_bob.json()["watches"][0]["id"]

    # Cross-owner watch ID in batch rejects the whole batch
    cross = await auth_client.patch(
        "/api/v1/library/watches/bulk",
        json={"watch_ids": [w1, w_bob], "watch_format": "theater"},
        headers=sam_headers,
    )
    assert cross.status_code == 404

    # Same-entry rewatches deduplicated & updated transactionally
    ok = await auth_client.patch(
        "/api/v1/library/watches/bulk",
        json={
            "watch_ids": [w1, w2],
            "watch_format": "theater",
            "add_tags": ["imax", "sci-fi"],
            "add_watched_with": ["Alice"],
            "is_favorite": True,
        },
        headers=sam_headers,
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
