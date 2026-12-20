"""Pure domain matching and checksum helpers for v1 Neon ratings migration."""

from __future__ import annotations

import hashlib
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import UTC, datetime
from difflib import SequenceMatcher


@dataclass(frozen=True, slots=True)
class V1MovieRecord:
    """Versioned v1 movie export record."""

    tmdb_id: int
    title: str
    year: int | None = None
    poster_url: str | None = None
    genre_ids: tuple[int, ...] = ()
    runtime_minutes: int | None = None


@dataclass(frozen=True, slots=True)
class V1RankingRecord:
    """Versioned v1 ranking export record."""

    tmdb_id: int
    rating: int
    rated_at: datetime


def normalize_utc_dt(value: datetime) -> datetime:
    """Normalize a datetime into timezone-aware UTC."""
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)


def score_title_match(query_title: str, candidate_title: str) -> float:
    """Score title similarity in [0.0, 1.0] for TMDB candidate ranking."""
    a = query_title.strip().lower()
    b = candidate_title.strip().lower()
    if not a or not b:
        return 0.0
    if a == b:
        return 1.0
    return round(SequenceMatcher(None, a, b).ratio(), 4)


def select_best_tmdb_candidate(
    title: str,
    year: int | None,
    candidates: Sequence[tuple[int, str, int | None]],
    *,
    min_score: float = 0.72,
) -> int | None:
    """Pick the best matching TMDB ID for a manual title/year row, or None if ambiguous."""
    best_id: int | None = None
    best_score = 0.0
    for tmdb_id, cand_title, cand_year in candidates:
        base = score_title_match(title, cand_title)
        bonus = 0.0
        if year is not None and cand_year is not None:
            diff = abs(year - cand_year)
            if diff == 0:
                bonus = 0.15
            elif diff == 1:
                bonus = 0.05
            elif diff >= 5:
                bonus = -0.2
        total = min(1.0, base + bonus)
        if total > best_score:
            best_score = total
            best_id = tmdb_id
    return best_id if best_score >= min_score else None


def v1_watch_external_key(tmdb_id: int, rated_at: datetime) -> str:
    """Compute a deterministic external_key for a migrated v1 ranking."""
    iso = normalize_utc_dt(rated_at).isoformat()
    digest = hashlib.sha256(f"{tmdb_id}:{iso}".encode()).hexdigest()[:24]
    return f"v1:{digest}"


def compute_v1_checksum(rankings: Sequence[V1RankingRecord]) -> str:
    """Compute a canonical SHA-256 checksum over sorted v1 ranking records."""
    lines = sorted(
        f"{r.tmdb_id}:{r.rating}:{normalize_utc_dt(r.rated_at).isoformat()}" for r in rankings
    )
    payload = "\n".join(lines).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()
