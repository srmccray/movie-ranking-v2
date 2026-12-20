"""Read-only v1 Neon database exporter producing a versioned JSON migration bundle."""

from __future__ import annotations

import argparse
import asyncio
import json
import sys
from datetime import date, datetime
from pathlib import Path
from typing import Any

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncConnection, create_async_engine

_SRC_DIR = Path(__file__).resolve().parent.parent / "src"
if str(_SRC_DIR) not in sys.path:
    sys.path.insert(0, str(_SRC_DIR))

from catalog.ports import MovieMetadataPort  # noqa: E402
from core.database import prepare_async_database_url  # noqa: E402
from imports.domain import (  # noqa: E402
    V1RankingRecord,
    compute_v1_checksum,
    select_best_tmdb_candidate,
)


async def _resolve_v1_user(
    conn: AsyncConnection, *, email: str | None, user_id: str | None
) -> tuple[str, str | None]:
    if user_id:
        row = (
            await conn.execute(
                text("SELECT CAST(id AS TEXT), email FROM users WHERE CAST(id AS TEXT) = :uid"),
                {"uid": user_id},
            )
        ).first()
        return user_id, str(row[1]) if row and row[1] else None

    if email:
        row = (
            await conn.execute(
                text(
                    "SELECT CAST(id AS TEXT), email FROM users "
                    "WHERE lower(email) = lower(:email)"
                ),
                {"email": email.strip()},
            )
        ).first()
        if row is None:
            raise ValueError(f"No v1 user found for email '{email}'.")
        return str(row[0]), str(row[1]) if row[1] else None

    users = (await conn.execute(text("SELECT CAST(id AS TEXT), email FROM users"))).all()
    if len(users) == 1:
        return str(users[0][0]), str(users[0][1]) if users[0][1] else None
    if len(users) == 0:
        raise ValueError("No users found in v1 database.")
    raise ValueError(
        f"Multiple users ({len(users)}) found in v1 database; pass --email or --user-id."
    )


def _parse_genre_ids(raw: object) -> list[int]:
    if isinstance(raw, list):
        return [int(g) for g in raw]
    if isinstance(raw, str) and raw.strip():
        parsed = json.loads(raw)
        if isinstance(parsed, list):
            return [int(g) for g in parsed]
    return []


def _parse_rated_at(raw: object) -> datetime:
    if isinstance(raw, datetime):
        return raw
    if isinstance(raw, str):
        return datetime.fromisoformat(raw)
    raise ValueError(f"Unsupported rated_at value: {raw!r}")
def _format_release_date(raw: object) -> str | None:
    if isinstance(raw, datetime):
        return raw.date().isoformat()
    if isinstance(raw, date):
        return raw.isoformat()
    if isinstance(raw, str) and raw.strip():
        return raw.strip()[:10]
    return None


async def export_v1_bundle(
    *,
    database_url: str,
    email: str | None = None,
    user_id: str | None = None,
    metadata_port: MovieMetadataPort | None = None,
    strict: bool = False,
) -> dict[str, Any]:
    """Read v1 movies and rankings for one user without mutating the source DB."""
    url, connect_args = prepare_async_database_url(database_url)
    engine = create_async_engine(url, connect_args=connect_args)
    try:
        async with engine.connect() as conn:
            uid, resolved_email = await _resolve_v1_user(conn, email=email, user_id=user_id)
            rows = (
                await conn.execute(
                    text(
                        """
                        SELECT m.tmdb_id, m.title, m.year, m.poster_url, m.genre_ids, m.runtime,
                               m.vote_average, m.vote_count, m.release_date, m.original_language,
                               r.rating, r.rated_at
                        FROM rankings r
                        JOIN movies m ON m.id = r.movie_id
                        WHERE CAST(r.user_id AS TEXT) = :uid
                        ORDER BY r.rated_at ASC
                        """
                    ),
                    {"uid": uid},
                )
            ).all()
    finally:
        await engine.dispose()

    movies_by_tmdb: dict[int, dict[str, object]] = {}
    rankings_payload: list[dict[str, object]] = []
    records: list[V1RankingRecord] = []
    unresolved_manual: list[dict[str, object]] = []

    for row in rows:
        raw_tmdb = row[0]
        title = str(row[1])
        year = int(row[2]) if row[2] is not None else None
        tmdb_id: int | None = int(raw_tmdb) if raw_tmdb is not None else None

        if tmdb_id is None and metadata_port is not None:
            candidates = await metadata_port.search_movies(title, page=1)
            tmdb_id = select_best_tmdb_candidate(
                title, year, [(c.tmdb_id, c.title, c.year) for c in candidates]
            )

        rated_at = _parse_rated_at(row[11])
        if tmdb_id is None:
            unresolved_manual.append(
                {
                    "title": title,
                    "year": year,
                    "rating": int(row[10]),
                    "rated_at": rated_at.isoformat(),
                }
            )
            continue

        movies_by_tmdb[tmdb_id] = {
            "tmdb_id": tmdb_id,
            "title": title,
            "year": year,
            "poster_url": row[3],
            "genre_ids": _parse_genre_ids(row[4]),
            "runtime_minutes": int(row[5]) if row[5] is not None else None,
            "vote_average": float(row[6]) if row[6] is not None else None,
            "vote_count": int(row[7]) if row[7] is not None else None,
            "release_date": _format_release_date(row[8]),
            "original_language": row[9],
        }
        rating = int(row[10])
        rankings_payload.append(
            {"tmdb_id": tmdb_id, "rating": rating, "rated_at": rated_at.isoformat()}
        )
        records.append(V1RankingRecord(tmdb_id=tmdb_id, rating=rating, rated_at=rated_at))

    if strict and unresolved_manual:
        raise ValueError(
            f"{len(unresolved_manual)} manual v1 movie(s) lack a tmdb_id and could not be resolved."
        )

    movies_list = list(movies_by_tmdb.values())
    return {
        "manifest": {
            "version": "1.0",
            "movie_count": len(movies_list),
            "ranking_count": len(rankings_payload),
            "sha256_checksum": compute_v1_checksum(records),
        },
        "source_user": {"id": uid, "email": resolved_email},
        "unresolved_manual_movies": unresolved_manual,
        "movies": movies_list,
        "rankings": rankings_payload,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Export v1 ratings to a versioned JSON bundle.")
    parser.add_argument("--database-url", required=True)
    parser.add_argument("--email", default=None)
    parser.add_argument("--user-id", default=None)
    parser.add_argument("--out", required=True)
    args = parser.parse_args(argv)

    bundle = asyncio.run(
        export_v1_bundle(database_url=args.database_url, email=args.email, user_id=args.user_id)
    )
    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(bundle, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(f"Exported v1 bundle to {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
