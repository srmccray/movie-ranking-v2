"""Personal Data Vault export router returning owner-scoped JSON and RFC 4180 CSV."""

from __future__ import annotations

import csv
import io
import json
from collections.abc import Awaitable, Callable
from datetime import UTC, datetime
from typing import Any, Literal

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from catalog.models import MovieModel
from core.database import get_db_session
from core.owner import OwnerId
from library.models import LibraryEntryModel, WatchEventModel
from library.watchlist_models import WatchlistEntryModel

CSV_COLUMNS: tuple[str, ...] = (
    "record_type",
    "id",
    "tmdb_id",
    "imdb_id",
    "title",
    "year",
    "director",
    "watched_at",
    "has_exact_date",
    "rating",
    "watch_format",
    "watch_platform",
    "standout_aspects",
    "watched_with",
    "recommended_at",
    "recommended_by",
    "tags",
    "is_favorite",
    "would_not_rewatch",
    "is_watched",
    "notes",
)


def _join_list(values: list[str] | tuple[str, ...] | None) -> str:
    return "; ".join(str(v) for v in (values or ()) if str(v))


def build_export_router(current_owner_dep: Callable[..., Awaitable[OwnerId]]) -> APIRouter:
    """Create the owner-scoped Personal Data Vault export router."""
    router = APIRouter()

    @router.get(
        "/export",
        responses={
            200: {
                "description": "Downloadable JSON or RFC 4180 CSV backup of library & watchlist.",
                "content": {
                    "application/json": {},
                    "text/csv": {},
                },
            }
        },
    )
    async def export_vault(
        export_format: Literal["json", "csv"] = Query(default="json", alias="format"),
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> Response:
        entry_rows = (
            await session.execute(
                select(LibraryEntryModel, MovieModel)
                .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
                .where(LibraryEntryModel.owner_id == owner_id.value)
                .order_by(LibraryEntryModel.last_watched_at.desc(), LibraryEntryModel.id.desc())
            )
        ).all()

        watch_rows = (
            await session.execute(
                select(WatchEventModel, LibraryEntryModel, MovieModel)
                .join(LibraryEntryModel, LibraryEntryModel.id == WatchEventModel.library_entry_id)
                .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
                .where(WatchEventModel.owner_id == owner_id.value)
                .order_by(WatchEventModel.watched_at.desc(), WatchEventModel.id.desc())
            )
        ).all()

        watchlist_rows = (
            await session.execute(
                select(WatchlistEntryModel, MovieModel)
                .join(MovieModel, MovieModel.id == WatchlistEntryModel.movie_id)
                .where(WatchlistEntryModel.owner_id == owner_id.value)
                .order_by(WatchlistEntryModel.recommended_at.desc(), WatchlistEntryModel.id.desc())
            )
        ).all()

        entry_by_movie: dict[str, LibraryEntryModel] = {
            movie.id: entry for entry, movie in entry_rows
        }
        rec_by_movie: dict[str, list[str]] = {
            movie.id: list(wl.recommended_by or ()) for wl, movie in watchlist_rows
        }

        if export_format == "csv":
            buf = io.StringIO(newline="")
            writer = csv.writer(buf)
            writer.writerow(CSV_COLUMNS)
            for watch, entry, movie in watch_rows:
                writer.writerow(
                    [
                        "watch",
                        watch.id,
                        movie.tmdb_id,
                        movie.imdb_id or "",
                        movie.title,
                        movie.year if movie.year is not None else "",
                        movie.director or "",
                        watch.watched_at.isoformat(),
                        "true" if watch.has_exact_date else "false",
                        watch.rating,
                        watch.watch_format or "",
                        watch.watch_platform or "",
                        _join_list(watch.standout_aspects),
                        _join_list(watch.watched_with),
                        "",
                        _join_list(rec_by_movie.get(movie.id, ())),
                        _join_list(entry.tags),
                        "true" if entry.is_favorite else "false",
                        "true" if watch.would_not_rewatch else "false",
                        "true",
                        watch.notes or "",
                    ]
                )
            for wl, movie in watchlist_rows:
                matched_entry = entry_by_movie.get(movie.id)
                writer.writerow(
                    [
                        "watchlist",
                        wl.id,
                        movie.tmdb_id,
                        movie.imdb_id or "",
                        movie.title,
                        movie.year if movie.year is not None else "",
                        movie.director or "",
                        "",
                        "",
                        matched_entry.current_rating if matched_entry is not None else "",
                        "",
                        "",
                        "",
                        "",
                        wl.recommended_at.isoformat(),
                        _join_list(wl.recommended_by),
                        _join_list(wl.tags),
                        "false",
                        "false",
                        "true" if matched_entry is not None else "false",
                        wl.notes or "",
                    ]
                )
            return Response(
                content=buf.getvalue(),
                media_type="text/csv; charset=utf-8",
                headers={"Content-Disposition": 'attachment; filename="movie-ranking-vault.csv"'},
            )

        payload: dict[str, Any] = {
            "version": "2.0",
            "exported_at": datetime.now(UTC).isoformat(),
            "owner_id": owner_id.value,
            "counts": {
                "library_entries": len(entry_rows),
                "watches": len(watch_rows),
                "watchlist_entries": len(watchlist_rows),
            },
            "library_entries": [
                {
                    "id": entry.id,
                    "movie_id": movie.id,
                    "tmdb_id": movie.tmdb_id,
                    "imdb_id": movie.imdb_id,
                    "title": movie.title,
                    "year": movie.year,
                    "director": movie.director,
                    "current_rating": entry.current_rating,
                    "watch_count": entry.watch_count,
                    "first_watched_at": entry.first_watched_at.isoformat(),
                    "last_watched_at": entry.last_watched_at.isoformat(),
                    "is_favorite": entry.is_favorite,
                    "tags": list(entry.tags or ()),
                    "recommended_by": rec_by_movie.get(movie.id, []),
                }
                for entry, movie in entry_rows
            ],
            "watches": [
                {
                    "id": watch.id,
                    "library_entry_id": entry.id,
                    "movie_id": movie.id,
                    "tmdb_id": movie.tmdb_id,
                    "imdb_id": movie.imdb_id,
                    "title": movie.title,
                    "year": movie.year,
                    "director": movie.director,
                    "watched_at": watch.watched_at.isoformat(),
                    "has_exact_date": watch.has_exact_date,
                    "rating": watch.rating,
                    "source": watch.source,
                    "watch_format": watch.watch_format,
                    "watch_platform": watch.watch_platform,
                    "standout_aspects": list(watch.standout_aspects or ()),
                    "watched_with": list(watch.watched_with or ()),
                    "tags": list(entry.tags or ()),
                    "is_favorite": entry.is_favorite,
                    "would_not_rewatch": watch.would_not_rewatch,
                    "recommended_by": rec_by_movie.get(movie.id, []),
                    "notes": watch.notes,
                }
                for watch, entry, movie in watch_rows
            ],
            "watchlist": [
                {
                    "id": wl.id,
                    "movie_id": movie.id,
                    "tmdb_id": movie.tmdb_id,
                    "imdb_id": movie.imdb_id,
                    "title": movie.title,
                    "year": movie.year,
                    "director": movie.director,
                    "recommended_at": wl.recommended_at.isoformat(),
                    "recommended_by": list(wl.recommended_by or ()),
                    "tags": list(wl.tags or ()),
                    "notes": wl.notes,
                    "is_watched": movie.id in entry_by_movie,
                    "current_rating": (
                        entry_by_movie[movie.id].current_rating
                        if movie.id in entry_by_movie
                        else None
                    ),
                }
                for wl, movie in watchlist_rows
            ],
        }
        return Response(
            content=json.dumps(payload, indent=2),
            media_type="application/json; charset=utf-8",
            headers={"Content-Disposition": 'attachment; filename="movie-ranking-vault.json"'},
        )

    return router
