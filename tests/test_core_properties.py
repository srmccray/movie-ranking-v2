"""Hypothesis property tests for core domain invariants (OwnerId, URL normalization, safety)."""

from __future__ import annotations

import string
from urllib.parse import urlsplit

import pytest
from hypothesis import given
from hypothesis import strategies as st

from core.config import Settings
from core.database import prepare_async_database_url
from core.owner import MAX_OWNER_ID_LENGTH, OwnerId

_VALID_SUB_CHARS = st.text(
    alphabet=string.ascii_letters + string.digits + "_-.:",
    min_size=1,
    max_size=MAX_OWNER_ID_LENGTH,
)


@given(sub=_VALID_SUB_CHARS)
def test_owner_id_accepts_and_strips_valid_subjects(sub: str) -> None:
    padded = f"  {sub}  "
    owner = OwnerId(padded)
    assert owner.value == sub.strip()
    assert str(owner) == sub.strip()


@given(
    bad=st.one_of(
        st.just(""),
        st.just("   "),
        st.text(alphabet=string.ascii_letters, min_size=MAX_OWNER_ID_LENGTH + 1, max_size=200),
        st.text(alphabet="\x00\n\r\t", min_size=1, max_size=10).map(lambda c: f"usr{c}1"),
    )
)
def test_owner_id_rejects_empty_oversized_or_control_chars(bad: str) -> None:
    with pytest.raises(ValueError):
        OwnerId(bad)


@given(
    scheme=st.sampled_from(["postgres", "postgresql", "postgresql+asyncpg"]),
    host=st.from_regex(r"[a-z]{3,12}\.neon\.tech", fullmatch=True),
    db=st.from_regex(r"[a-z_]{3,12}", fullmatch=True),
    sslmode=st.sampled_from(["require", "verify-full", "prefer"]),
)
def test_prepare_async_database_url_normalizes_neon_ssl_params(
    scheme: str,
    host: str,
    db: str,
    sslmode: str,
) -> None:
    raw = f"{scheme}://user:pass@{host}/{db}?sslmode={sslmode}&channel_binding=require&application_name=mr"
    normalized, connect_args = prepare_async_database_url(raw)
    parsed = urlsplit(normalized)
    assert parsed.scheme == "postgresql+asyncpg"
    assert "sslmode" not in parsed.query
    assert "channel_binding" not in parsed.query
    assert "application_name=mr" in parsed.query
    assert connect_args == {"ssl": True}


def test_settings_fails_closed_when_local_env_runs_on_lambda(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("AWS_LAMBDA_FUNCTION_NAME", "movie-ranking-api")
    with pytest.raises(RuntimeError, match="APP_ENV=local is forbidden"):
        Settings(app_env="local")


def test_owner_id_boundary_lengths_and_ascii_controls() -> None:
    assert OwnerId("a" * MAX_OWNER_ID_LENGTH).value == "a" * MAX_OWNER_ID_LENGTH
    assert OwnerId("usr 1").value == "usr 1"  # ASCII 32 allowed
    for bad in ("usr\x1f1", "usr\x7f1", "a" * (MAX_OWNER_ID_LENGTH + 1)):
        with pytest.raises(ValueError):
            OwnerId(bad)


def test_sqlite_session_rejects_oversized_varchar_string() -> None:
    import asyncio

    from catalog.models import MovieModel
    from core.database import Base, create_engine_and_sessionmaker

    async def _attempt_overflow() -> None:
        settings = Settings(app_env="test", database_url="sqlite+aiosqlite:///:memory:")
        engine, session_factory = create_engine_and_sessionmaker(settings)
        try:
            async with engine.begin() as conn:
                await conn.run_sync(Base.metadata.create_all)
            async with session_factory() as session:
                session.add(MovieModel(tmdb_id=999999, title="x" * 256))
                await session.flush()
        finally:
            await engine.dispose()

    with pytest.raises(ValueError, match="exceeds VARCHAR\\(255\\)"):
        asyncio.run(_attempt_overflow())


@given(
    dt=st.datetimes(
        min_value=__import__("datetime").datetime(1970, 1, 1),
        max_value=__import__("datetime").datetime(2100, 1, 1),
    ),
    offset_hours=st.integers(min_value=-12, max_value=14),
)
def test_normalize_utc_and_utc_date_invariants(
    dt: __import__("datetime").datetime, offset_hours: int
) -> None:
    from datetime import UTC, timedelta, timezone

    from core.time import normalize_utc, utc_date

    naive_norm = normalize_utc(dt)
    assert naive_norm.tzinfo == UTC
    assert naive_norm.replace(tzinfo=None) == dt
    assert utc_date(dt) == dt.date()

    aware = dt.replace(tzinfo=timezone(timedelta(hours=offset_hours)))
    aware_norm = normalize_utc(aware)
    assert aware_norm.tzinfo == UTC
    assert aware_norm == aware.astimezone(UTC)
    assert utc_date(aware) == aware_norm.date()
