from __future__ import annotations

from typing import Any, Mapping

from .domain import Catalog
from .inventory import inventory_slots, pooled_materials, recycled_materials
from .optimizer import optimize_crafting

MAX_COUNT = 10_000_000


def _validate(counts: Mapping[str, int], known: set[str], label: str) -> None:
    unknown = set(counts) - known
    if unknown:
        raise ValueError(f"Unknown {label}: {sorted(unknown)}")
    if any(n < 0 or n > MAX_COUNT for n in counts.values()):
        raise ValueError(f"{label} counts must be between 0 and {MAX_COUNT}.")


def compute_plan(
    catalog: Catalog,
    stock: Mapping[str, int],
    owned: Mapping[str, int],
) -> dict[str, Any]:
    """Recycle all owned traps, pool with stock, and find the best crafting plan."""
    _validate(stock, {m.id for m in catalog.materials}, "materials")
    _validate(owned, {t.id for t in catalog.traps}, "traps")

    schematics = catalog.schematics()
    stock_full = {m.id: stock.get(m.id, 0) for m in catalog.materials}
    owned_full = {t.id: owned.get(t.id, 0) for t in catalog.traps}

    recycled = recycled_materials(owned_full, schematics)
    plan = optimize_crafting(
        pooled_materials(stock_full, recycled), schematics, catalog.limits
    )
    before = inventory_slots(stock_full, owned_full, catalog.limits)
    after = plan.total_slots
    return {
        "slots_before": before,
        "slots_after": after,
        "slots_freed": before - after,
        "recycled": {m.id: recycled.get(m.id, 0) for m in catalog.materials},
        "crafts": dict(plan.crafts),
        "remaining": {m.id: plan.remaining.get(m.id, 0) for m in catalog.materials},
    }
