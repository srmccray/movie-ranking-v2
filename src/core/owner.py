"""Pure domain OwnerId value object derived from identity-service JWT sub."""

from __future__ import annotations

from dataclasses import dataclass

MAX_OWNER_ID_LENGTH = 128


@dataclass(frozen=True, slots=True)
class OwnerId:
    """Immutable owner identifier mapped from external OIDC subject (`sub`)."""

    value: str

    def __post_init__(self) -> None:
        cleaned = self.value.strip()
        if not cleaned or len(cleaned) > MAX_OWNER_ID_LENGTH:
            raise ValueError(
                f"OwnerId must be 1..{MAX_OWNER_ID_LENGTH} non-whitespace characters."
            )
        if any(ord(ch) < 32 or ord(ch) == 127 for ch in cleaned):
            raise ValueError("OwnerId must not contain ASCII control characters.")
        object.__setattr__(self, "value", cleaned)

    def __str__(self) -> str:
        return self.value
