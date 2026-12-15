from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Mapping

DEFAULT_CATALOG_PATH = Path(__file__).parent / "data" / "schematics.json"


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

    def to_dict(self) -> dict[str, Any]:
        return {
            "limits": {"material": self.limits.material, "trap": self.limits.trap},
            "materials": [{"id": m.id, "name": m.name} for m in self.materials],
            "traps": [
                {"id": t.id, "name": t.name, "category": t.category,
                 "materials": dict(t.materials)}
                for t in self.traps
            ],
        }

    def recipe_groups(self) -> list[tuple[str, ...]]:
        """Trap ids grouped by identical recipe, in catalog order."""
        groups: dict[frozenset, list[str]] = {}
        for t in self.traps:
            key = frozenset((m, n) for m, n in t.materials.items() if n)
            groups.setdefault(key, []).append(t.id)
        return [tuple(g) for g in groups.values()]


def parse_catalog(data: Mapping[str, Any]) -> Catalog:
    limits = StackLimits(**data.get("limits", {}))
    materials = tuple(Material(m["id"], m["name"]) for m in data["materials"])
    traps = tuple(
        Trap(t["id"], t["name"], t["category"], dict(t["materials"]))
        for t in data["traps"]
    )

    material_ids = [m.id for m in materials]
    trap_ids = [t.id for t in traps]
    if len(set(material_ids)) != len(material_ids):
        raise ValueError("Duplicate material id.")
    if len(set(trap_ids)) != len(trap_ids):
        raise ValueError("Duplicate trap id.")
    for t in traps:
        unknown = set(t.materials) - set(material_ids)
        if unknown:
            raise ValueError(f"Trap {t.id!r} uses unknown materials: {sorted(unknown)}")
        Schematic(t.materials)  # validates non-negative amounts
    return Catalog(limits, materials, traps)


def load_catalog(path: Path = DEFAULT_CATALOG_PATH) -> Catalog:
    with path.open(encoding="utf-8") as f:
        return parse_catalog(json.load(f))
