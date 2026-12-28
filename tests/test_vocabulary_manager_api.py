"""Frontdoor API tests for transactional People & Tag vocabulary hygiene (PRD-0015, TASK-0155)."""

from __future__ import annotations

import httpx
import pytest


@pytest.mark.asyncio
async def test_vocabulary_rename_merge_and_delete_updates_movies_and_watchlist(
    auth_client: httpx.AsyncClient,
    sam_headers: dict[str, str],
    bob_headers: dict[str, str],
) -> None:
    # Sam logs a watch with typo person "alice" and tag "scifi"
    watch_resp = await auth_client.post(
        "/api/v1/library/watches",
        headers=sam_headers,
        json={
            "tmdb_id": 693134,
            "rating": 4.5,
            "watched_with": ["alice", "Bob"],
            "tags": ["scifi", "sci-fi"],
        },
    )
    assert watch_resp.status_code == 201

    # Sam adds a watchlist item with recommender "alice" and tag "scifi"
    wl_resp = await auth_client.post(
        "/api/v1/library/watchlist",
        headers=sam_headers,
        json={
            "tmdb_id": 329865,
            "recommended_by": ["alice"],
            "tags": ["scifi"],
        },
    )
    assert wl_resp.status_code == 201

    # Bob also uses "alice" and "scifi" -> must stay untouched by Sam's mutations
    bob_resp = await auth_client.post(
        "/api/v1/library/watches",
        headers=bob_headers,
        json={"tmdb_id": 693134, "rating": 4.0, "watched_with": ["alice"], "tags": ["scifi"]},
    )
    assert bob_resp.status_code == 201

    # Case-only person rename: "alice" -> "Alice"
    rename_person = await auth_client.post(
        "/api/v1/library/vocabulary/rename",
        headers=sam_headers,
        json={"kind": "person", "source": "alice", "target": "Alice"},
    )
    assert rename_person.status_code == 200
    rp_body = rename_person.json()
    assert rp_body["updated_watches"] == 1
    assert rp_body["updated_watchlist_entries"] == 1
    assert rp_body["total_updated"] == 2
    assert any(
        item["value"] == "Alice" and item["count"] == 2
        for item in rp_body["vocabulary"]["watched_with"]
    )

    # Merge tag "scifi" -> "sci-fi" without duplicating "sci-fi" on library entry
    merge_tag = await auth_client.post(
        "/api/v1/library/vocabulary/rename",
        headers=sam_headers,
        json={"kind": "tag", "source": "scifi", "target": "sci-fi"},
    )
    assert merge_tag.status_code == 200
    mt_body = merge_tag.json()
    assert mt_body["updated_library_entries"] == 1
    assert mt_body["updated_watchlist_entries"] == 1
    assert [t["value"] for t in mt_body["vocabulary"]["tags"]] == ["sci-fi"]

    # Delete tag "sci-fi" across Movies & Watchlist
    del_tag = await auth_client.post(
        "/api/v1/library/vocabulary/delete",
        headers=sam_headers,
        json={"kind": "tag", "value": "sci-fi"},
    )
    assert del_tag.status_code == 200
    assert del_tag.json()["total_updated"] == 2
    assert del_tag.json()["vocabulary"]["tags"] == []

    # Invalid empty token returns 422
    bad = await auth_client.post(
        "/api/v1/library/vocabulary/rename",
        headers=sam_headers,
        json={"kind": "tag", "source": "   ", "target": "noir"},
    )
    assert bad.status_code == 422

    # Bob's data remains untouched
    bob_vocab = await auth_client.get("/api/v1/library/vocabulary", headers=bob_headers)
    assert bob_vocab.status_code == 200
    assert bob_vocab.json()["watched_with"][0]["value"] == "alice"
    assert bob_vocab.json()["tags"][0]["value"] == "scifi"
