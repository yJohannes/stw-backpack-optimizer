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
    """Recycle owned traps, pool with stock, and find the best crafting plan.

    Traps with identical recipes are one decision for the solver. The variant
    you own most of represents the group, so you never recycle a trap just to
    craft the same thing again.
    """
    _validate(stock, {m.id for m in catalog.materials}, "materials")
    _validate(owned, {t.id for t in catalog.traps}, "traps")

    schematics = catalog.schematics()
    stock_full = {m.id: stock.get(m.id, 0) for m in catalog.materials}
    owned_full = {t.id: owned.get(t.id, 0) for t in catalog.traps}

    groups = catalog.recipe_groups()
    reps = {g: max(g, key=lambda tid: owned_full[tid]) for g in groups}  # first on ties

    recycled_all = recycled_materials(owned_full, schematics)
    plan = optimize_crafting(
        pooled_materials(stock_full, recycled_all),
        {rep: schematics[rep] for rep in reps.values()},
        catalog.limits,
    )

    final = {t.id: plan.crafts.get(t.id, 0) for t in catalog.traps}
    kept = {tid: min(owned_full[tid], final[tid]) for tid in final}
    recycle = {tid: owned_full[tid] - kept[tid] for tid in final}
    craft = {tid: final[tid] - kept[tid] for tid in final}
    recycled = recycled_materials(recycle, schematics)

    before = inventory_slots(stock_full, owned_full, catalog.limits)
    after = plan.total_slots
    return {
        "slots_before": before,
        "slots_after": after,
        "slots_freed": before - after,
        "crafts": final,                      # what you hold at the end
        "kept": kept,                         # owned traps you do not need to touch
        "recycle": recycle,                   # net traps to recycle
        "craft": craft,                       # net traps to craft
        "recycled": {m.id: recycled.get(m.id, 0) for m in catalog.materials},
        "remaining": {m.id: plan.remaining.get(m.id, 0) for m in catalog.materials},
        "alternatives": {tid: [o for o in g if o != tid]
                         for g in groups if len(g) > 1 for tid in g},
    }
