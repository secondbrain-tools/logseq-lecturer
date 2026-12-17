"""The operating system's colour-scheme preference (add-dark-colour-scheme).

A driven adapter without ``tkinter``. On Linux it reads the ``color-scheme`` key of the XDG
Desktop Portal (``org.freedesktop.appearance``) with GLib's ``gdbus`` tool and falls back to
GNOME's ``color-scheme`` setting through ``gsettings``. Other platforms report no preference.
Every failure, missing tool or timeout means "no preference"; nothing here raises.
"""
import re
import subprocess
import sys
import threading
import time

PORTAL = ("--session", "--dest", "org.freedesktop.portal.Desktop", "--object-path", "/org/freedesktop/portal/desktop")
PORTAL_VALUES = {1: "dark", 2: "light"}  # 0 means no preference
_UINT = re.compile(r"uint32 (\d+)")
_CHANGED = re.compile(r"SettingChanged \('org\.freedesktop\.appearance', 'color-scheme', <uint32 (\d+)>\)")


def _run(arguments, deadline):
    timeout = deadline - time.monotonic()
    if timeout <= 0:
        return None
    try:
        result = subprocess.run(arguments, capture_output=True, text=True, timeout=timeout, check=False)
    except (OSError, subprocess.SubprocessError):
        return None
    return result.stdout if result.returncode == 0 else None


def _portal(deadline):
    """``"dark"``, ``"light"``, ``None`` (no preference) or ``False`` (no readable portal)."""
    for method in ("ReadOne", "Read"):
        answer = _run(["gdbus", "call", *PORTAL, "--method", f"org.freedesktop.portal.Settings.{method}",
                       "org.freedesktop.appearance", "color-scheme"], deadline)
        if answer is None:
            continue
        match = _UINT.search(answer)
        return PORTAL_VALUES.get(int(match.group(1))) if match else False
    return False


def _gnome(deadline):
    answer = _run(["gsettings", "get", "org.gnome.desktop.interface", "color-scheme"], deadline)
    if answer is None:
        return None
    value = answer.strip().strip("'")
    return {"prefer-dark": "dark", "prefer-light": "light", "default": "light"}.get(value)


def read_preference(timeout=0.5):
    """``"dark"`` or ``"light"`` as the system prefers, or ``None`` when it states none or cannot be read.

    ``timeout`` (seconds) bounds the whole read, fallback included; it runs before the first window.
    """
    if not sys.platform.startswith("linux"):
        return None
    deadline = time.monotonic() + timeout
    preference = _portal(deadline)
    if preference is not False:
        return preference
    return _gnome(deadline)


def watch(callback):
    """Call ``callback(preference)`` on the reader thread for each portal change; return ``stop``.

    ``stop()`` ends the monitor process and returns it (``None`` when nothing was started).
    """
    if not sys.platform.startswith("linux"):
        return lambda: None
    try:
        process = subprocess.Popen(["gdbus", "monitor", *PORTAL], stdout=subprocess.PIPE,
                                   stderr=subprocess.DEVNULL, text=True)
    except OSError:
        return lambda: None

    def read():
        try:
            for line in process.stdout:
                match = _CHANGED.search(line)
                if match:
                    callback(PORTAL_VALUES.get(int(match.group(1))))
        except (OSError, ValueError):
            pass  # stop() closed the pipe

    reader = threading.Thread(target=read, name="system-appearance", daemon=True)

    reader.start()

    def stop():
        if process.poll() is None:
            process.terminate()
            try:
                process.wait(timeout=1)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()
        reader.join(1)
        if process.stdout:
            process.stdout.close()
        return process
    return stop


def resolve(setting, preference):
    """The colour scheme in use: ``"light"`` or ``"dark"``; Match system (``"system"``) without a preference is light."""
    if setting in ("light", "dark"):
        return setting
    return "dark" if preference == "dark" else "light"
