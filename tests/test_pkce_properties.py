"""Hypothesis property tests for pure PKCE, return_to sanitization, and signed state."""

from __future__ import annotations

import base64
import hashlib
import string

import pytest
from hypothesis import given
from hypothesis import strategies as st
from identity_client import (
    decode_signed_state,
    encode_signed_state,
    generate_pkce_pair,
    sanitize_return_to,
)

_KEY_STRAT = st.text(alphabet=string.ascii_letters + string.digits, min_size=16, max_size=64)
_TOKEN_STRAT = st.text(
    alphabet=string.ascii_letters + string.digits + "-_", min_size=16, max_size=64
)


@given(
    verifier=st.text(
        alphabet=string.ascii_letters + string.digits + "-._~", min_size=43, max_size=96
    )
)
def test_pkce_s256_challenge_matches_sha256_of_verifier(verifier: str) -> None:
    out_verifier, challenge = generate_pkce_pair(verifier)
    assert out_verifier == verifier
    expected = (
        base64.urlsafe_b64encode(hashlib.sha256(verifier.encode("ascii")).digest())
        .rstrip(b"=")
        .decode("ascii")
    )
    assert challenge == expected
    assert "=" not in challenge


@given(
    unsafe=st.one_of(
        st.just("https://evil.example/steal"),
        st.just("//evil.example/steal"),
        st.just("/\\evil.example"),
        st.just("/foo\r\nbar"),
        st.just(""),
    )
)
def test_sanitize_return_to_blocks_open_redirects_and_crlf(unsafe: str) -> None:
    assert sanitize_return_to(unsafe) == "/"


@given(
    path=st.from_regex(r"/[a-z0-9/_-]{1,40}", fullmatch=True),
)
def test_sanitize_return_to_preserves_safe_relative_paths(path: str) -> None:
    if not path.startswith("//"):
        assert sanitize_return_to(path) == path


@given(
    key=_KEY_STRAT,
    state=_TOKEN_STRAT,
    verifier=_TOKEN_STRAT,
    now_ts=st.integers(min_value=1000, max_value=2_000_000_000),
)
def test_signed_state_round_trips_and_rejects_expiry_or_tamper(
    key: str,
    state: str,
    verifier: str,
    now_ts: int,
) -> None:
    token = encode_signed_state(
        key,
        state=state,
        code_verifier=verifier,
        return_to="/library",
        now_ts=now_ts,
        ttl_seconds=300,
    )
    decoded = decode_signed_state(key, token, now_ts=now_ts + 100)
    assert decoded == {"state": state, "code_verifier": verifier, "return_to": "/library"}

    with pytest.raises(ValueError, match="(?i)expired"):
        decode_signed_state(key, token, now_ts=now_ts + 301)

    tampered = token[:-1] + ("A" if token[-1] != "A" else "B")
    with pytest.raises(ValueError):
        decode_signed_state(key, tampered, now_ts=now_ts + 10)


def test_pkce_and_state_edge_cases() -> None:
    v_auto, c_auto = generate_pkce_pair()
    assert len(v_auto) >= 43 and "=" not in c_auto
    assert generate_pkce_pair(v_auto)[1] == c_auto

    assert sanitize_return_to(None) == "/"
    assert sanitize_return_to("  /library?p=1  ") == "/library?p=1"
    assert sanitize_return_to("/bad\x7fpath") == "/"
    assert sanitize_return_to("/bad\x00path") == "/"

    tok = encode_signed_state(
        "secret-key-123456", state="st", code_verifier="cv", return_to="/", now_ts=100
    )
    assert decode_signed_state("secret-key-123456", tok, now_ts=400)["state"] == "st"
    with pytest.raises(ValueError, match="(?i)expired"):
        decode_signed_state("secret-key-123456", tok, now_ts=401)
    with pytest.raises(ValueError, match="(?i)malformed"):
        decode_signed_state("secret-key-123456", "nodot", now_ts=100)
    with pytest.raises(ValueError, match="(?i)invalid"):
        decode_signed_state("wrong-key-123456", tok, now_ts=100)
