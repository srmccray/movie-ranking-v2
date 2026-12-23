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


def _clean_str(raw: object) -> str | None:
    if isinstance(raw, str):
        stripped = raw.strip()
        return stripped or None
    return None


def _extract_credits(item: dict[str, object]) -> tuple[str | None, tuple[str, ...]]:
    credits = item.get("credits")
    if not isinstance(credits, dict):
        return None, ()
    crew = credits.get("crew")
    directors: list[str] = []
    if isinstance(crew, list):
        for member in crew:
            if isinstance(member, dict) and member.get("job") == "Director":
                name = _clean_str(member.get("name"))
                if name and name not in directors:
                    directors.append(name)
    cast = credits.get("cast")
    cast_pairs: list[tuple[int, str]] = []
    if isinstance(cast, list):
        for idx, member in enumerate(cast):
            if isinstance(member, dict):
                name = _clean_str(member.get("name"))
                if name:
                    order_raw = member.get("order")
                    order = order_raw if isinstance(order_raw, int) else idx
                    cast_pairs.append((order, name))
    cast_pairs.sort(key=lambda pair: pair[0])
    top_cast = tuple(name for _, name in cast_pairs[:5])
    return (", ".join(directors) if directors else None), top_cast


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
    poster_path = _clean_str(item.get("poster_path"))
    poster_url = f"https://image.tmdb.org/t/p/w500{poster_path}" if poster_path else None
    backdrop_path = _clean_str(item.get("backdrop_path"))
    backdrop_url = f"https://image.tmdb.org/t/p/w780{backdrop_path}" if backdrop_path else None
    runtime_val = item.get("runtime")
    vote_val = item.get("vote_average")
    vote_count_val = item.get("vote_count")
    budget_val = item.get("budget")
    revenue_val = item.get("revenue")
    director, top_cast = _extract_credits(item)
    return CatalogMovie(
        tmdb_id=int(str(item["id"])),
        title=str(item.get("title") or "Untitled"),
        year=rel.year if rel else None,
        poster_url=poster_url,
        genre_ids=genre_ids,
        release_date=rel,
        runtime_minutes=(
            int(runtime_val) if isinstance(runtime_val, int) and runtime_val > 0 else None
        ),
        vote_average=float(vote_val) if isinstance(vote_val, (int, float)) else None,
        original_language=_clean_str(item.get("original_language")),
        vote_count=int(vote_count_val) if isinstance(vote_count_val, int) else None,
        overview=_clean_str(item.get("overview")),
        tagline=_clean_str(item.get("tagline")),
        backdrop_url=backdrop_url,
        imdb_id=_clean_str(item.get("imdb_id")),
        budget=int(budget_val) if isinstance(budget_val, int) and budget_val > 0 else None,
        revenue=int(revenue_val) if isinstance(revenue_val, int) and revenue_val > 0 else None,
        director=director,
        top_cast=top_cast,
    )


class TmdbMovieMetadataAdapter:
    """Async httpx client for The Movie Database (TMDB) v3 API."""

    def __init__(
        self,
        api_key: str,
        *,
        base_url: str = "https://api.themoviedb.org/3",
        transport: httpx.AsyncBaseTransport | None = None,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        self._api_key = api_key
        self._base_url = base_url.rstrip("/")
        self._transport = transport
        self._http_client = http_client
        self._owned_client: httpx.AsyncClient | None = None

    def _get_client(self) -> httpx.AsyncClient:
        if self._http_client is not None:
            return self._http_client
        if self._owned_client is None or self._owned_client.is_closed:
            self._owned_client = httpx.AsyncClient(
                base_url=self._base_url,
                transport=self._transport,
                timeout=10.0,
            )
        return self._owned_client

    async def aclose(self) -> None:
        """Close the internally managed httpx.AsyncClient if created."""
        if self._owned_client is not None and not self._owned_client.is_closed:
            await self._owned_client.aclose()
            self._owned_client = None

    async def search_movies(self, query: str, page: int = 1) -> list[CatalogMovie]:
        cleaned = query.strip()
        if not cleaned:
            return []
        client = self._get_client()
        resp = await client.get(
            "/search/movie",
            params={"api_key": self._api_key, "query": cleaned, "page": page},
        )
        resp.raise_for_status()
        results = resp.json().get("results", [])
        return [_to_catalog_movie(item) for item in results if isinstance(item, dict)]

    async def get_movie(self, tmdb_id: int) -> CatalogMovie | None:
        client = self._get_client()
        resp = await client.get(
            f"/movie/{tmdb_id}",
            params={"api_key": self._api_key, "append_to_response": "credits"},
        )
        if resp.status_code == 404:
            return None
        resp.raise_for_status()
        payload = resp.json()
        return _to_catalog_movie(payload) if isinstance(payload, dict) else None
