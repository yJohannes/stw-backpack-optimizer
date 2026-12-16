from __future__ import annotations

from dataclasses import dataclass
from typing import Mapping

from ..core.inventory import inventory_slots, pooled_materials, recycled_materials
from ..core.models import Catalog
from ..core.optimizer import optimize_crafting

MAX_COUNT = 10_000_000


class PlanInputError(ValueError):
    """The request contains unknown ids or out-of-range counts."""


@dataclass(frozen=True)
class PlanResult:
    slots_before: int
    slots_after: int
    slots_freed: int
    pool: dict[str, int]          # stock + all owned traps recycled
    holdings: dict[str, int]      # traps held at the end
    kept: dict[str, int]          # owned traps left untouched
    recycle: dict[str, int]       # net traps to recycle
    craft: dict[str, int]         # net traps to craft
    recycled: dict[str, int]      # materials returned by recycling
    remaining: dict[str, int]     # leftover materials
    alternatives: dict[str, list[str]]  # trap id -> other traps with the same recipe
    optimal: bool                 # False when the solver hit its time limit


def _validate(counts: Mapping[str, int], known: set[str], label: str) -> None:
    unknown = set(counts) - known
    if unknown:
        raise PlanInputError(f"Unknown {label}: {sorted(unknown)}")
    if any(n < 0 or n > MAX_COUNT for n in counts.values()):
        raise PlanInputError(f"{label} counts must be between 0 and {MAX_COUNT}.")


def compute_plan(
    catalog: Catalog,
    stock: Mapping[str, int],
    owned: Mapping[str, int],
) -> PlanResult:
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
    reps = [max(g, key=lambda tid: owned_full[tid]) for g in groups]  # first on ties

    baseline = {
        rep: sum(owned_full[t] for t in g) for g, rep in zip(groups, reps)
    }
    pool = pooled_materials(stock_full, recycled_materials(owned_full, schematics))
    plan = optimize_crafting(
        pool, {rep: schematics[rep] for rep in reps}, catalog.limits, baseline
    )

    holdings = {t.id: plan.crafts.get(t.id, 0) for t in catalog.traps}
    kept = {tid: min(owned_full[tid], holdings[tid]) for tid in holdings}
    recycle = {tid: owned_full[tid] - kept[tid] for tid in holdings}
    craft = {tid: holdings[tid] - kept[tid] for tid in holdings}
    recycled = recycled_materials(recycle, schematics)

    before = inventory_slots(stock_full, owned_full, catalog.limits)
    after = plan.total_slots
    return PlanResult(
        slots_before=before,
        slots_after=after,
        slots_freed=before - after,
        pool={m.id: pool.get(m.id, 0) for m in catalog.materials},
        holdings=holdings,
        kept=kept,
        recycle=recycle,
        craft=craft,
        recycled={m.id: recycled.get(m.id, 0) for m in catalog.materials},
        remaining={m.id: plan.remaining.get(m.id, 0) for m in catalog.materials},
        alternatives={
            tid: [o for o in g if o != tid] for g in groups if len(g) > 1 for tid in g
        },
        optimal=plan.optimal
    )
