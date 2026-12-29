"""Core runtime settings, SSM Parameter Store overlay, and production safety guards."""

from __future__ import annotations

import os
import secrets
from functools import lru_cache
from typing import Any, Literal

import boto3
from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def load_ssm_parameters(prefix: str, *, region_name: str = "us-east-1") -> dict[str, str]:
    """Load configuration parameters from AWS SSM Parameter Store under prefix."""
    cleaned = prefix.strip()
    if not cleaned:
        return {}
    if not cleaned.endswith("/"):
        cleaned = f"{cleaned}/"

    client = boto3.client("ssm", region_name=region_name)
    paginator = client.get_paginator("get_parameters_by_path")
    values: dict[str, str] = {}
    for page in paginator.paginate(Path=cleaned, Recursive=False, WithDecryption=True):
        for param in page.get("Parameters", ()):
            name = str(param.get("Name", ""))
            short = name[len(cleaned) :] if name.startswith(cleaned) else name
            if short:
                values[short.upper()] = str(param.get("Value", ""))
    return values


class Settings(BaseSettings):
    """Application settings loaded from environment, .env.local, and optional SSM."""

    model_config = SettingsConfigDict(
        env_file=(".env", ".env.local"),
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
    )

    app_env: Literal["local", "test", "staging", "production"] = "local"
    debug: bool = False
    aws_region: str = "us-east-1"
    ssm_parameter_prefix: str = ""

    database_url: str = "sqlite+aiosqlite:///./.local_dev.db"
    database_url_unpooled: str = ""
    use_null_pool: bool = Field(
        default_factory=lambda: bool(os.environ.get("AWS_LAMBDA_FUNCTION_NAME"))
    )

    identity_issuer: str = "http://127.0.0.1:8000"
    identity_client_id: str = "movie-ranking-web"
    identity_idp_hint: str = "google"
    identity_jwks_url: str | None = None
    identity_webhook_secret: str = ""
    identity_owner_emails: str = ""
    public_base_url: str = "http://localhost:5173"

    bff_state_signing_key: str = ""
    cookie_secure: bool = False
    enable_v1_migration: bool | None = None

    tmdb_mode: Literal["fake", "http"] = "fake"
    tmdb_api_key: str = ""
    tmdb_base_url: str = "https://api.themoviedb.org/3"

    @model_validator(mode="after")
    def _apply_defaults_and_safety(self) -> Settings:
        if not self.bff_state_signing_key and self.app_env in ("local", "test"):
            self.bff_state_signing_key = secrets.token_urlsafe(32)
        if not self.identity_webhook_secret and self.app_env in ("local", "test"):
            self.identity_webhook_secret = secrets.token_urlsafe(32)
        if self.app_env in ("staging", "production"):
            self.cookie_secure = True
        if self.enable_v1_migration is None:
            self.enable_v1_migration = self.app_env not in ("staging", "production")
        self.validate_runtime_safety()
        return self

    def validate_runtime_safety(self) -> None:
        """Fail closed if local mode is combined with AWS Lambda/SSM or prod lacks keys."""
        if self.app_env == "local" and (
            os.environ.get("AWS_LAMBDA_FUNCTION_NAME") or self.ssm_parameter_prefix.strip()
        ):
            raise RuntimeError("APP_ENV=local is forbidden inside AWS Lambda or with SSM active.")
        if self.app_env in ("staging", "production") and not self.bff_state_signing_key.strip():
            raise RuntimeError("BFF_STATE_SIGNING_KEY is required in staging/production.")


def build_settings(**overrides: Any) -> Settings:
    """Build Settings, overlaying AWS SSM parameters when SSM_PARAMETER_PREFIX is set."""
    prefix = str(
        overrides.get("ssm_parameter_prefix") or os.environ.get("SSM_PARAMETER_PREFIX") or ""
    ).strip()
    region = str(overrides.get("aws_region") or os.environ.get("AWS_REGION") or "us-east-1")
    merged: dict[str, Any] = {}
    if prefix:
        for key, value in load_ssm_parameters(prefix, region_name=region).items():
            merged[key.lower()] = value
    merged.update(overrides)
    return Settings(**merged)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached process-wide runtime settings."""
    return build_settings()
