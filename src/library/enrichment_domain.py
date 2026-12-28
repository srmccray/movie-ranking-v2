"""Pure enrichment constants, normalizers, mergers, and vocabulary aggregators."""

from __future__ import annotations

import re
from collections import Counter
from collections.abc import Sequence
from typing import Literal, cast

WatchSource = Literal["manual", "v1_migration"]
WatchFormat = Literal["theater", "home", "airplane"]
VocabularyKind = Literal["tag", "person"]
MissingDetailFilter = Literal[
    "format",
    "platform",
    "companions",
    "notes_or_aspects",
    "undated_or_migrated",
]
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


def _require_single_tag(raw: str, field_name: str) -> str:
    tokens = normalize_entry_tags([raw])
    if len(tokens) != 1:
        raise ValueError(f"{field_name} must be a non-empty valid tag.")
    return tokens[0]


def _require_single_person(raw: str, field_name: str) -> str:
    tokens = normalize_watched_with([raw])
    if len(tokens) != 1:
        raise ValueError(f"{field_name} must be a non-empty person name.")
    return tokens[0]


def rename_entry_tag(
    existing: Sequence[str] | None,
    source: str,
    target: str,
) -> tuple[tuple[str, ...], bool]:
    """Rename or merge a single normalized tag slug, preserving order and uniqueness."""
    src = _require_single_tag(source, "source")
    dst = _require_single_tag(target, "target")
    current = normalize_entry_tags(existing)
    if src == dst or src not in current:
        return current, False
    updated: list[str] = []
    seen: set[str] = set()
    for item in current:
        candidate = dst if item == src else item
        if candidate not in seen:
            seen.add(candidate)
            updated.append(candidate)
    result = tuple(updated)
    return result, result != current


def delete_entry_tag(
    existing: Sequence[str] | None,
    target: str,
) -> tuple[tuple[str, ...], bool]:
    """Remove a normalized tag slug from an entry's tag list."""
    slug = _require_single_tag(target, "value")
    current = normalize_entry_tags(existing)
    if slug not in current:
        return current, False
    return tuple(item for item in current if item != slug), True


def rename_person_token(
    existing: Sequence[str] | None,
    source: str,
    target: str,
) -> tuple[tuple[str, ...], bool]:
    """Rename or merge a person name (supporting case-only updates), deduplicated."""
    src = _require_single_person(source, "source")
    dst = _require_single_person(target, "target")
    current = normalize_watched_with(existing)
    src_key = src.lower()
    dst_key = dst.lower()
    if src == dst or not any(item.lower() == src_key for item in current):
        return current, False

    updated: list[str] = []
    seen_keys: set[str] = set()
    for item in current:
        item_key = item.lower()
        if item_key in (src_key, dst_key):
            if dst_key not in seen_keys:
                seen_keys.add(dst_key)
                updated.append(dst)
        elif item_key not in seen_keys:
            seen_keys.add(item_key)
            updated.append(item)
    result = tuple(updated)
    return result, result != current


def delete_person_token(
    existing: Sequence[str] | None,
    target: str,
) -> tuple[tuple[str, ...], bool]:
    """Case-insensitively remove a person token from a companion or recommender list."""
    person = _require_single_person(target, "value")
    current = normalize_watched_with(existing)
    target_key = person.lower()
    if not any(item.lower() == target_key for item in current):
        return current, False
    return tuple(item for item in current if item.lower() != target_key), True
