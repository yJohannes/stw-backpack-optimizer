from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .domain import Catalog, load_catalog
from .service import compute_plan

WEB_DIR = Path(__file__).parent / "web"


class PlanRequest(BaseModel):
    stock: dict[str, int] = Field(default_factory=dict)
    traps: dict[str, int] = Field(default_factory=dict)


def create_app(catalog: Catalog | None = None) -> FastAPI:
    catalog = catalog or load_catalog()
    app = FastAPI(title="STW Crafting Optimizer")

    @app.get("/api/catalog")
    def get_catalog() -> dict:
        return catalog.to_dict()

    # Sync endpoint: FastAPI runs it in a worker thread, so the solver
    # doesn't block the event loop.
    @app.post("/api/plan")
    def post_plan(req: PlanRequest) -> dict:
        try:
            return compute_plan(catalog, req.stock, req.traps)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @app.get("/")
    def index() -> FileResponse:
        return FileResponse(WEB_DIR / "index.html")

    app.mount("/static", StaticFiles(directory=WEB_DIR / "static"), name="static")
    return app


app = create_app()
