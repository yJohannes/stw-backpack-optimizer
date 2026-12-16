"""Fortnite Save the World trap crafting optimizer."""

from importlib.metadata import PackageNotFoundError, version


try:
    # distribution name from pyproject
    __version__ = version("trap-optimizer")
except PackageNotFoundError:
    # running from a source tree that isn't installed
    __version__ = "0.0.0+unknown"
