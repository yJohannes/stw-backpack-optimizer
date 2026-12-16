import pytest
from fastapi.testclient import TestClient

from backpack_optimizer.api.app import create_app
from backpack_optimizer.config import CATALOG_PATH
from backpack_optimizer.core.catalog import load_catalog


@pytest.fixture(scope="session")
def catalog():
    return load_catalog(CATALOG_PATH)


@pytest.fixture(scope="session")
def schematics(catalog):
    return catalog.schematics()


@pytest.fixture
def client(catalog):
    return TestClient(create_app(catalog))
