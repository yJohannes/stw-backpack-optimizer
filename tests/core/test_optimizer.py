import numpy as np

from backpack_optimizer.core.models import Schematic, StackLimits
from backpack_optimizer.core.optimizer import build_ilp, optimize_crafting

LIMITS = StackLimits()


def test_materials_compress_into_traps():
    plan = optimize_crafting({"planks": 2000}, {"t": Schematic({"planks": 10})}, LIMITS)
    assert plan.crafts["t"] == 200
    assert plan.remaining["planks"] == 0
    assert plan.total_slots == 1


def test_never_overspends(schematics):
    plan = optimize_crafting(
        {"planks": 50, "efficient_mechanical_parts": 3}, schematics, LIMITS
    )
    assert all(v >= 0 for v in plan.remaining.values())


def test_empty_stock_crafts_nothing(schematics):
    plan = optimize_crafting({}, schematics, LIMITS)
    assert not any(plan.crafts.values())
    assert plan.total_slots == 0


def test_build_ilp_shapes():
    A = np.array([[7, 2], [1, 0]])
    M = np.array([100, 10])
    model = build_ilp(A, M, LIMITS)
    n, k = A.shape
    size = n + k + n
    assert model.c.shape == (size,)
    assert model.constraint.A.shape == (2 * k + n, size)
    assert model.bounds.ub.shape == (size,)
