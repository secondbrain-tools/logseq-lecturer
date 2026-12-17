"""Run the pure Fit slide content distribution tests without a browser dependency."""

from pathlib import Path
import shutil
import subprocess

import pytest


def test_content_fit_distribution():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is required for the content fit distribution tests")
    script = Path(__file__).with_name("content_fit.test.cjs")
    result = subprocess.run(
        [node, "--test", str(script)], capture_output=True, text=True, timeout=60,
    )
    assert result.returncode == 0, result.stdout + result.stderr
