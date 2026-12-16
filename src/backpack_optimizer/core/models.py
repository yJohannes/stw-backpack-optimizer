from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Mapping


@dataclass(frozen=True)
class StackLimits:
    material: int = 999
    trap: int = 200

    def __post_init__(self) -> None:
        if self.material <= 0 or self.trap <= 0:
            raise ValueError("Stack limits must be positive.")


@dataclass(frozen=True)
class Schematic:
    """Materials (by id) consumed to craft one trap."""

    materials: Mapping[str, int]

    def __post_init__(self) -> None:
        if any(n < 0 for n in self.materials.values()):
            raise ValueError("Material amounts must be non-negative.")


@dataclass(frozen=True)
class Material:
    id: str
    name: str


@dataclass(frozen=True)
class Trap:
    id: str
    name: str
    category: str
    materials: Mapping[str, int]


@dataclass(frozen=True)
class Catalog:
    limits: StackLimits
    materials: tuple[Material, ...]
    traps: tuple[Trap, ...]

    def schematics(self) -> dict[str, Schematic]:
        return {t.id: Schematic(dict(t.materials)) for t in self.traps}

    def recipe_groups(self) -> list[tuple[str, ...]]:
        """Trap ids grouped by identical recipe, in catalog order."""
        groups: dict[frozenset[tuple[str, int]], list[str]] = {}
        for t in self.traps:
            key = frozenset((m, n) for m, n in t.materials.items() if n)
            groups.setdefault(key, []).append(t.id)
        return [tuple(g) for g in groups.values()]

    def to_dict(self) -> dict[str, Any]:
        return {
            "limits": {"material": self.limits.material, "trap": self.limits.trap},
            "materials": [{"id": m.id, "name": m.name} for m in self.materials],
            "traps": [
                {
                    "id": t.id,
                    "name": t.name,
                    "category": t.category,
                    "materials": dict(t.materials),
                }
                for t in self.traps
            ],
        }
