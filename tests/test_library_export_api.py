"""Frontdoor API tests for Personal Data Vault JSON and CSV export (PRD-0015, TASK-0154)."""

from __future__ import annotations

import csv
import io

import httpx
import pytest


@pytest.mark.asyncio
async def test_export_vault_json_and_csv_include_all_fields_and_isolate_owners(
    auth_client: httpx.AsyncClient,
    sam_headers: dict[str, str],
    bob_headers: dict[str, str],
) -> None:
    unauth = await auth_client.get("/api/v1/library/export?format=json")
    assert unauth.status_code == 401

    # Log a half-star watch with platform, aspects, undated flag, companions, tags, notes
    log_resp = await auth_client.post(
        "/api/v1/library/watches",
        headers=sam_headers,
        json={
            "tmdb_id": 693134,
            "rating": 4.5,
            "watched_at": "2026-12-10T20:00:00Z",
            "has_exact_date": False,
            "watch_format": "theater",
            "watch_platform": "IMAX",
            "standout_aspects": ["visuals", "score"],
            "watched_with": ["Alice", "Bob"],
            "tags": ["sci-fi", "rewatch-worthy"],
            "is_favorite": True,
            "would_not_rewatch": False,
            "notes": "Overwhelming audio in 70mm.",
        },
    )
    assert log_resp.status_code == 201

    # Save an unwatched Watchlist entry for Sam + a separate Watchlist entry for Bob
    wl_resp = await auth_client.post(
        "/api/v1/library/watchlist",
        headers=sam_headers,
        json={
            "tmdb_id": 329865,
            "recommended_by": ["Maya"],
            "tags": ["arrival-night"],
            "notes": "Save for rainy Sunday.",
        },
    )
    assert wl_resp.status_code == 201

    other_wl = await auth_client.post(
        "/api/v1/library/watchlist",
        headers=bob_headers,
        json={"tmdb_id": 329865, "recommended_by": ["Stranger"]},
    )
    assert other_wl.status_code == 201

    # JSON export
    json_resp = await auth_client.get("/api/v1/library/export?format=json", headers=sam_headers)
    assert json_resp.status_code == 200
    assert (
        json_resp.headers["content-disposition"]
        == 'attachment; filename="movie-ranking-vault.json"'
    )
    bundle = json_resp.json()
    assert bundle["version"] == "2.0"
    assert bundle["owner_id"] == "usr_sam"
    assert bundle["counts"] == {"library_entries": 1, "watches": 1, "watchlist_entries": 1}

    watch_item = bundle["watches"][0]
    assert watch_item["rating"] == 4.5
    assert watch_item["has_exact_date"] is False
    assert watch_item["watch_format"] == "theater"
    assert watch_item["watch_platform"] == "IMAX"
    assert watch_item["standout_aspects"] == ["visuals", "score"]
    assert watch_item["watched_with"] == ["Alice", "Bob"]
    assert watch_item["tags"] == ["sci-fi", "rewatch-worthy"]
    assert watch_item["is_favorite"] is True
    assert watch_item["notes"] == "Overwhelming audio in 70mm."

    wl_item = bundle["watchlist"][0]
    assert wl_item["recommended_by"] == ["Maya"]
    assert wl_item["tags"] == ["arrival-night"]
    assert wl_item["is_watched"] is False
    assert wl_item["notes"] == "Save for rainy Sunday."

    # CSV export
    csv_resp = await auth_client.get("/api/v1/library/export?format=csv", headers=sam_headers)
    assert csv_resp.status_code == 200
    assert (
        csv_resp.headers["content-disposition"] == 'attachment; filename="movie-ranking-vault.csv"'
    )
    rows = list(csv.DictReader(io.StringIO(csv_resp.text)))
    assert len(rows) == 2
    watch_row = next(r for r in rows if r["record_type"] == "watch")
    wl_row = next(r for r in rows if r["record_type"] == "watchlist")
    assert watch_row["rating"] == "4.5"
    assert watch_row["watch_platform"] == "IMAX"
    assert watch_row["standout_aspects"] == "visuals; score"
    assert watch_row["has_exact_date"] == "false"
    assert watch_row["watched_with"] == "Alice; Bob"
    assert wl_row["recommended_by"] == "Maya"
    assert wl_row["is_watched"] == "false"

    # Invalid format returns 422
    bad_resp = await auth_client.get("/api/v1/library/export?format=xml", headers=sam_headers)
    assert bad_resp.status_code == 422
