from __future__ import annotations

from pydantic import BaseModel, Field


class PlanRequest(BaseModel):
    stock: dict[str, int] = Field(default_factory=dict, description="Material id -> amount")
    traps: dict[str, int] = Field(default_factory=dict, description="Trap id -> amount")


class PlanResponse(BaseModel):
    slots_before: int
    slots_after: int
    slots_freed: int
    pool: dict[str, int]
    holdings: dict[str, int]
    kept: dict[str, int]
    recycle: dict[str, int]
    craft: dict[str, int]
    recycled: dict[str, int]
    remaining: dict[str, int]
    alternatives: dict[str, list[str]]
    optimal: bool = True


class LimitsModel(BaseModel):
    material: int
    trap: int


class MaterialModel(BaseModel):
    id: str
    name: str


class TrapModel(BaseModel):
    id: str
    name: str
    category: str
    materials: dict[str, int]


class CatalogResponse(BaseModel):
    limits: LimitsModel
    materials: list[MaterialModel]
    traps: list[TrapModel]
