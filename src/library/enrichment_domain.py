"""Pure enrichment constants, normalizers, mergers, and vocabulary aggregators."""

from __future__ import annotations

import re
from collections import Counter
from collections.abc import Sequence
from typing import Literal, cast

WatchSource = Literal["manual", "v1_migration"]
WatchFormat = Literal["theater", "home", "airplane"]
StandoutAspect = Literal[
    "direction",
    "acting",
    "screenplay",
    "visuals",
    "score",
    "pacing",
    "ending",
    "vibe",
]
VALID_WATCH_FORMATS: frozenset[str] = frozenset({"theater", "home", "airplane"})
VALID_STANDOUT_ASPECTS: tuple[StandoutAspect, ...] = (
    "direction",
    "acting",
    "screenplay",
    "visuals",
    "score",
    "pacing",
    "ending",
    "vibe",
)
VALID_STANDOUT_ASPECT_SET: frozenset[str] = frozenset(VALID_STANDOUT_ASPECTS)
MAX_WATCH_NOTES_LEN = 1000
MAX_ENTRY_TAGS = 12
MAX_TAG_LEN = 32
MAX_WATCHED_WITH = 12
MAX_COMPANION_LEN = 32
MAX_WATCH_PLATFORM_LEN = 48
_TAG_SLUG_RE = re.compile(r"^[a-z0-9-]+$")


def normalize_watch_format(raw: str | None) -> WatchFormat | None:
    """Validate and normalize optional watch format slug."""
    if raw is None:
        return None
    cleaned = raw.strip().lower()
    if not cleaned:
        return None
    if cleaned not in VALID_WATCH_FORMATS:
        raise ValueError(
            f"Unsupported watch_format '{raw}'. Must be one of {sorted(VALID_WATCH_FORMATS)}."
        )
    return cast(WatchFormat, cleaned)


def normalize_watch_platform(raw: str | None) -> str | None:
    """Trim, collapse whitespace, and bound optional watch_platform length."""
    if raw is None:
        return None
    cleaned = " ".join(raw.strip().split())
    if not cleaned:
        return None
    if len(cleaned) > MAX_WATCH_PLATFORM_LEN:
        raise ValueError(f"watch_platform cannot exceed {MAX_WATCH_PLATFORM_LEN} characters.")
    return cleaned


def normalize_standout_aspects(raw: Sequence[str] | None) -> tuple[StandoutAspect, ...]:
    """Validate, deduplicate, and canonically order curated standout_aspects slugs."""
    if not raw:
        return ()
    seen: set[str] = set()
    for item in raw:
        slug = item.strip().lower()
        if not slug:
            continue
        if slug not in VALID_STANDOUT_ASPECT_SET:
            raise ValueError(
                f"Unsupported standout_aspect '{item}'. "
                f"Must be one of {list(VALID_STANDOUT_ASPECTS)}."
            )
        seen.add(slug)
    return tuple(aspect for aspect in VALID_STANDOUT_ASPECTS if aspect in seen)


def merge_standout_aspects(
    existing: Sequence[str] | None, additions: Sequence[str] | None
) -> tuple[StandoutAspect, ...]:
    """Merge existing standout aspects with additions using canonical ordering."""
    combined = list(existing or ()) + list(additions or ())
    return normalize_standout_aspects(combined)


def normalize_watch_notes(raw: str | None) -> str | None:
    """Trim optional watch notes and enforce maximum length."""
    if raw is None:
        return None
    cleaned = raw.strip()
    if not cleaned:
        return None
    if len(cleaned) > MAX_WATCH_NOTES_LEN:
        raise ValueError(f"Watch notes cannot exceed {MAX_WATCH_NOTES_LEN} characters.")
    return cleaned


