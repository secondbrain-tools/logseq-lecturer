"""Catalog roots for tests: the public catalog and the test-only catalog."""
from pathlib import Path

APP = Path(__file__).resolve().parents[2]
PUBLIC_CATALOG = APP.parents[1] / 'template-modules'
FIXTURE_CATALOG = APP / 'tests/fixtures/catalog'
