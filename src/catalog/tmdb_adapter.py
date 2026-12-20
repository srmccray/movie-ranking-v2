"""Production TMDB v3 HTTP adapter for MovieMetadataPort."""

from __future__ import annotations

from datetime import date

import httpx

from catalog.domain import CatalogMovie


def _parse_date(raw: object) -> date | None:
    if not isinstance(raw, str) or len(raw) < 10:
        return None
    try:
        return date.fromisoformat(raw[:10])
    except ValueError:
        return None


def _to_catalog_movie(item: dict[str, object]) -> CatalogMovie:
    rel = _parse_date(item.get("release_date"))
    raw_genres = item.get("genre_ids")
    raw_genre_objs = item.get("genres")
    if isinstance(raw_genres, list):
        genre_ids = tuple(int(g) for g in raw_genres if isinstance(g, int))
    elif isinstance(raw_genre_objs, list):
        genre_ids = tuple(int(g["id"]) for g in raw_genre_objs if isinstance(g, dict) and "id" in g)
    else:
        genre_ids = ()
    poster_path = item.get("poster_path")
    poster_url = (
        f"https://image.tmdb.org/t/p/w500{poster_path}"
        if isinstance(poster_path, str) and poster_path
        else None
    )
    runtime_val = item.get("runtime")
    vote_val = item.get("vote_average")
    return CatalogMovie(
        tmdb_id=int(str(item["id"])),
        title=str(item.get("title") or "Untitled"),
        year=rel.year if rel else None,
        poster_url=poster_url,
        genre_ids=genre_ids,
        release_date=rel,
        runtime_minutes=int(runtime_val) if isinstance(runtime_val, int) else None,
        vote_average=float(vote_val) if isinstance(vote_val, (int, float)) else None,
        original_language=(
            str(item["original_language"]) if item.get("original_language") else None
        ),
    )


class TmdbMovieMetadataAdapter:
    """Async httpx client for The Movie Database (TMDB) v3 API."""

    def __init__(
        self,
        api_key: str,
        *,
        base_url: str = "https://api.themoviedb.org/3",
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self._api_key = api_key
        self._base_url = base_url.rstrip("/")
        self._transport = transport

    async def search_movies(self, query: str, page: int = 1) -> list[CatalogMovie]:
        cleaned = query.strip()
        if not cleaned:
            return []
        async with httpx.AsyncClient(
            base_url=self._base_url, transport=self._transport, timeout=10.0
        ) as client:
            resp = await client.get(
                "/search/movie",
                params={"api_key": self._api_key, "query": cleaned, "page": page},
            )
            resp.raise_for_status()
            results = resp.json().get("results", [])
        return [_to_catalog_movie(item) for item in results if isinstance(item, dict)]

    async def get_movie(self, tmdb_id: int) -> CatalogMovie | None:
        async with httpx.AsyncClient(
            base_url=self._base_url, transport=self._transport, timeout=10.0
        ) as client:
            resp = await client.get(
                f"/movie/{tmdb_id}",
                params={"api_key": self._api_key},
            )
            if resp.status_code == 404:
                return None
            resp.raise_for_status()
            payload = resp.json()
        return _to_catalog_movie(payload) if isinstance(payload, dict) else None
