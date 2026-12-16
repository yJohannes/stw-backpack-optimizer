"""ILP model for minimizing inventory slots. Derivation: docs/math.md."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Generic, Hashable, Mapping, Sequence, TypeVar

import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp

from .inventory import inventory_slots
from .models import Schematic, StackLimits

T = TypeVar("T", bound=Hashable)


class SolverError(RuntimeError):
    """The solver did not prove an optimal plan."""


@dataclass(frozen=True)
class IlpModel:
    """min c^T z  s.t.  lb <= A z <= ub,  z integer, 0 <= z <= bounds."""

    c: np.ndarray
    constraint: LinearConstraint
    integrality: np.ndarray
    bounds: Bounds


@dataclass(frozen=True)
class CraftingPlan(Generic[T]):
    crafts: Mapping[T, int]
    remaining: Mapping[str, int]
    limits: StackLimits
    optimal: bool = True

    @property
    def total_slots(self) -> int:
        return inventory_slots(self.remaining, self.crafts, self.limits)


def _max_crafts(A: np.ndarray, M: np.ndarray) -> np.ndarray:
    """Upper bound on each trap: how many the stock could pay for alone."""
    caps = np.zeros(A.shape[0], dtype=np.int64)
    for i, row in enumerate(A):
        per_material = [int(M[j] // row[j]) for j in range(len(row)) if row[j] > 0]
        caps[i] = min(per_material) if per_material else 0
    return caps


def build_ilp(A: np.ndarray, M: np.ndarray, limits: StackLimits) -> IlpModel:
    """z = [x (N), s (K), t (N)];  A is N x K, M has length K.

        A^T x         <= M
        A^T x + S s   >= M
        x - T t       <= 0
    with tight upper bounds on every variable.
    """
    n, k = A.shape
    at = A.T
    matrix = np.block(
        [
            [at, np.zeros((k, k)), np.zeros((k, n))],
            [at, limits.material * np.eye(k), np.zeros((k, n))],
            [np.eye(n), np.zeros((n, k)), -limits.trap * np.eye(n)],
        ]
    )
    lb = np.concatenate([np.full(k, -np.inf), M, np.full(n, -np.inf)])
    ub = np.concatenate([M, np.full(k, np.inf), np.zeros(n)])

    x_max = _max_crafts(A, M)
    s_max = -(-M // limits.material)
    t_max = -(-x_max // limits.trap)
    return IlpModel(
        c=np.concatenate([np.zeros(n), np.ones(k), np.ones(n)]),
        constraint=LinearConstraint(matrix, lb, ub),
        integrality=np.ones(n + k + n),
        bounds=Bounds(0, np.concatenate([x_max, s_max, t_max]).astype(float)),
    )


def solve_ilp(model: IlpModel, time_limit: float = 10.0) -> tuple[np.ndarray, bool]:
    """Return (solution, proven_optimal). Raises only if HiGHS found nothing at all."""
    result = milp(
        c=model.c,
        constraints=model.constraint,
        integrality=model.integrality,
        bounds=model.bounds,
        options={"time_limit": time_limit, "mip_rel_gap": 0.0},
    )
    if result.x is None:
        raise SolverError(f"No plan found: {result.message}")
    return np.round(result.x).astype(int), result.status == 0  # 0 = proven optimal


def optimize_crafting(
    stock: Mapping[str, int],
    schematics: Mapping[T, Schematic],
    limits: StackLimits = StackLimits(),
    baseline: Mapping[T, int] | None = None,
) -> CraftingPlan[T]:
    """Best plan found. `baseline` is a known-feasible fallback (e.g. keep everything)."""
    traps: Sequence[T] = list(schematics)
    materials = list(stock)
    for schematic in schematics.values():
        for m in schematic.materials:
            if m not in materials:
                materials.append(m)

    A = np.array([[schematics[t].materials.get(m, 0) for m in materials] for t in traps])
    M = np.array([stock.get(m, 0) for m in materials])

    def make_plan(x: np.ndarray, optimal: bool) -> CraftingPlan[T]:
        remaining = M - A.T @ x
        return CraftingPlan(
            crafts={t: int(q) for t, q in zip(traps, x)},
            remaining={m: int(r) for m, r in zip(materials, remaining)},
            limits=limits,
            optimal=optimal,
        )

    candidates: list[CraftingPlan[T]] = []
    try:
        z, proven = solve_ilp(build_ilp(A, M, limits))
        x = z[: len(traps)]
        if (M - A.T @ x >= 0).all():  # rounding must not overspend
            candidates.append(make_plan(x, proven))
    except SolverError:
        pass

    if baseline is not None:
        x0 = np.array([baseline.get(t, 0) for t in traps], dtype=np.int64)
        if (M - A.T @ x0 >= 0).all():
            candidates.append(make_plan(x0, False))

    if not candidates:
        raise SolverError("No feasible plan found.")
    return min(candidates, key=lambda p: p.total_slots)  # ties keep the solver's plan
