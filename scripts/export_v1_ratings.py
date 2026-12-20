"""Read-only v1 Neon database exporter producing a versioned JSON migration bundle."""

from __future__ import annotations

import argparse
import asyncio
import json
import sys
from pathlib import Path

from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

_SRC_DIR = Path(__file__).resolve().parent.parent / "src"
if str(_SRC_DIR) not in sys.path:
    sys.path.insert(0, str(_SRC_DIR))

from core.database import prepare_async_database_url  # noqa: E402
from imports.domain import V1RankingRecord, compute_v1_checksum  # noqa: E402


async def export_v1_bundle(
    *, database_url: str, email: str | None, user_id: str | None
) -> dict[str, object]:
    """Read v1 movies and rankings for one user without mutating the source DB."""
    url, connect_args = prepare_async_database_url(database_url)
    engine = create_async_engine(url, connect_args=connect_args)
    try:
        async with engine.connect() as conn:
            if user_id:
                uid = user_id
            elif email:
                row = (
                    await conn.execute(
                        text("SELECT id::text FROM users WHERE lower(email) = lower(:email)"),
                        {"email": email.strip()},
                    )
                ).first()
                if row is None:
                    raise ValueError(f"No v1 user found for email '{email}'.")
                uid = str(row[0])
            else:
                raise ValueError("Either --email or --user-id is required.")

            rows = (
                await conn.execute(
                    text(
                        """
                        SELECT m.tmdb_id, m.title, m.year, m.poster_url, m.genre_ids, m.runtime,
                               r.rating, r.rated_at
                        FROM rankings r
                        JOIN movies m ON m.id = r.movie_id
                        WHERE r.user_id::text = :uid AND m.tmdb_id IS NOT NULL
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

    for row in rows:
        tmdb_id = int(row[0])
        movies_by_tmdb[tmdb_id] = {
            "tmdb_id": tmdb_id,
            "title": str(row[1]),
            "year": int(row[2]) if row[2] is not None else None,
            "poster_url": row[3],
            "genre_ids": list(row[4] or []),
            "runtime_minutes": int(row[5]) if row[5] is not None else None,
        }
        rating = int(row[6])
        rated_at = row[7]
        rankings_payload.append(
            {"tmdb_id": tmdb_id, "rating": rating, "rated_at": rated_at.isoformat()}
        )
        records.append(V1RankingRecord(tmdb_id=tmdb_id, rating=rating, rated_at=rated_at))

    movies_list = list(movies_by_tmdb.values())
    return {
        "manifest": {
            "version": "1.0",
            "movie_count": len(movies_list),
            "ranking_count": len(rankings_payload),
            "sha256_checksum": compute_v1_checksum(records),
        },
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
