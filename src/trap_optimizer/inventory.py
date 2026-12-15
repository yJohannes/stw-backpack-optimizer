from __future__ import annotations

from collections import Counter
from typing import Hashable, Mapping, TypeVar

from .domain import Schematic, StackLimits

T = TypeVar("T", bound=Hashable)  # trap id


def slots_needed(count: int, stack_size: int) -> int:
    """ceil(count / stack_size) using integer arithmetic."""
    if count < 0:
        raise ValueError("count must be non-negative")
    return -(-count // stack_size)


def recycled_materials(
    owned_traps: Mapping[T, int],
    schematics: Mapping[T, Schematic],
) -> Counter[str]:
    """Materials returned by recycling every owned trap (100% return)."""
    returned: Counter[str] = Counter()
    for trap, count in owned_traps.items():
        if count < 0:
            raise ValueError("trap counts must be non-negative")
        for material, amount in schematics[trap].materials.items():
            returned[material] += amount * count
    return returned


def pooled_materials(
    stock: Mapping[str, int], recycled: Mapping[str, int]
) -> dict[str, int]:
    pooled = dict(stock)
    for material, amount in recycled.items():
        pooled[material] = pooled.get(material, 0) + amount
    return pooled


def inventory_slots(
    materials: Mapping[str, int],
    traps: Mapping[T, int],
    limits: StackLimits,
) -> int:
    return (
        sum(slots_needed(n, limits.material) for n in materials.values())
        + sum(slots_needed(n, limits.trap) for n in traps.values())
    )
