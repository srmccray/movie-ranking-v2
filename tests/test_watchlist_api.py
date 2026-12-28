"""Blackbox frontdoor tests for Watchlist CRUD, catalog overlay, and tag carry-over (US-0135)."""

from __future__ import annotations

import httpx
import pytest
from identity_client.testing import sign_test_webhook

from core.config import Settings


@pytest.mark.asyncio
async def test_watchlist_crud_merge_and_already_watched_guard(
    auth_client: httpx.AsyncClient,
    sam_headers: dict[str, str],
    bob_headers: dict[str, str],
) -> None:
    # Create Watchlist entry (Dune: Part Two, tmdb_id=693134)
    created = await auth_client.post(
        "/api/v1/library/watchlist",
        json={
            "tmdb_id": 693134,
            "recommended_at": "2026-12-15T12:00:00Z",
            "recommended_by": ["Alice"],
            "tags": ["sci-fi", "imax"],
            "notes": "Must see on a big screen",
        },
        headers=sam_headers,
    )
    assert created.status_code == 201
    wl = created.json()
    assert wl["title"] == "Dune: Part Two"
    assert wl["director"] == "Denis Villeneuve"
    assert wl["recommended_by"] == ["Alice"]
    assert wl["tags"] == ["sci-fi", "imax"]
    assert wl["is_watched"] is False

    # Catalog search returns on_watchlist=True and watchlist_id
    search = await auth_client.get(
        "/api/v1/movies/search", params={"q": "Dune"}, headers=sam_headers
    )
    assert search.status_code == 200
    dune_res = next(r for r in search.json()["results"] if r["tmdb_id"] == 693134)
    assert dune_res["on_watchlist"] is True
    assert dune_res["watchlist_id"] == wl["id"]

    # Duplicate POST merges +1 Recommender and returns 200
    merged = await auth_client.post(
        "/api/v1/library/watchlist",
        json={
            "tmdb_id": 693134,
            "recommended_at": "2026-12-20T12:00:00Z",
            "recommended_by": ["alice", "Bob"],
            "tags": ["epic"],
            "notes": "",
        },
        headers=sam_headers,
    )
    assert merged.status_code == 200
    m_json = merged.json()
    assert m_json["id"] == wl["id"]
    assert m_json["recommended_by"] == ["Alice", "Bob"]
    assert m_json["tags"] == ["sci-fi", "imax", "epic"]
    assert m_json["notes"] == "Must see on a big screen"

    # PATCH updates fields & clears notes when explicitly null
    patched = await auth_client.patch(
        f"/api/v1/library/watchlist/{wl['id']}",
        json={"recommended_by": ["Charlie"], "notes": None},
        headers=sam_headers,
    )
    assert patched.status_code == 200
    assert patched.json()["recommended_by"] == ["Charlie"]
    assert patched.json()["notes"] is None

    # Owner isolation on PATCH and DELETE
    assert (
        await auth_client.patch(
            f"/api/v1/library/watchlist/{wl['id']}",
            json={"notes": "hijack"},
            headers=bob_headers,
        )
    ).status_code == 404
    assert (
        await auth_client.delete(
            f"/api/v1/library/watchlist/{wl['id']}",
            headers=bob_headers,
        )
    ).status_code == 404

    # Unknown TMDB ID -> 404; validation error -> 422
    assert (
        await auth_client.post(
            "/api/v1/library/watchlist",
            json={"tmdb_id": 99999999},
            headers=sam_headers,
        )
    ).status_code == 404
    assert (
        await auth_client.post(
            "/api/v1/library/watchlist",
            json={"tmdb_id": 329865, "notes": "x" * 1001},
            headers=sam_headers,
        )
    ).status_code == 422

    # Already-watched movie (Arrival, tmdb_id=329865) cannot be added to Watchlist -> 409
    logged = await auth_client.post(
        "/api/v1/library/watches",
        json={"tmdb_id": 329865, "rating": 5, "watched_at": "2026-12-01T12:00:00Z"},
        headers=sam_headers,
    )
    assert logged.status_code == 201
    conflict = await auth_client.post(
        "/api/v1/library/watchlist",
        json={"tmdb_id": 329865},
        headers=sam_headers,
    )
    assert conflict.status_code == 409

    # Delete Watchlist item
    deleted = await auth_client.delete(f"/api/v1/library/watchlist/{wl['id']}", headers=sam_headers)
    assert deleted.status_code == 204


@pytest.mark.asyncio
async def test_watchlist_vocabulary_tag_carryover_and_webhook_purge(
    auth_client: httpx.AsyncClient,
    test_settings: Settings,
    sam_headers: dict[str, str],
) -> None:
    wl = await auth_client.post(
        "/api/v1/library/watchlist",
        json={
            "tmdb_id": 693134,
            "recommended_by": ["Dana"],
            "tags": ["mind-bender", "weekend"],
        },
        headers=sam_headers,
    )
    assert wl.status_code == 201

    # Vocabulary pools watchlist tags/recommenders and exposes watchlist-scoped counts
    vocab = await auth_client.get("/api/v1/library/vocabulary", headers=sam_headers)
    assert vocab.status_code == 200
    v_json = vocab.json()
    assert {i["value"] for i in v_json["recommended_by"]} == {"Dana"}
    assert {i["value"] for i in v_json["watchlist_tags"]} == {"mind-bender", "weekend"}
    assert {i["value"] for i in v_json["watched_with"]} == {"Dana"}

    # Logging initial watch carries Watchlist tags onto the new LibraryEntry
    logged = await auth_client.post(
        "/api/v1/library/watches",
        json={
            "tmdb_id": 693134,
            "rating": 5,
            "watched_at": "2026-12-26T12:00:00Z",
            "tags": ["rewatchable"],
        },
        headers=sam_headers,
    )
    assert logged.status_code == 201
    assert logged.json()["tags"] == ["mind-bender", "weekend", "rewatchable"]

    # user.deleted webhook purges watchlist_entries along with library_entries
    body, headers = sign_test_webhook(
        test_settings.identity_webhook_secret,
        "user.deleted",
        {"user_id": "usr_sam"},
        event_id="evt_wl_purge",
    )
    hook = await auth_client.post("/api/v1/webhooks/identity", content=body, headers=headers)
    assert hook.status_code == 200
    assert hook.json()["purged_rows"] >= 3
