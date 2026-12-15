from __future__ import annotations

from dataclasses import dataclass
from enum import Enum, auto
from types import MappingProxyType
from typing import Mapping


class Material(Enum):
    PLANKS = auto()
    ROUGH_ORE = auto()
    NUTS_N_BOLTS = auto()
    EFFICIENT_MECHANICAL_PARTS = auto()
    CARVED_TWINE = auto()
    OXIDIZED_MINERAL_POWDER = auto()
    FIBROUS_HERBS = auto()
    FLOWER_PETALS = auto()
    BACON = auto()
    DUCT_TAPE = auto()
    QUARTZ = auto()
    BATTERIES = auto()


class TrapVariant(Enum):

    # Wall traps
    WALL_DART = auto()
    WALL_DYNAMO = auto()
    WALL_LAUNCHER = auto()
    WALL_LIGHTS = auto()
    WALL_SPIKES = auto()
    BROADSIDE = auto()
    SOUND_WALL = auto()

    # Ceiling traps
    CEILING_ELECTRIC_FIELD = auto()
    CEILING_ZAPPER = auto()
    CEILING_GAS_TRAP = auto()
    CEILING_DROP_TRAP = auto()

    # Floor traps
    FLOOR_LAUNCHER = auto()
    RETRACTABLE_FLOOR_SPIKES = auto()
    WOODEN_FLOOR_SPIKES = auto()
    HEALING_PAD = auto()
    ANTI_AIR_TRAP = auto()
    FLOOR_FREEZE_TRAP = auto()
    COZY_CAMPFIRE = auto()
    FLAME_GRILL_FLOOR_TRAP = auto()
    TAR_PIT = auto()


@dataclass(frozen=True)
class Schematic:
    """Materials consumed to craft one trap."""
    materials: Mapping[Material, int]

    def __post_init__(self) -> None:
        if any(n < 0 for n in self.materials.values()):
            raise ValueError("Material amounts must be non-negative.")


@dataclass(frozen=True)
class StackLimits:
    material: int = 999
    trap: int = 200

    def __post_init__(self) -> None:
        if self.material <= 0 or self.trap <= 0:
            raise ValueError("Stack limits must be positive.")


DEFAULT_SCHEMATICS: Mapping[TrapVariant, Schematic] = MappingProxyType({

    # Wall traps
    TrapVariant.WALL_DART: Schematic({
        Material.PLANKS: 7,
        Material.EFFICIENT_MECHANICAL_PARTS: 2,
        Material.CARVED_TWINE: 2,
    }),
    TrapVariant.WALL_DYNAMO: Schematic({
        Material.NUTS_N_BOLTS: 8,
        Material.EFFICIENT_MECHANICAL_PARTS: 3,
        Material.BATTERIES: 1,
    }),
    TrapVariant.WALL_LAUNCHER: Schematic({
        Material.PLANKS: 6,
        Material.ROUGH_ORE: 4,
        Material.OXIDIZED_MINERAL_POWDER: 2,
    }),
    TrapVariant.WALL_LIGHTS: Schematic({
        Material.PLANKS: 5,
        Material.QUARTZ: 2,
        Material.EFFICIENT_MECHANICAL_PARTS: 2,
    }),
    TrapVariant.WALL_SPIKES: Schematic({
        Material.PLANKS: 3,
        Material.DUCT_TAPE: 1,
        Material.CARVED_TWINE: 2,
    }),
    TrapVariant.BROADSIDE: Schematic({
        Material.PLANKS: 7,
        Material.EFFICIENT_MECHANICAL_PARTS: 2,
        Material.OXIDIZED_MINERAL_POWDER: 2,
    }),
    TrapVariant.SOUND_WALL: Schematic({
        Material.ROUGH_ORE: 7,
        Material.QUARTZ: 1,
        Material.EFFICIENT_MECHANICAL_PARTS: 3,
    }),

    # Ceiling traps
    TrapVariant.CEILING_ELECTRIC_FIELD: Schematic({
        Material.NUTS_N_BOLTS: 8,
        Material.ROUGH_ORE: 3,
        Material.BATTERIES: 2,
        Material.OXIDIZED_MINERAL_POWDER: 2,
    }),
    TrapVariant.CEILING_ZAPPER: Schematic({
        Material.NUTS_N_BOLTS: 9,
        Material.EFFICIENT_MECHANICAL_PARTS: 3,
        Material.BATTERIES: 1,
    }),
    TrapVariant.CEILING_GAS_TRAP: Schematic({
        Material.NUTS_N_BOLTS: 7,
        Material.FIBROUS_HERBS: 5,
        Material.OXIDIZED_MINERAL_POWDER: 2,
        Material.BACON: 1,
    }),
    TrapVariant.CEILING_DROP_TRAP: Schematic({
        Material.PLANKS: 7,
        Material.EFFICIENT_MECHANICAL_PARTS: 2,
        Material.CARVED_TWINE: 2,
    }),

    # Floor traps
    TrapVariant.FLOOR_LAUNCHER: Schematic({
        Material.PLANKS: 6,
        Material.ROUGH_ORE: 4,
        Material.OXIDIZED_MINERAL_POWDER: 2,
    }),
    TrapVariant.RETRACTABLE_FLOOR_SPIKES: Schematic({
        Material.NUTS_N_BOLTS: 9,
        Material.ROUGH_ORE: 2,
        Material.EFFICIENT_MECHANICAL_PARTS: 2,
    }),
    TrapVariant.WOODEN_FLOOR_SPIKES: Schematic({
        Material.PLANKS: 5,
        Material.DUCT_TAPE: 1,
        Material.CARVED_TWINE: 2,
    }),
    TrapVariant.HEALING_PAD: Schematic({
        Material.FIBROUS_HERBS: 2,
        Material.FLOWER_PETALS: 4,
        Material.BACON: 1,
    }),
    TrapVariant.ANTI_AIR_TRAP: Schematic({
        Material.NUTS_N_BOLTS: 6,
        Material.PLANKS: 3,
        Material.QUARTZ: 1,
    }),
    TrapVariant.FLOOR_FREEZE_TRAP: Schematic({
        Material.ROUGH_ORE: 7,
        Material.QUARTZ: 2,
        Material.OXIDIZED_MINERAL_POWDER: 2,
    }),
    TrapVariant.COZY_CAMPFIRE: Schematic({
        Material.PLANKS: 9,
        Material.FLOWER_PETALS: 2,
        Material.CARVED_TWINE: 2,
    }),
    TrapVariant.FLAME_GRILL_FLOOR_TRAP: Schematic({
        Material.ROUGH_ORE: 7,
        Material.QUARTZ: 2,
        Material.OXIDIZED_MINERAL_POWDER: 2,
    }),
    TrapVariant.TAR_PIT: Schematic({
        Material.ROUGH_ORE: 7,
        Material.QUARTZ: 2,
        Material.EFFICIENT_MECHANICAL_PARTS: 2,
    }),
})
