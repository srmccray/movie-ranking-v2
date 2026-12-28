"""Frontdoor API tests for Missing Details backfill filters (PRD-0015, TASK-0156)."""

from __future__ import annotations

import httpx
import pytest


@pytest.mark.asyncio
async def test_missing_details_filters_surface_unenriched_and_undated_watches(
    auth_client: httpx.AsyncClient,
    sam_headers: dict[str, str],
) -> None:
    # Fully enriched watch
    full_resp = await auth_client.post(
        "/api/v1/library/watches",
        headers=sam_headers,
        json={
            "tmdb_id": 693134,
            "rating": 4.5,
            "watched_at": "2026-12-10T20:00:00Z",
            "has_exact_date": True,
            "watch_format": "theater",
            "watch_platform": "IMAX",
            "standout_aspects": ["visuals"],
            "watched_with": ["Alice"],
            "notes": "Great theater experience.",
        },
    )
    assert full_resp.status_code == 201

    # Unenriched undated watch missing format, platform, companions, and notes/aspects
    sparse_resp = await auth_client.post(
        "/api/v1/library/watches",
        headers=sam_headers,
        json={
            "tmdb_id": 329865,
            "rating": 4.0,
            "watched_at": "2020-01-01T00:00:00Z",
            "has_exact_date": False,
        },
    )
    assert sparse_resp.status_code == 201

    for missing_kind in (
        "format",
        "platform",
        "companions",
        "notes_or_aspects",
        "undated_or_migrated",
    ):
        resp = await auth_client.get(
            f"/api/v1/library/watches?missing={missing_kind}",
            headers=sam_headers,
        )
        assert resp.status_code == 200, missing_kind
        items = resp.json()["items"]
        assert [item["tmdb_id"] for item in items] == [329865], missing_kind
