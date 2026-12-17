"""Fixtures for the native tests: a private D-Bus session (``private_bus``)."""
import shutil
import subprocess

import pytest

from private_bus import Watcher


@pytest.fixture
def bus():
    """The address of a private ``dbus-daemon``; skips the test where none is installed."""
    if shutil.which("dbus-daemon") is None:
        pytest.skip("dbus-daemon not installed")
    daemon = subprocess.Popen(["dbus-daemon", "--session", "--nofork", "--print-address=1"],
                              stdout=subprocess.PIPE, text=True)
    address = daemon.stdout.readline().strip()
    yield address
    daemon.terminate()
    daemon.wait(timeout=5)


@pytest.fixture
def watcher(bus):
    watcher = Watcher(bus)
    yield watcher
    watcher.close()
