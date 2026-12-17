"""Reading the system colour-scheme preference (add-dark-colour-scheme, task 3.1).

The real adapter runs against stub ``gdbus`` and ``gsettings`` programs on a temporary ``PATH``,
so the child-process boundary is real; only the host tools are replaced.
"""
import threading
import time

import pytest

from app.ui import system_appearance as appearance

PORTAL = 'org.freedesktop.portal.Settings'


def _tool(directory, name, body):
    path = directory / name
    path.write_text('#!/bin/sh\n' + body)
    path.chmod(0o755)


def _gdbus(directory, read_one=None, read=None, monitor=None, sleep=None):
    """A ``gdbus`` stub: ``ReadOne`` and ``Read`` print their answer or fail; ``monitor`` prints lines."""
    def answer(text):
        return f'  printf "%s\\n" "{text}"; exit 0' if text is not None else '  echo "No such method" >&2; exit 1'
    body = 'case "$*" in\n'
    if sleep:
        body += f'  *call*) /bin/sleep {sleep};;\n'
    body += f'  *{PORTAL}.ReadOne*)\n{answer(read_one)};;\n'
    body += f'  *{PORTAL}.Read*)\n{answer(read)};;\n'
    if monitor is not None:
        lines = ''.join(f'printf "%s\\n" "{line}"; ' for line in monitor)
        body += f'  monitor*) {lines}exec /bin/sleep 30;;\n'
    body += '  *) exit 1;;\nesac\n'
    _tool(directory, 'gdbus', body)


@pytest.fixture
def tools(tmp_path, monkeypatch):
    monkeypatch.setenv('PATH', str(tmp_path))
    monkeypatch.setattr(appearance.sys, 'platform', 'linux')
    return tmp_path


@pytest.mark.parametrize(('value', 'expected'), [(1, 'dark'), (2, 'light'), (0, None)])
def test_the_portal_answer_decides(tools, value, expected):
    _gdbus(tools, read_one=f'(<uint32 {value}>,)')
    assert appearance.read_preference() == expected


def test_an_older_portal_is_read_with_read(tools):
    _gdbus(tools, read_one=None, read='(<<uint32 1>>,)')
    assert appearance.read_preference() == 'dark'


@pytest.mark.parametrize(('setting', 'expected'), [("'prefer-dark'", 'dark'), ("'prefer-light'", 'light'),
                                                   ("'default'", 'light')])
def test_without_a_portal_the_gnome_setting_decides(tools, setting, expected):
    _gdbus(tools, read_one=None, read=None)
    _tool(tools, 'gsettings', f'printf "%s\\n" "{setting}"\n')
    assert appearance.read_preference() == expected


def test_no_tools_mean_no_preference(tools):
    assert appearance.read_preference() is None


def test_garbage_and_failures_mean_no_preference(tools):
    _gdbus(tools, read_one='(<string blue>,)')
    _tool(tools, 'gsettings', 'exit 3\n')
    assert appearance.read_preference() is None


def test_a_hanging_tool_is_given_up_after_the_timeout(tools):
    _gdbus(tools, read_one='(<uint32 1>,)', sleep=5)
    started = time.monotonic()
    assert appearance.read_preference(timeout=0.3) is None
    # The limit covers the whole read, the fallbacks included.
    assert time.monotonic() - started < 0.8


def test_other_platforms_have_no_preference(tools, monkeypatch):
    _gdbus(tools, read_one='(<uint32 1>,)')
    monkeypatch.setattr(appearance.sys, 'platform', 'win32')
    assert appearance.read_preference() is None
    assert appearance.watch(lambda preference: None)() is None


def test_watch_reports_each_change_until_stopped(tools):
    _gdbus(tools, monitor=[
        "/org/freedesktop/portal/desktop: org.freedesktop.portal.Settings.SettingChanged "
        "('org.freedesktop.appearance', 'color-scheme', <uint32 1>)",
        "/org/freedesktop/portal/desktop: org.freedesktop.portal.Settings.SettingChanged "
        "('org.gnome.desktop.interface', 'clock-format', <'24h'>)",
        "/org/freedesktop/portal/desktop: org.freedesktop.portal.Settings.SettingChanged "
        "('org.freedesktop.appearance', 'color-scheme', <uint32 2>)",
    ])
    seen, done = [], threading.Event()

    def changed(preference):
        seen.append(preference)
        if len(seen) == 2:
            done.set()
    stop = appearance.watch(changed)
    try:
        assert done.wait(5)
    finally:
        process = stop()
    assert seen == ['dark', 'light']
    assert process is not None and process.poll() is not None


def test_watch_without_gdbus_does_nothing(tools):
    assert appearance.watch(lambda preference: None)() is None


@pytest.mark.parametrize(('setting', 'preference', 'expected'), [
    ('system', 'dark', 'dark'), ('system', 'light', 'light'), ('system', None, 'light'),
    ('light', 'dark', 'light'), ('dark', 'light', 'dark'), ('dark', None, 'dark'),
])
def test_resolve_the_setting_against_the_preference(setting, preference, expected):
    assert appearance.resolve(setting, preference) == expected

