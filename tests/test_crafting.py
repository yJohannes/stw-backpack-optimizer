import pytest
from fastapi.testclient import TestClient

from trap_optimizer.app import create_app
from trap_optimizer.domain import (
    Schematic, StackLimits,
    load_catalog, parse_catalog
)
from trap_optimizer.inventory import (
    inventory_slots, pooled_materials,
    recycled_materials, slots_needed
)
from trap_optimizer.optimizer import optimize_crafting
from trap_optimizer.service import compute_plan

LIMITS = StackLimits()
CATALOG = load_catalog()
SCHEMATICS = CATALOG.schematics()


@pytest.mark.parametrize("n,expected", [(0, 0), (1, 1), (999, 1), (1000, 2)])
def test_slots_needed(n, expected):
    assert slots_needed(n, 999) == expected


def test_recycle_sums_across_trap_types():
    r = recycled_materials({"wall_darts": 1, "broadside": 2}, SCHEMATICS)
    assert r["planks"] == 7 + 14
    assert r["oxidized_mineral_powder"] == 4
    assert r["carved_twine"] == 2


def test_pooled_materials_adds_new_keys():
    assert pooled_materials({"planks": 5}, {"planks": 2, "carved_twine": 4}) == {
        "planks": 7, "carved_twine": 4}


def test_optimizer_compresses_materials_into_traps():
    schem = {"t": Schematic({"planks": 10})}
    plan = optimize_crafting({"planks": 2000}, schem, LIMITS)
    assert plan.crafts["t"] == 200
    assert plan.remaining["planks"] == 0
    assert plan.total_slots == 1


def test_inventory_slots():
    assert inventory_slots({"planks": 1000}, {"t": 201}, LIMITS) == 2 + 2


def test_catalog_rejects_unknown_material():
    with pytest.raises(ValueError):
        parse_catalog({
            "materials": [{"id": "a", "name": "A"}],
            "traps": [{"id": "t", "name": "T", "category": "wall", "materials": {"b": 1}}],
        })


@pytest.mark.parametrize("stock,owned", [
    ({"planks": 1000, "efficient_mechanical_parts": 30, "carved_twine": 30,
      "oxidized_mineral_powder": 10}, {"broadside": 20}),
    ({}, {"wall_darts": 200}),
    ({"planks": 5000}, {}),
    ({"rough_ore": 2500, "quartz_crystal": 900}, {"tar_pit": 37, "sound_wall": 91}),
])
def test_plan_invariants(stock, owned):   # same parametrize as before
    out = compute_plan(CATALOG, stock, owned)
    assert out["slots_freed"] >= 0
    assert all(v >= 0 for v in out["remaining"].values())
    assert out["slots_after"] == inventory_slots(out["remaining"], out["crafts"], CATALOG.limits)

    # conservation, using the net recycle/craft the UI shows
    for mat in CATALOG.materials:
        spent = sum(out["craft"][t.id] * t.materials.get(mat.id, 0) for t in CATALOG.traps)
        assert out["remaining"][mat.id] == stock.get(mat.id, 0) + out["recycled"][mat.id] - spent


def test_split_stacks_are_consolidated():
    # 999 FL + 600 BS = 5 + 3 slots, plus 3 slots of loose materials = 11.
    # The loose materials pay for exactly one more Floor Launcher: 1000 + 600 = 8.
    stock = {"rough_ore": 4, "planks": 6, "oxidized_mineral_powder": 2}
    out = compute_plan(CATALOG, stock, {"floor_launcher": 999, "broadside": 600})
    assert out["slots_before"] == 11
    assert out["slots_after"] <= 8


def test_unreachable_consolidation_is_not_invented():
    # No rough ore outside the launchers, so 1000 + 600 is impossible: stays at 9.
    out = compute_plan(CATALOG, {}, {"floor_launcher": 999, "broadside": 601})
    assert out["slots_after"] == 9
    assert out["slots_freed"] == 0


def test_same_recipe_trap_is_kept_not_recycled():
    out = compute_plan(CATALOG, {}, {"floor_launcher": 20})
    assert out["slots_after"] == 1
    assert not any(out["recycle"].values()) and not any(out["craft"].values())
    assert out["kept"]["floor_launcher"] == 20


def test_alternatives_listed_for_identical_recipes():
    out = compute_plan(CATALOG, {"planks": 100}, {})
    assert "floor_launcher" in out["alternatives"]["wall_launcher"]
    assert "wall_launcher" in out["alternatives"]["floor_launcher"]
    assert "broadside" not in out["alternatives"]


def test_api_roundtrip_and_validation():
    client = TestClient(create_app())
    assert len(client.get("/api/catalog").json()["traps"]) == 20
    ok = client.post("/api/plan", json={"stock": {"planks": 100}, "traps": {"wall_darts": 3}})
    assert ok.status_code == 200 and "slots_freed" in ok.json()
    assert client.post("/api/plan", json={"stock": {"nope": 1}}).status_code == 422
    assert client.post("/api/plan", json={"stock": {"planks": -1}}).status_code == 422
