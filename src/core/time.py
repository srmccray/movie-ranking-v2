"""Shared UTC datetime normalization helpers."""

from __future__ import annotations

from datetime import UTC, date, datetime


def normalize_utc(value: datetime) -> datetime:
    """Normalize any naive or timezone-aware datetime into UTC."""
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)


def utc_date(value: datetime) -> date:
    """Return the UTC calendar date for a naive or timezone-aware datetime."""
    return normalize_utc(value).date()
