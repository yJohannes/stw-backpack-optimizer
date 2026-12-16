from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Mapping

from .models import Catalog, Material, Schematic, StackLimits, Trap


def parse_catalog(data: Mapping[str, Any]) -> Catalog:
    """Build and validate a Catalog from decoded JSON."""
    limits = StackLimits(**data.get("limits", {}))
    materials = tuple(Material(m["id"], m["name"]) for m in data["materials"])
    traps = tuple(
        Trap(t["id"], t["name"], t["category"], dict(t["materials"])) for t in data["traps"]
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


def load_catalog(path: Path) -> Catalog:
    with path.open(encoding="utf-8") as f:
        return parse_catalog(json.load(f))
