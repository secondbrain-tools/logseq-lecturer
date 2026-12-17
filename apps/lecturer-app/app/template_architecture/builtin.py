"""Installed built-in artifacts; no checkout-relative discovery."""
from importlib import resources
from pathlib import Path

def builtin_directory():return Path(str(resources.files('app').joinpath('builtin_artifacts')))
