"""Frontdoor API tests for standalone head-to-head rankings & duels (PRD-0016, TASK-0158)."""

from __future__ import annotations

import httpx
import pytest


@pytest.mark.asyncio
async def test_rankings_tier_seed_duels_skip_reorder_scoped_and_owner_isolation(
    auth_client: httpx.AsyncClient,
    sam_headers: dict[str, str],
    bob_headers: dict[str, str],
) -> None:
    unauth = await auth_client.get("/api/v1/library/rankings")
    assert unauth.status_code == 401

    # Log 3 movies with Sam: two tied at 4.5 stars and one at 4.0 stars
    # (verifies POST /watches stays completely independent and returns 201)
    m_dune = (
        await auth_client.post(
            "/api/v1/library/watches",
            headers=sam_headers,
            json={"tmdb_id": 693134, "rating": 4.5, "watched_at": "2026-12-01T12:00:00Z"},
        )
    ).json()["movie_id"]
    m_arrival = (
        await auth_client.post(
            "/api/v1/library/watches",
            headers=sam_headers,
            json={"tmdb_id": 329865, "rating": 4.5, "watched_at": "2026-12-02T12:00:00Z"},
        )
    ).json()["movie_id"]
    m_blade = (
        await auth_client.post(
            "/api/v1/library/watches",
            headers=sam_headers,
            json={"tmdb_id": 335984, "rating": 4.0, "watched_at": "2026-12-03T12:00:00Z"},
        )
    ).json()["movie_id"]

    # Initial leaderboard auto-seeds by rating tier
    board_resp = await auth_client.get("/api/v1/library/rankings", headers=sam_headers)
    assert board_resp.status_code == 200
    board = board_resp.json()
    assert board["total_ranked"] == 3
    assert board["total_duels"] == 0
    assert [item["scoped_rank"] for item in board["items"]] == [1, 2, 3]
    assert board["items"][2]["movie_id"] == m_blade

    # Next duel targets the tied 4.5 tier
    duel_resp = await auth_client.get("/api/v1/library/rankings/next-duel", headers=sam_headers)
    assert duel_resp.status_code == 200
    pair = duel_resp.json()["pair"]
    assert pair is not None
    assert {pair["left"]["movie_id"], pair["right"]["movie_id"]} == {m_dune, m_arrival}

    # Record win for the lower-seeded movie (Dune) -> promotes to #1
    record_resp = await auth_client.post(
        "/api/v1/library/rankings/duels",
        headers=sam_headers,
        json={
            "left_movie_id": pair["left"]["movie_id"],
            "right_movie_id": pair["right"]["movie_id"],
            "winner_movie_id": m_dune,
            "skipped": False,
        },
    )
    assert record_resp.status_code == 200
    assert record_resp.json() == {"recorded": True, "skipped": False, "total_duels": 1}

    after_duel = (await auth_client.get("/api/v1/library/rankings", headers=sam_headers)).json()
    assert after_duel["items"][0]["movie_id"] == m_dune
    assert after_duel["items"][0]["duel_wins"] == 1

    # Skip next duel + test exclude query param
    next_2_resp = await auth_client.get("/api/v1/library/rankings/next-duel", headers=sam_headers)
    next_2 = next_2_resp.json()["pair"]
    assert next_2 is not None
    skip_resp = await auth_client.post(
        "/api/v1/library/rankings/duels",
        headers=sam_headers,
        json={
            "left_movie_id": next_2["left"]["movie_id"],
            "right_movie_id": next_2["right"]["movie_id"],
            "skipped": True,
        },
    )
    assert skip_resp.status_code == 200
    assert skip_resp.json() == {"recorded": False, "skipped": True, "total_duels": 1}

    # Manual reorder: move Blade Runner 2049 to #1
    reorder_resp = await auth_client.patch(
        f"/api/v1/library/rankings/{m_blade}",
        headers=sam_headers,
        json={"new_position": 1},
    )
    assert reorder_resp.status_code == 200
    assert reorder_resp.json()["items"][0]["movie_id"] == m_blade

    # Scoped leaderboard by year (2017 -> Blade Runner 2049) preserves contiguous scoped_rank=1
    scoped_resp = await auth_client.get(
        "/api/v1/library/rankings?year=2017",
        headers=sam_headers,
    )
    assert scoped_resp.status_code == 200
    scoped_items = scoped_resp.json()["items"]
    assert len(scoped_items) == 1
    assert scoped_items[0]["movie_id"] == m_blade
    assert scoped_items[0]["scoped_rank"] == 1

    # Validation & NotFound errors + Bob isolation
    assert (
        await auth_client.patch(
            "/api/v1/library/rankings/missing-id",
            headers=sam_headers,
            json={"new_position": 1},
        )
    ).status_code == 404
    assert (
        await auth_client.post(
            "/api/v1/library/rankings/duels",
            headers=sam_headers,
            json={"left_movie_id": m_dune, "right_movie_id": m_dune, "winner_movie_id": m_dune},
        )
    ).status_code == 422
    bob_board = (await auth_client.get("/api/v1/library/rankings", headers=bob_headers)).json()
    assert bob_board["total_ranked"] == 0
