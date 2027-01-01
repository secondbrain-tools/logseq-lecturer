"""The main window and its tray icon (add-tray-icon, tasks 4.1 and 4.2).

The tray is the ``FakeTrayIcon`` of ``conftest.py``: it records the states the window shows and
can pretend that no tray took the icon. The adapter itself is tested in ``test_tray_icon.py``.
"""
from contextlib import contextmanager
from types import SimpleNamespace
from unittest.mock import patch

import pytest

from app.authoring.diagnostics import DiagnosticReport
from test_problem_list import outside
from test_publish_page import SyncThread, _automatic_run, _connected, _fake_watcher, _window


@pytest.fixture
def app(tmp_path):
    yield from _window(tmp_path)


@contextmanager
def _app_with(tmp_path, config_text):
    windows = _window(tmp_path, config_text=config_text)
    window, ui = next(windows)
    window.yaml_config.config['output-dir'] = str(tmp_path / 'output')
    try:
        yield window, ui
    finally:
        windows.close()


def _report(*severities):
    return [SimpleNamespace(report=DiagnosticReport(tuple(
        outside(severity=severity, node=f'00000000-0000-0000-0000-0000000001{index:02d}')
        for index, severity in enumerate(severities))))]


@contextmanager
def _auto_generate_on(window):
    with _fake_watcher(window), patch('app.ui.auto_generate_ui.Thread', SyncThread):
        window.toggle_auto_generate()
        window.update()
        yield


def _shown(window):
    window.deiconify()
    window.update()


# ------------------------------------------------------------------ state (task 4.1)

def test_the_tray_follows_connection_auto_generate_and_automatic_runs(app):
    window, _ui = app
    tray = window.tray
    assert tray.state.symbol == 'disconnected'
    _connected(window)
    assert tray.state.symbol == 'idle'
    with _auto_generate_on(window):
        # Scenario "Auto-generate is watching".
        _automatic_run(window, ('started', None), ('completed', []))
        assert tray.state.symbol == 'watching'
        assert tray.state.tooltip == ('Logseq Lecturer · Connected · Auto-generate: watching for changes · '
                                      'Latest run: no problems')
        # Scenario "An error outranks watching".
        _automatic_run(window, ('started', None), ('completed', _report('error', 'warning')))
        assert tray.state.symbol == 'errors'
        assert 'Latest run: 1 error, 1 warning' in tray.state.tooltip
        # Scenario "Not connected outranks every other state".
        # The connection watcher sets the status and then reports the change.
        window.connection_status = False
        window.on_connection_status_changed(False)
        assert tray.state.symbol == 'disconnected'
        assert 'Not connected' in tray.state.tooltip


def test_a_generation_shows_generating_and_then_its_result(app):
    """Scenario "A generation is running"."""
    window, ui = app
    _connected(window)
    window._show_problems({'Lecture 3': [outside(severity='warning')]}, '10:00:00')
    window.update_readiness()
    assert window.tray.state.symbol == 'warnings'
    seen = {}

    def generate(progress_callback, *args, cancel=None, **kwargs):
        seen['during'] = window.tray.state.symbol
        return _report('error')

    ui.generate = generate
    with patch('app.gui.threading.Thread', SyncThread):
        window.start_generation()
        window.update()
    assert seen['during'] == 'generating'
    assert window.tray.state.symbol == 'errors'


def test_a_failed_generation_shows_the_error_symbol(app):
    window, ui = app
    _connected(window)

    def generate(*args, **kwargs):
        raise RuntimeError('typst exited with status 1')

    ui.generate = generate
    with patch('app.gui.threading.Thread', SyncThread):
        window.start_generation()
        window.update()
    assert window.tray.state.symbol == 'errors'
    assert window.tray.state.tooltip.endswith('Latest run: failed')


def test_without_the_setting_there_is_no_tray_icon(tmp_path):
    with _app_with(tmp_path, 'appearance: {tray-icon: false}\n') as (window, _ui):
        assert window.tray is None


# ------------------------------------------------------------------ show, hide and the menu (task 4.1)

def test_a_click_on_the_icon_hides_and_shows_the_window(app):
    """Scenario "Show and hide from the tray"."""
    window, _ui = app
    _shown(window)
    window.publish_page.search_var.set('Lecture')
    window.tray.on_activate()
    window.update()
    assert window.state() == 'withdrawn'
    window.tray.on_activate()
    window.update()
    assert window.state() == 'normal'
    assert window.publish_page.search_var.get() == 'Lecture'


