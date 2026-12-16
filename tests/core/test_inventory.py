import pytest

from backpack_optimizer.core.inventory import (
    inventory_slots,
    pooled_materials,
    recycled_materials,
    slots_needed,
)
from backpack_optimizer.core.models import StackLimits


@pytest.mark.parametrize("n,expected", [(0, 0), (1, 1), (999, 1), (1000, 2)])
def test_slots_needed(n, expected):
    assert slots_needed(n, 999) == expected


def test_slots_needed_rejects_negative():
    with pytest.raises(ValueError):
        slots_needed(-1, 999)


def test_recycle_sums_across_trap_types(schematics):
    r = recycled_materials({"wall_darts": 1, "broadside": 2}, schematics)
    assert r["planks"] == 7 + 14
    assert r["oxidized_mineral_powder"] == 4
    assert r["carved_twine"] == 2


def test_recycle_returns_full_recipe_cost(schematics):
    r = recycled_materials({"broadside": 20}, schematics)
    assert r["efficient_mechanical_parts"] == 40
    assert r["oxidized_mineral_powder"] == 40


def test_pooled_materials_adds_new_keys():
    assert pooled_materials({"planks": 5}, {"planks": 2, "carved_twine": 4}) == {
        "planks": 7,
        "carved_twine": 4,
    }


def test_inventory_slots():
    assert inventory_slots({"planks": 1000}, {"t": 201}, StackLimits()) == 2 + 2
