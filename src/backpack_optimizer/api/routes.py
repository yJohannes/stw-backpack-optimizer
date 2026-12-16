from __future__ import annotations

from dataclasses import asdict

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.concurrency import run_in_threadpool

from ..core.models import Catalog
from ..core.optimizer import SolverError
from ..services.planner import PlanInputError, compute_plan
from .schemas import CatalogResponse, PlanRequest, PlanResponse

router = APIRouter(prefix="/api")


def get_catalog(request: Request) -> Catalog:
    return request.app.state.catalog


@router.get("/catalog", response_model=CatalogResponse)
def read_catalog(catalog: Catalog = Depends(get_catalog)) -> dict:
    return catalog.to_dict()


# Sync endpoint: FastAPI runs it in a worker thread, so the solver
# doesn't block the event loop.
@router.post("/plan", response_model=PlanResponse)
async def create_plan(req: PlanRequest, request: Request, catalog: Catalog = Depends(get_catalog)):
    # Limit concurrent solves; requests queue here instead of all hitting the CPU at once.
    async with request.app.state.solver_slots:
        # The browser aborts superseded requests, so skip work nobody is waiting for.
        if await request.is_disconnected():
            return Response(status_code=204)
        try:
            result = await run_in_threadpool(compute_plan, catalog, req.stock, req.traps)
        except PlanInputError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        except SolverError as exc:
            raise HTTPException(
                status_code=503, detail="Could not prove an optimal plan for this input."
            ) from exc
    return asdict(result)
