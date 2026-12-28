"""HTTPX blackbox tests for PATCH /api/v1/library/watchlist/bulk."""

from __future__ import annotations

import pytest
from httpx import AsyncClient


async def _add_watchlist_item(
    client: AsyncClient,
    headers: dict[str, str],
    *,
    tmdb_id: int,
    recommended_by: list[str] | None = None,
    tags: list[str] | None = None,
) -> dict[str, object]:
    response = await client.post(
        "/api/v1/library/watchlist",
        headers=headers,
        json={
            "tmdb_id": tmdb_id,
            "recommended_by": recommended_by or [],
            "tags": tags or [],
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


@pytest.mark.asyncio
async def test_bulk_watchlist_enrichment_merges_and_deletes_atomically(
    auth_client: AsyncClient,
    sam_headers: dict[str, str],
    bob_headers: dict[str, str],
) -> None:
    first = await _add_watchlist_item(
        auth_client,
        sam_headers,
        tmdb_id=693134,
        recommended_by=["Maya"],
        tags=["festival"],
    )
    second = await _add_watchlist_item(
        auth_client,
        sam_headers,
        tmdb_id=872585,
        recommended_by=["Sam"],
        tags=["drama"],
    )
    foreign = await _add_watchlist_item(
        auth_client,
        bob_headers,
        tmdb_id=693134,
        recommended_by=["Alex"],
    )

    bad_empty = await auth_client.patch(
        "/api/v1/library/watchlist/bulk",
        headers=sam_headers,
        json={"watchlist_ids": [first["id"]]},
    )
    assert bad_empty.status_code == 422

    cross_owner = await auth_client.patch(
        "/api/v1/library/watchlist/bulk",
        headers=sam_headers,
        json={"watchlist_ids": [first["id"], foreign["id"]], "add_tags": ["priority"]},
    )
    assert cross_owner.status_code == 404

    enrich_resp = await auth_client.patch(
        "/api/v1/library/watchlist/bulk",
        headers=sam_headers,
        json={
            "watchlist_ids": [first["id"], second["id"]],
            "add_recommended_by": ["Maya", "Jordan"],
            "add_tags": ["weekend"],
        },
    )
    assert enrich_resp.status_code == 200, enrich_resp.text
    assert enrich_resp.json() == {"updated_count": 2, "deleted_count": 0}

    feed = await auth_client.get("/api/v1/library/watchlist", headers=sam_headers)
    assert feed.status_code == 200
    items_by_id = {item["id"]: item for item in feed.json()["items"]}
    assert items_by_id[first["id"]]["recommended_by"] == ["Maya", "Jordan"]
    assert items_by_id[first["id"]]["tags"] == ["festival", "weekend"]
    assert items_by_id[second["id"]]["recommended_by"] == ["Sam", "Maya", "Jordan"]
    assert items_by_id[second["id"]]["tags"] == ["drama", "weekend"]

    delete_resp = await auth_client.patch(
        "/api/v1/library/watchlist/bulk",
        headers=sam_headers,
        json={"watchlist_ids": [first["id"], second["id"]], "delete": True},
    )
    assert delete_resp.status_code == 200, delete_resp.text
    assert delete_resp.json() == {"updated_count": 0, "deleted_count": 2}

    after_delete = await auth_client.get("/api/v1/library/watchlist", headers=sam_headers)
    assert after_delete.status_code == 200
    assert after_delete.json()["total"] == 0
