import pytest

from backpack_optimizer.core.catalog import parse_catalog


def _data(**overrides):
    data = {
        "materials": [{"id": "a", "name": "A"}, {"id": "b", "name": "B"}],
        "traps": [{"id": "t", "name": "T", "category": "wall", "materials": {"a": 1}}],
    }
    data.update(overrides)
    return data


def test_rejects_unknown_material():
    bad = [{"id": "t", "name": "T", "category": "wall", "materials": {"zzz": 1}}]
    with pytest.raises(ValueError, match="unknown materials"):
        parse_catalog(_data(traps=bad))


def test_rejects_duplicate_ids():
    dup = [{"id": "a", "name": "A"}, {"id": "a", "name": "A2"}]
    with pytest.raises(ValueError, match="Duplicate material"):
        parse_catalog(_data(materials=dup))


def test_recipe_groups_merge_identical_recipes():
    traps = [
        {"id": "x", "name": "X", "category": "wall", "materials": {"a": 2, "b": 1}},
        {"id": "y", "name": "Y", "category": "floor", "materials": {"b": 1, "a": 2}},
        {"id": "z", "name": "Z", "category": "floor", "materials": {"a": 2}},
    ]
    groups = parse_catalog(_data(traps=traps)).recipe_groups()
    assert groups == [("x", "y"), ("z",)]


def test_real_catalog_loads(catalog):
    assert catalog.traps and catalog.materials
