from __future__ import annotations

import asyncio

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .. import __version__
from ..config import CATALOG_PATH, WEB_DIR
from ..core.catalog import load_catalog
from ..core.models import Catalog
from .routes import router

MAX_CONCURRENT_SOLVES = 2


def create_app(catalog: Catalog | None = None) -> FastAPI:
    app = FastAPI(title="STW Crafting Optimizer", version=__version__)
    app.state.catalog = catalog or load_catalog(CATALOG_PATH)
    app.state.solver_slots = asyncio.Semaphore(MAX_CONCURRENT_SOLVES)
    app.include_router(router)

    @app.get("/", include_in_schema=False)
    def index() -> FileResponse:
        return FileResponse(WEB_DIR / "index.html")

    app.mount(
        "/static",
        StaticFiles(directory=WEB_DIR / "static"),
        name="static"
    )
    return app
