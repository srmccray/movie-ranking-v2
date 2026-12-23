"""BDD tests for catalog search, WatchEvent library, and purge (US-0002..0004, US-0012)."""

from __future__ import annotations

from typing import Any

import httpx
from identity_client.testing import sign_test_webhook
from pytest_bdd import given, scenarios, then, when

from core.config import Settings

scenarios("features/watch_library.feature")


@given("an authenticated owner Sam with an empty library", target_fixture="ctx")
def given_sam_empty(bdd_auth_ctx: dict[str, Any]) -> dict[str, Any]:
    return bdd_auth_ctx


@when('Sam searches for "Dune" and logs Dune: Part Two on 2025-01-10 with rating 5')
def when_search_and_log(ctx: dict[str, Any]) -> None:
    client = ctx["client"]
    headers = ctx["sam_headers"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(headers, dict)
    search_resp = ctx["run"](
        client.get("/api/v1/movies/search", params={"q": "Dune"}, headers=headers)
    )
    assert search_resp.status_code == 200
    tmdb_id = search_resp.json()["results"][0]["tmdb_id"]
    ctx["tmdb_id"] = tmdb_id

    log_resp = ctx["run"](
        client.post(
            "/api/v1/library/watches",
            json={"tmdb_id": tmdb_id, "rating": 5, "watched_at": "2025-01-10T20:00:00Z"},
            headers=headers,
        )
    )
    assert log_resp.status_code == 201
    ctx["entry_id"] = log_resp.json()["id"]


@when("Sam records a rewatch of Dune: Part Two on 2026-12-19 with rating 4")
def when_rewatch(ctx: dict[str, Any]) -> None:
    client = ctx["client"]
    headers = ctx["sam_headers"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(headers, dict)
    resp = ctx["run"](
        client.post(
            "/api/v1/library/watches",
            json={
                "tmdb_id": ctx["tmdb_id"],
                "rating": 4,
                "watched_at": "2026-12-19T21:00:00Z",
            },
            headers=headers,
        )
    )
    assert resp.status_code == 201
    ctx["rewatch_resp"] = resp.json()


@then("Sam's library entry shows current_rating 4 and watch_count 2")
def then_entry_updated(ctx: dict[str, Any]) -> None:
    data = ctx["rewatch_resp"]
    assert isinstance(data, dict)
    assert data["current_rating"] == 4
    assert data["watch_count"] == 2
    assert len(data["watches"]) == 2
    assert data["watches"][0]["rating"] == 4
    assert data["watches"][1]["rating"] == 5


@then("GET /api/v1/library/watches returns 2 watch tiles with watch_number 2 and 1")
def then_watches_feed_has_two_tiles(ctx: dict[str, Any]) -> None:
    client = ctx["client"]
    headers = ctx["sam_headers"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(headers, dict)
    resp = ctx["run"](client.get("/api/v1/library/watches", headers=headers))
    assert resp.status_code == 200
    payload = resp.json()
    assert payload["total"] == 2
    assert [item["watch_number"] for item in payload["items"]] == [2, 1]
    assert [item["rating"] for item in payload["items"]] == [4, 5]


@then("rich TMDB stats including runtime, director, cast, and budget are persisted")
def then_rich_stats_persisted(ctx: dict[str, Any]) -> None:
    data = ctx["rewatch_resp"]
    assert isinstance(data, dict)
    assert data["runtime_minutes"] == 166
    assert data["director"] == "Denis Villeneuve"
    assert "Timothee Chalamet" in data["top_cast"]
    assert data["budget"] == 190_000_000
    assert data["revenue"] == 714_000_000
    assert data["imdb_id"] == "tt0693134"


@then("editing the earlier watch rating to 3 keeps watch_count 2")
def then_edit_earlier_watch(ctx: dict[str, Any]) -> None:
    client = ctx["client"]
    headers = ctx["sam_headers"]
    data = ctx["rewatch_resp"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(headers, dict)
    assert isinstance(data, dict)
    earlier_id = data["watches"][1]["id"]
    resp = ctx["run"](
        client.patch(
            f"/api/v1/library/watches/{earlier_id}",
            json={"rating": 3},
            headers=headers,
        )
    )
    assert resp.status_code == 200
    assert resp.json()["watch_count"] == 2
    assert resp.json()["current_rating"] == 4
    assert resp.json()["watches"][1]["rating"] == 3


@then('catalog search for "Dune" shows watch_count 2 and current_rating 4')
def then_search_reflects_library(ctx: dict[str, Any]) -> None:
    client = ctx["client"]
    headers = ctx["sam_headers"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(headers, dict)
    resp = ctx["run"](
        client.get("/api/v1/movies/search", params={"q": "Dune"}, headers=headers)
    )
    assert resp.status_code == 200
    first = resp.json()["results"][0]
    assert first["watch_count"] == 2
    assert first["current_rating"] == 4


@given("Sam has logged 3 movies and another user Bob has logged 1 movie", target_fixture="iso_ctx")
def given_two_owners(bdd_auth_ctx: dict[str, Any]) -> dict[str, Any]:
    client = bdd_auth_ctx["client"]
    sam_h = bdd_auth_ctx["sam_headers"]
    bob_h = bdd_auth_ctx["bob_headers"]
    assert isinstance(client, httpx.AsyncClient)
    assert isinstance(sam_h, dict) and isinstance(bob_h, dict)
    for tmdb_id, rating, extra in [
        (693134, 5, {"tags": ["sci-fi"], "watched_with": ["Alice"]}),
        (329865, 4, {"tags": ["sci-fi"], "watched_with": ["Alice", "Bob"]}),
        (496243, 5, {"tags": ["thriller"]}),
    ]:
        r = bdd_auth_ctx["run"](
            client.post(
                "/api/v1/library/watches",
                json={"tmdb_id": tmdb_id, "rating": rating, **extra},
                headers=sam_h,
            )
        )
        assert r.status_code == 201
    rb = bdd_auth_ctx["run"](
        client.post(
            "/api/v1/library/watches",
            json={"tmdb_id": 238, "rating": 5, "tags": ["bob-only"], "watched_with": ["Eve"]},
            headers=bob_h,
        )
    )
    assert rb.status_code == 201
    return bdd_auth_ctx


@when("Sam lists GET /api/v1/library/watches with page_size 2")
def when_sam_pages(iso_ctx: dict[str, Any]) -> None:
    client = iso_ctx["client"]
    sam_h = iso_ctx["sam_headers"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(sam_h, dict)
    iso_ctx["p1"] = iso_ctx["run"](
        client.get("/api/v1/library/watches", params={"page": 1, "page_size": 2}, headers=sam_h)
    ).json()
    iso_ctx["p2"] = iso_ctx["run"](
        client.get("/api/v1/library/watches", params={"page": 2, "page_size": 2}, headers=sam_h)
    ).json()


@then("page 1 returns 2 items, page 2 returns 1 item, and Bob's movie is excluded")
def then_pages_isolated(iso_ctx: dict[str, Any]) -> None:
    p1 = iso_ctx["p1"]
    p2 = iso_ctx["p2"]
    assert isinstance(p1, dict) and isinstance(p2, dict)
    assert p1["total"] == 3 and len(p1["items"]) == 2
    assert p2["total"] == 3 and len(p2["items"]) == 1
    ids = {i["tmdb_id"] for i in p1["items"] + p2["items"]}
    assert 238 not in ids


@when("Sam queries GET /api/v1/library/vocabulary")
def when_sam_vocab(iso_ctx: dict[str, Any]) -> None:
    client = iso_ctx["client"]
    sam_h = iso_ctx["sam_headers"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(sam_h, dict)
    iso_ctx["vocab"] = iso_ctx["run"](
        client.get("/api/v1/library/vocabulary", headers=sam_h)
    ).json()


@then("Sam sees only Sam's tags and companions ordered by frequency")
def then_sam_vocab(iso_ctx: dict[str, Any]) -> None:
    vocab = iso_ctx["vocab"]
    assert isinstance(vocab, dict)
    assert vocab["tags"] == [{"value": "sci-fi", "count": 2}, {"value": "thriller", "count": 1}]
    assert vocab["watched_with"] == [{"value": "Alice", "count": 2}, {"value": "Bob", "count": 1}]


@when("identity-service delivers a signed user.deleted webhook for Sam")
def when_delete_sam(iso_ctx: dict[str, Any]) -> None:
    client = iso_ctx["client"]
    settings = iso_ctx["settings"]
    assert isinstance(client, httpx.AsyncClient) and isinstance(settings, Settings)
    body, headers = sign_test_webhook(
        settings.identity_webhook_secret,
        "user.deleted",
        {"user_id": "usr_sam"},
        event_id="evt_purge_sam",
    )
    resp = iso_ctx["run"](
        client.post("/api/v1/webhooks/identity", content=body, headers=headers)
    )
    assert resp.status_code == 200
    assert resp.json()["purged_rows"] == 6


@then("Sam's library is empty while Bob's movie remains intact")
def then_sam_purged_bob_intact(iso_ctx: dict[str, Any]) -> None:
    client = iso_ctx["client"]
    sam_h = iso_ctx["sam_headers"]
    bob_h = iso_ctx["bob_headers"]
    assert isinstance(client, httpx.AsyncClient)
    assert isinstance(sam_h, dict) and isinstance(bob_h, dict)
    sam_lib = iso_ctx["run"](client.get("/api/v1/library/watches", headers=sam_h)).json()
    bob_lib = iso_ctx["run"](client.get("/api/v1/library/watches", headers=bob_h)).json()
    assert sam_lib["total"] == 0
    assert bob_lib["total"] == 1