def test_without_a_docked_icon_a_click_minimizes_instead_of_hiding(app):
    window, _ui = app
    _shown(window)
    window.tray.is_docked = False
    window.tray.on_activate()
    window.update()
    assert window.state() == 'iconic'


def _menu_entries(menu):
    entries = []
    for index in range(menu.index('end') + 1):
        kind = menu.type(index)
        if kind == 'separator':
            entries.append(('-', None))
        else:
            entries.append((menu.entrycget(index, 'label'), str(menu.entrycget(index, 'state'))))
    return entries


def test_the_tray_menu_offers_the_window_actions(app):
    window, _ui = app
    _shown(window)
    menu = window._tray_menu()
    assert _menu_entries(menu) == [
        ('Logseq Lecturer · Not connected · Auto-generate: off', 'disabled'), ('-', None),
        ('Hide window', 'normal'), ('Generate', 'disabled'), ('Auto-generate on change', 'disabled'),
        ('Show the window when an automatic update has problems', 'normal'), ('-', None),
        ('Settings…', 'normal'), ('Quit', 'normal')]
    _connected(window)
    window.withdraw()
    labels = dict(_menu_entries(window._tray_menu()))
    assert labels['Show window'] == 'normal'
    assert labels['Generate'] == 'normal' and labels['Auto-generate on change'] == 'normal'


def test_the_tray_menu_changes_the_problem_option(app):
    window, _ui = app
    menu = window._tray_menu()
    index = next(i for i in range(menu.index('end') + 1) if menu.type(i) == 'checkbutton'
                 and menu.entrycget(i, 'label').startswith('Show the window'))
    menu.invoke(index)
    assert window.yaml_config.flag('show-window-on-problems') is False


def test_the_tray_menu_generates(app):
    window, _ui = app
    _connected(window)
    menu = window._tray_menu()
    index = next(i for i in range(menu.index('end') + 1) if menu.type(i) == 'command'
                 and menu.entrycget(i, 'label') == 'Generate')
    with patch.object(window, 'start_generation') as start:
        menu.invoke(index)
    start.assert_called_once_with()


# ------------------------------------------------------------------ minimize to the tray (task 4.2)

def _minimize(window):
    window.iconify()
    window.update()
    window._on_unmap(SimpleNamespace(widget=window))
    window.update()


def test_minimizing_hides_the_window_in_the_tray(tmp_path):
    """Scenario "Minimize while a tray is present"."""
    with _app_with(tmp_path, 'appearance: {minimize-to-tray: true}\n') as (window, _ui):
        # The window manager's Unmap reaches the handler.
        assert '_on_unmap' in window.bind('<Unmap>')
        _shown(window)
        geometry = window.wm_geometry()
        _minimize(window)
        assert window.state() == 'withdrawn'
        assert not window.live_server_ui.preview_window.closed
        window.tray.on_activate()
        window.update()
        assert window.state() == 'normal'
        assert window.wm_geometry() == geometry


def test_minimizing_without_a_tray_minimizes_as_usual(tmp_path):
    """Scenario "Minimize without a tray"."""
    with _app_with(tmp_path, 'appearance: {minimize-to-tray: true}\n') as (window, _ui):
        _shown(window)
        window.tray.is_docked = False
        _minimize(window)
        assert window.state() == 'iconic'


def test_minimizing_with_the_setting_off_minimizes_as_usual(app):
    window, _ui = app
    _shown(window)
    _minimize(window)
    assert window.state() == 'iconic'


def test_unmapping_a_child_widget_does_not_hide_the_window(tmp_path):
    with _app_with(tmp_path, 'appearance: {minimize-to-tray: true}\n') as (window, _ui):
        _shown(window)
        window._on_unmap(SimpleNamespace(widget=window.publish_page))
        window.update()
        assert window.state() == 'normal'


def test_the_window_comes_back_when_the_tray_goes_away(tmp_path):
    """Scenario "The tray goes away"."""
    with _app_with(tmp_path, 'appearance: {minimize-to-tray: true}\n') as (window, _ui):
        _shown(window)
        _minimize(window)
        assert window.state() == 'withdrawn'
        window._check_tray()
        assert window.state() == 'withdrawn'
        window.tray.is_docked = False
        window._check_tray()
        window.update()
        assert window.state() == 'normal'