def normalize_entry_tags(raw: Sequence[str] | None) -> tuple[str, ...]:
    """Normalize, validate, and deduplicate LibraryEntry tags preserving order."""
    if not raw:
        return ()
    seen: set[str] = set()
    result: list[str] = []
    for item in raw:
        slug = re.sub(r"[\s_]+", "-", item.strip().lower())
        slug = re.sub(r"[^a-z0-9-]+", "", slug).strip("-")
        if not slug:
            continue
        if len(slug) > MAX_TAG_LEN or not _TAG_SLUG_RE.match(slug):
            raise ValueError(f"Tag '{item}' must be <= {MAX_TAG_LEN} slug characters.")
        if slug not in seen:
            seen.add(slug)
            result.append(slug)
    if len(result) > MAX_ENTRY_TAGS:
        raise ValueError(f"A library entry cannot have more than {MAX_ENTRY_TAGS} tags.")
    return tuple(result)


def normalize_watched_with(raw: Sequence[str] | None) -> tuple[str, ...]:
    """Trim, validate, and case-insensitively deduplicate per-watch companions."""
    if not raw:
        return ()
    seen: set[str] = set()
    result: list[str] = []
    for item in raw:
        cleaned = " ".join(item.strip().split())
        if not cleaned:
            continue
        if len(cleaned) > MAX_COMPANION_LEN:
            raise ValueError(f"Companion '{item}' cannot exceed {MAX_COMPANION_LEN} characters.")
        key = cleaned.lower()
        if key not in seen:
            seen.add(key)
            result.append(cleaned)
    if len(result) > MAX_WATCHED_WITH:
        raise ValueError(f"A watch event cannot have more than {MAX_WATCHED_WITH} companions.")
    return tuple(result)


def merge_entry_tags(
    existing: Sequence[str] | None, additions: Sequence[str] | None
) -> tuple[str, ...]:
    """Merge existing tags with additions, deduplicating and enforcing MAX_ENTRY_TAGS."""
    combined = list(existing or ()) + list(additions or ())
    return normalize_entry_tags(combined)


def merge_watched_with(
    existing: Sequence[str] | None, additions: Sequence[str] | None
) -> tuple[str, ...]:
    """Merge existing companions with additions, deduplicating and enforcing MAX_WATCHED_WITH."""
    combined = list(existing or ()) + list(additions or ())
    return normalize_watched_with(combined)


def aggregate_platforms(platforms: Sequence[str | None]) -> tuple[tuple[str, int], ...]:
    """Aggregate case-insensitive owner platform frequencies deterministically."""
    counts: Counter[str] = Counter()
    display: dict[str, str] = {}
    for raw in platforms:
        norm = normalize_watch_platform(raw)
        if norm is None:
            continue
        key = norm.lower()
        display.setdefault(key, norm)
        counts[key] += 1
    return tuple(
        (display[k], cnt)
        for k, cnt in sorted(
            counts.items(),
            key=lambda kv: (-kv[1], kv[0], display[kv[0]]),
        )
    )


def aggregate_vocabulary(
    entry_tags_rows: Sequence[Sequence[str]],
    watch_companions_rows: Sequence[Sequence[str]],
) -> tuple[tuple[tuple[str, int], ...], tuple[tuple[str, int], ...]]:
    """Aggregate owner tag and companion frequencies deterministically."""
    tag_counts: Counter[str] = Counter()
    for raw_tags in entry_tags_rows:
        for slug in normalize_entry_tags(raw_tags):
            tag_counts[slug] += 1

    comp_counts: Counter[str] = Counter()
    comp_display: dict[str, str] = {}
    for raw_comps in watch_companions_rows:
        for name in normalize_watched_with(raw_comps):
            key = name.lower()
            comp_display.setdefault(key, name)
            comp_counts[key] += 1

    sorted_tags = tuple(sorted(tag_counts.items(), key=lambda kv: (-kv[1], kv[0])))
    sorted_comps = tuple(
        (comp_display[k], cnt)
        for k, cnt in sorted(
            comp_counts.items(),
            key=lambda kv: (-kv[1], kv[0], comp_display[kv[0]]),
        )
    )
    return sorted_tags, sorted_comps
