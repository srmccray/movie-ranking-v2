"""Shared operational helpers for AWS SSM Parameter Store and Alembic configuration."""

from __future__ import annotations

from pathlib import Path
from typing import Any, Protocol

from alembic.config import Config as AlembicConfig


class SsmReader(Protocol):
    """Minimal SSM GetParameter protocol for dependency-injected secret reads."""

    def get_parameter(self, *, Name: str, WithDecryption: bool = True) -> dict[str, Any]:
        """Read a single parameter from AWS SSM Parameter Store."""
        ...


def read_ssm_secret(
    param_name: str,
    *,
    ssm_client: SsmReader | None = None,
    region_name: str = "us-east-1",
) -> str:
    """Read and strip a decrypted SSM parameter string."""
    client = ssm_client
    if client is None:
        import boto3

        client = boto3.client("ssm", region_name=region_name)
    resp = client.get_parameter(Name=param_name, WithDecryption=True)
    return str(resp.get("Parameter", {}).get("Value", "")).strip()


def build_alembic_config(repo_root: Path, db_url: str) -> AlembicConfig:
    """Create an Alembic Config anchored at repo_root and bound to db_url."""
    cfg = AlembicConfig(str(repo_root / "alembic.ini"))
    cfg.set_main_option("script_location", str(repo_root / "alembic"))
    cfg.set_main_option("sqlalchemy.url", db_url)
    return cfg