# ------------------------------------------------------------------ problems (task 4.2)

def _hidden_with_auto_generate(window):
    _connected(window)
    _shown(window)
    window.tray.on_activate()
    window.update()
    assert window.state() == 'withdrawn'


def test_a_failed_automatic_update_shows_the_window_with_the_log(app):
    """Scenario "An automatic update fails while the window is in the tray"."""
    window, _ui = app
    _hidden_with_auto_generate(window)
    with _auto_generate_on(window):
        _automatic_run(window, ('started', None), ('failed', RuntimeError('typst exited with status 1')))
    assert window.state() == 'normal'
    assert window.notebook.select() == str(window.log_frame)


def test_an_automatic_update_with_an_error_shows_the_problems(app):
    """Scenario "An automatic update reports an error"."""
    window, _ui = app
    _connected(window)
    _shown(window)
    window.iconify()
    window.update()
    with _auto_generate_on(window):
        _automatic_run(window, ('started', None), ('completed', _report('error')))
    assert window.state() == 'normal'
    assert window.notebook.select() == str(window.problem_list)
    assert window.notebook.tab(window.problem_list, 'text') == 'Problems (1)'


def test_warnings_alone_keep_the_window_hidden(app):
    """Scenario "Warnings alone keep the window where it is"."""
    window, _ui = app
    _hidden_with_auto_generate(window)
    with _auto_generate_on(window):
        _automatic_run(window, ('started', None), ('completed', _report('warning', 'warning')))
    assert window.state() == 'withdrawn'
    assert window.tray.state.symbol == 'warnings'


def test_with_the_setting_off_a_failure_keeps_the_window_hidden(tmp_path):
    """Scenario "The setting is off"."""
    with _app_with(tmp_path, 'auto-generate: {show-window-on-problems: false}\n') as (window, _ui):
        _hidden_with_auto_generate(window)
        with _auto_generate_on(window):
            _automatic_run(window, ('started', None), ('failed', RuntimeError('stopped')))
        assert window.state() == 'withdrawn'
        assert window.tray.state.symbol == 'errors'


def test_a_generation_the_user_started_does_not_show_the_window(app):
    window, ui = app
    _hidden_with_auto_generate(window)
    ui.generate = lambda *args, **kwargs: _report('error')
    with patch('app.gui.threading.Thread', SyncThread):
        window.start_generation()
        window.update()
    assert window.state() == 'withdrawn'


# ------------------------------------------------------------------ Settings and closing (task 4.2)

def test_settings_turn_the_icon_off_and_on(app):
    window, _ui = app
    first = window.tray
    editor = window.edit_config('appearance')
    assert editor.no_tray_hint is None
    editor.tray_icon_check.invoke()
    with patch.object(window.auto_generator, 'reload_config'), patch.object(window, '_load_selection'):
        editor.save_and_close()
    assert first.destroyed and window.tray is None
    editor = window.edit_config('appearance')
    editor.tray_icon_check.invoke()
    with patch.object(window.auto_generator, 'reload_config'), patch.object(window, '_load_selection'):
        editor.save_and_close()
    assert window.tray is not None and window.tray is not first
    assert window.tray.state is not None


def test_turning_the_icon_off_shows_a_hidden_window(app):
    window, _ui = app
    _shown(window)
    window.tray.on_activate()
    window.update()
    editor = window.edit_config('appearance')
    editor.tray_icon_check.invoke()
    with patch.object(window.auto_generator, 'reload_config'), patch.object(window, '_load_selection'):
        editor.save_and_close()
    window.update()
    assert window.state() == 'normal'


def test_settings_name_a_missing_tray(app):
    window, _ui = app
    window.tray.is_docked = False
    editor = window.edit_config('appearance')
    assert editor.no_tray_hint.cget('text') == 'No system tray was found on this desktop.'
    editor.cancel_and_close()


def test_closing_removes_the_tray_icon(app):
    window, _ui = app
    tray = window.tray
    with patch.object(window, 'destroy'), patch.object(window.uiCalls, 'save_state'):
        window.on_closing()
    assert tray.destroyed and window.tray is None
    assert window.live_server_ui.preview_window.closed
