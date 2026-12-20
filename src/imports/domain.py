"""Pure domain parsing, matching, and checksum helpers for Prime CSV and v1 migration."""

from __future__ import annotations

import csv
import hashlib
import io
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import UTC, datetime
from difflib import SequenceMatcher

_DATE_FORMATS = (
    "%Y-%m-%d",
    "%m/%d/%Y",
    "%d/%m/%Y",
    "%Y-%m-%dT%H:%M:%S",
    "%Y-%m-%dT%H:%M:%SZ",
    "%Y-%m-%d %H:%M:%S",
)


@dataclass(frozen=True, slots=True)
class ParsedPrimeMovie:
    """Single parsed movie row from an Amazon Prime watch-history CSV."""

    title: str
    watched_at: datetime | None
    year: int | None
    fingerprint: str


@dataclass(frozen=True, slots=True)
class PrimeCsvParseResult:
    """Summary of parsing an Amazon Prime CSV file."""

    movies: tuple[ParsedPrimeMovie, ...]
    total_rows: int
    tv_shows_filtered: int
    skipped_rows: int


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


def parse_prime_date(raw: str | None) -> tuple[datetime | None, int | None]:
    """Parse common Amazon Prime CSV date strings into UTC datetime and year."""
    if not raw or not raw.strip():
        return None, None
    cleaned = raw.strip()
    for fmt in _DATE_FORMATS:
        try:
            dt = datetime.strptime(cleaned, fmt).replace(tzinfo=UTC)
            return dt, dt.year
        except ValueError:
            continue
    if len(cleaned) >= 4 and cleaned[:4].isdigit():
        year = int(cleaned[:4])
        if 1900 <= year <= 2100:
            return None, year
    return None, None


def compute_prime_fingerprint(title: str, watched_at: datetime | None) -> str:
    """Compute a deterministic idempotency key for a Prime watch row."""
    date_part = normalize_utc_dt(watched_at).date().isoformat() if watched_at else "undated"
    raw = f"{title.strip().lower()}|{date_part}".encode()
    return f"prime:{hashlib.sha256(raw).hexdigest()[:24]}"


def parse_amazon_prime_csv(raw_bytes: bytes) -> PrimeCsvParseResult:
    """Parse an Amazon Prime Video watch-history CSV into movie entries."""
    if not raw_bytes.strip():
        raise ValueError("CSV file is empty.")
    try:
        text = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw_bytes.decode("latin-1")

    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames or not {"Type", "Title"}.issubset(set(reader.fieldnames)):
        raise ValueError("CSV missing required 'Type' and 'Title' columns.")

    movies: list[ParsedPrimeMovie] = []
    total_rows = 0
    tv_filtered = 0
    skipped = 0
    for row in reader:
        total_rows += 1
        row_type = (row.get("Type") or "").strip().lower()
        title = (row.get("Title") or "").strip()
        if not title:
            skipped += 1
            continue
        if row_type != "movie":
            tv_filtered += 1
            continue
        watched_at, year = parse_prime_date(row.get("Date Watched"))
        movies.append(
            ParsedPrimeMovie(
                title=title,
                watched_at=watched_at,
                year=year,
                fingerprint=compute_prime_fingerprint(title, watched_at),
            )
        )
    return PrimeCsvParseResult(
        movies=tuple(movies),
        total_rows=total_rows,
        tv_shows_filtered=tv_filtered,
        skipped_rows=skipped,
    )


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
