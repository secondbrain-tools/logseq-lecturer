"""Run the focused laserpointer protocol tests without a browser dependency."""

from pathlib import Path
import shutil
import subprocess

import pytest


def test_laserpointer_sync():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for laserpointer protocol tests")
    script = Path(__file__).with_name("laserpointer_sync.test.cjs")
    result = subprocess.run(
        [node, "--test", str(script)], capture_output=True, text=True, timeout=30,
    )
    assert result.returncode == 0, result.stdout + result.stderr
