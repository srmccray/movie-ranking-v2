"""Pure PKCE S256 helpers, return_to sanitization, and HMAC-signed OIDC state tokens."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import secrets


def generate_pkce_pair(verifier: str | None = None) -> tuple[str, str]:
    """Generate an RFC 7636 S256 (code_verifier, code_challenge) pair."""
    raw = verifier if verifier is not None else secrets.token_urlsafe(48)
    digest = hashlib.sha256(raw.encode("ascii")).digest()
    challenge = base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")
    return raw, challenge


def sanitize_return_to(raw: str | None) -> str:
    """Restrict post-login redirects to safe single-slash relative paths."""
    if not raw:
        return "/"
    cleaned = raw.strip()
    if not cleaned.startswith("/") or cleaned.startswith("//") or cleaned.startswith("/\\"):
        return "/"
    if any(ord(ch) < 32 or ord(ch) == 127 for ch in cleaned):
        return "/"
    return cleaned


def _sign_payload(key: str, encoded_payload: str) -> str:
    sig = hmac.new(key.encode("utf-8"), encoded_payload.encode("ascii"), hashlib.sha256).digest()
    return base64.urlsafe_b64encode(sig).rstrip(b"=").decode("ascii")


def encode_signed_state(
    key: str,
    *,
    state: str,
    code_verifier: str,
    return_to: str,
    now_ts: int,
    ttl_seconds: int = 300,
) -> str:
    """Encode and HMAC-sign short-lived OIDC PKCE state for an HttpOnly cookie."""
    payload = {
        "state": state,
        "code_verifier": code_verifier,
        "return_to": sanitize_return_to(return_to),
        "exp": now_ts + ttl_seconds,
    }
    raw_bytes = json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
    encoded = base64.urlsafe_b64encode(raw_bytes).rstrip(b"=").decode("ascii")
    signature = _sign_payload(key, encoded)
    return f"{encoded}.{signature}"


def decode_signed_state(key: str, token: str, *, now_ts: int) -> dict[str, str]:
    """Verify HMAC signature and expiry of a signed OIDC state cookie."""
    if "." not in token:
        raise ValueError("Malformed state token.")
    encoded, provided_sig = token.split(".", 1)
    expected_sig = _sign_payload(key, encoded)
    if not hmac.compare_digest(provided_sig, expected_sig):
        raise ValueError("Invalid state token signature.")
    padded = encoded + "=" * (-len(encoded) % 4)
    try:
        data = json.loads(base64.urlsafe_b64decode(padded).decode("utf-8"))
    except Exception as exc:
        raise ValueError("Corrupt state token payload.") from exc
    if not isinstance(data, dict) or int(data.get("exp", 0)) < now_ts:
        raise ValueError("Expired state token.")
    return {
        "state": str(data["state"]),
        "code_verifier": str(data["code_verifier"]),
        "return_to": sanitize_return_to(str(data.get("return_to", "/"))),
    }
