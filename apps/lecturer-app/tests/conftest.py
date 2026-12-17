"""Use actual modules. Native tests inject gateways explicitly at their boundary."""
from pathlib import Path
import sys

import pytest
ROOT=Path(__file__).resolve().parents[1]
for path in (ROOT,ROOT/'tests/native'):
    if str(path) not in sys.path:sys.path.insert(0,str(path))


@pytest.fixture(autouse=True)
def _no_user_settings_folder(tmp_path_factory, monkeypatch):
    """No test reads or writes the user's own settings folder (``config.yaml``, ``state.json``).

    ``get_user_config_dir`` follows ``XDG_CONFIG_HOME`` on Linux and ``APPDATA`` on Windows; both point
    into the test's temporary tree, so a window that saves its state on closing cannot reach the user's.
    """
    folder = tmp_path_factory.mktemp('user-config')
    monkeypatch.setenv('XDG_CONFIG_HOME', str(folder))
    monkeypatch.setenv('APPDATA', str(folder))
    yield


@pytest.fixture(autouse=True)
def _light_colour_scheme():
    """The active colour tokens are module state; every test starts and ends with the light palette."""
    from app.ui import theme
    if hasattr(theme, 'PALETTES'):
        theme.TOKENS.clear()
        theme.TOKENS.update(theme.PALETTES['light'])
    yield
    if hasattr(theme, 'PALETTES'):
        theme.TOKENS.clear()
        theme.TOKENS.update(theme.PALETTES['light'])


@pytest.fixture(autouse=True)
def _no_host_colour_scheme(request, monkeypatch):
    """Windows in tests neither read the desktop's colour scheme nor start a ``gdbus monitor``.

    The adapter's own tests (``test_system_appearance.py``) use stub host tools instead.
    """
    if request.module.__name__.endswith('test_system_appearance'):
        yield
        return
    try:
        from app.ui import system_appearance
    except ImportError:
        yield
        return
    monkeypatch.setattr(system_appearance, 'read_preference', lambda timeout=0.5: None)
    monkeypatch.setattr(system_appearance, 'watch', lambda callback: (lambda: None))
    yield


class FakeTrayIcon:
    """Stands in for ``app.ui.tray_icon.TrayIcon``: records what the window shows and pretends to be docked."""

    instances = []

    def __init__(self, root, on_activate, on_menu):
        self.root, self.on_activate, self.on_menu = root, on_activate, on_menu
        self.states = []
        self.is_docked = True
        self.destroyed = False
        FakeTrayIcon.instances.append(self)

    @property
    def state(self):
        return self.states[-1] if self.states else None

    def show(self, state):
        if not self.states or self.states[-1] != state:
            self.states.append(state)

    def docked(self):
        return self.is_docked and not self.destroyed

    def destroy(self):
        self.destroyed = True


@pytest.fixture(autouse=True)
def _no_host_tray(request, monkeypatch):
    """Windows in tests dock no real tray icon; the adapter's own tests (``test_tray_icon.py``) do."""
    FakeTrayIcon.instances = []
    if request.module.__name__.endswith('test_tray_icon'):
        yield
        return
    try:
        from app.ui import tray_icon
    except ImportError:
        yield
        return
    monkeypatch.setattr(tray_icon, 'TrayIcon', FakeTrayIcon)
    yield
