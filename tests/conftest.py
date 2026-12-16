import pytest
from fastapi.testclient import TestClient

from trap_optimizer.api.app import create_app
from trap_optimizer.config import CATALOG_PATH
from trap_optimizer.core.catalog import load_catalog


@pytest.fixture(scope="session")
def catalog():
    return load_catalog(CATALOG_PATH)


@pytest.fixture(scope="session")
def schematics(catalog):
    return catalog.schematics()


@pytest.fixture
def client(catalog):
    return TestClient(create_app(catalog))
