import pytest

from backpack_optimizer.core.inventory import inventory_slots
from backpack_optimizer.services.planner import PlanInputError, compute_plan


@pytest.mark.parametrize(
    "stock,owned",
    [
        (
            {
                "planks": 1000,
                "efficient_mechanical_parts": 30,
                "carved_twine": 30,
                "oxidized_mineral_powder": 10,
            },
            {"broadside": 20},
        ),
        ({}, {"wall_darts": 200}),
        ({"planks": 5000}, {}),
        ({"rough_ore": 2500, "quartz_crystal": 900}, {"tar_pit": 37, "sound_wall": 91}),
    ],
)
def test_plan_invariants(catalog, stock, owned):
    out = compute_plan(catalog, stock, owned)

    # never worse than the current inventory
    assert out.slots_freed >= 0
    assert all(v >= 0 for v in out.remaining.values())

    # reported slots match the actual quantities
    assert out.slots_after == inventory_slots(
        out.remaining, out.holdings, catalog.limits
    )

    # conservation: remaining = stock + recycled - spent on crafts
    for mat in catalog.materials:
        spent = sum(out.craft[t.id] * t.materials.get(mat.id, 0) for t in catalog.traps)
        assert (
            out.remaining[mat.id] == stock.get(mat.id, 0) + out.recycled[mat.id] - spent
        )


def test_consolidates_split_stacks_when_materials_allow(catalog):
    # 999 FL + 600 BS = 5 + 3 slots, plus 3 slots of loose materials = 11.
    # The loose materials pay for exactly one more Floor Launcher: 1000 + 600 = 8.
    stock = {"rough_ore": 4, "planks": 6, "oxidized_mineral_powder": 2}
    out = compute_plan(catalog, stock, {"floor_launcher": 999, "broadside": 600})
    assert out.slots_before == 11
    assert out.slots_after <= 8


def test_unreachable_consolidation_is_not_invented(catalog):
    # No rough ore outside the launchers, so 1000 + 600 is impossible.
    out = compute_plan(catalog, {}, {"floor_launcher": 999, "broadside": 601})
    assert out.slots_after == 9
    assert out.slots_freed == 0


def test_same_recipe_trap_is_kept_not_recycled(catalog):
    out = compute_plan(catalog, {}, {"floor_launcher": 20})
    assert out.slots_after == 1
    assert not any(out.recycle.values()) and not any(out.craft.values())
    assert out.kept["floor_launcher"] == 20


def test_alternatives_listed_for_identical_recipes(catalog):
    out = compute_plan(catalog, {"planks": 100}, {})
    assert "floor_launcher" in out.alternatives["wall_launcher"]
    assert "wall_launcher" in out.alternatives["floor_launcher"]
    assert "broadside" not in out.alternatives


@pytest.mark.parametrize(
    "stock,owned",
    [
        ({"nope": 1}, {}),
        ({}, {"nope": 1}),
        ({"planks": -1}, {}),
        ({}, {"wall_darts": 10**9}),
    ],
)
def test_rejects_bad_input(catalog, stock, owned):
    with pytest.raises(PlanInputError):
        compute_plan(catalog, stock, owned)


def test_non_proven_plan_never_worse_than_baseline(catalog):
    out = compute_plan(catalog, {}, {"wall_darts": 5000, "broadside": 3001})
    assert out.slots_freed >= 0


def test_pool_is_stock_plus_all_recycled(catalog):
    out = compute_plan(catalog, {"planks": 10}, {"broadside": 20})
    assert out.pool["planks"] == 10 + 7 * 20
    assert out.pool["efficient_mechanical_parts"] == 40
