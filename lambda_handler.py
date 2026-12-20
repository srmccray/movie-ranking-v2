"""AWS Lambda ASGI entrypoint powered by Mangum."""

from __future__ import annotations

from mangum import Mangum

from composition.app import create_app

app = create_app()
handler = Mangum(app, lifespan="off")
