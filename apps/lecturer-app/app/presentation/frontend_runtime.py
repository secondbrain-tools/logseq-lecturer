from __future__ import annotations

import os
import importlib
import importlib.util
import shlex
import shutil
import sys
import subprocess
from pathlib import Path
from typing import Any

import webbrowser

from app.config import get_user_config_dir


class LaunchResult(dict):
    """Dictionary result for presentation frontend launch diagnostics."""


def open_presentation_frontend(url: str, title: str, config: dict[str, Any]) -> str:
    return open_presentation_frontend_detailed(url, title, config)["runtime"]


def open_presentation_frontend_detailed(
    url: str, title: str, config: dict[str, Any]
) -> LaunchResult:
    frontend_config = config.get("presentation-frontend", {}).get("runtime", {})
    runtime_name = frontend_config.get("name", "chromium")

    if runtime_name == "browser":
        webbrowser.open(url)
        return LaunchResult(
            runtime="browser",
            command=["webbrowser.open", url],
            fallback=False,
        )
    if runtime_name == "command":
        command = _command_runtime_command(url, title, frontend_config)
        _detached_popen(command)
        return LaunchResult(runtime="command", command=command, fallback=False)
    if runtime_name == "pywebview":
        _ensure_pywebview_available()
        command = _pywebview_runtime_command(url, title, frontend_config)
        _detached_popen(command)
        return LaunchResult(runtime="pywebview", command=command, fallback=False)

    return _open_chromium_runtime(url, title, frontend_config)


def _open_chromium_runtime(
    url: str, title: str, runtime_config: dict[str, Any]
) -> str:
    configured = runtime_config.get("executable", "auto")
    executable = _resolve_chromium_executable(configured)
    if not executable:
        if not configured or configured == "auto":
            webbrowser.open(url)
            return LaunchResult(
                runtime="browser (fallback: no usable Chromium found)",
                command=["webbrowser.open", url],
                fallback=True,
            )
        raise RuntimeError(
            "No Chromium-compatible browser found. Configure "
            "presentation-frontend.runtime.executable or use runtime name 'browser'."
        )

    args = runtime_config.get("args") or ["--app={url}", "--new-window"]
    profile_dir = Path(get_user_config_dir()) / "chromium-presentation-profile"
    formatted_args = [
        str(arg).format(url=url, title=title, profile_dir=str(profile_dir))
        for arg in args
    ]

    command = [executable, *formatted_args]
    _detached_popen(command)
    return LaunchResult(
        runtime=f"chromium ({executable})",
        command=command,
        fallback=False,
    )


def _command_runtime_command(
    url: str, title: str, runtime_config: dict[str, Any]
) -> list[str]:
    command = runtime_config.get("command")
    if not command:
        raise RuntimeError("presentation-frontend.runtime.command is required.")
    if isinstance(command, str):
        parts = shlex.split(command)
    else:
        parts = [str(part) for part in command]
    return [part.format(url=url, title=title) for part in parts]


def _webview_command_prefix() -> list[str]:
    if getattr(sys, "frozen", False):
        return [sys.executable, "presentation-webview"]
    script = Path(__file__).with_name("webview_process.py")
    return [sys.executable, str(script)]


def _pywebview_runtime_command(
    url: str, title: str, runtime_config: dict[str, Any]
) -> list[str]:
    command = [*_webview_command_prefix(), "--url", url, "--title", title]
    gui = runtime_config.get("gui")
    if gui:
        command.extend(["--gui", str(gui)])
    return command


def _ensure_pywebview_available() -> None:
    if importlib.util.find_spec("webview") is None:
        raise RuntimeError(
            "Presentation runtime 'pywebview' is selected, but pywebview is not "
            "installed. Install it with the optional presentation dependencies or "
            "change Settings -> Presentation Frontend -> Runtime to 'chromium' or "
            "'browser'."
        )
    if _pywebview_backend_hint() is None:
        raise RuntimeError(
            "Presentation runtime 'pywebview' is selected, but no pywebview GUI "
            "backend is available. Install the optional presentation extra "
            "(`uv sync --extra presentation`) for qtpy, PyQt6, and "
            "PyQt6-WebEngine, or install GTK bindings (PyGObject/gi), or "
            "change Settings -> Presentation Frontend -> Runtime to 'chromium' "
            "or 'browser'."
        )


def _pywebview_backend_hint() -> str | None:
    try:
        importlib.import_module("qtpy.QtWebEngineWidgets")
        return "qt"
    except ImportError:
        pass
    if importlib.util.find_spec("gi") is not None:
        return "gtk"
    return None


def _resolve_chromium_executable(configured: str | None) -> str | None:
    if configured and configured != "auto":
        expanded = os.path.expanduser(configured)
        resolved = expanded if os.path.exists(expanded) else shutil.which(configured)
        if resolved and _browser_executable_works(resolved):
            return resolved
        raise RuntimeError(
            f"Configured Chromium executable is not usable: {configured}"
        )

    candidates = [
        "chromium",
        "chromium-browser",
        "google-chrome",
        "google-chrome-stable",
        "brave-browser",
        "microsoft-edge",
        "msedge",
    ]
    if os.name == "nt":
        candidates.extend(["chrome", "msedge"])
    elif os.uname().sysname == "Darwin":
        mac_paths = [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Chromium.app/Contents/MacOS/Chromium",
            "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
        ]
        for path in mac_paths:
            if os.path.exists(path):
                return path

    for candidate in candidates:
        resolved = shutil.which(candidate)
        if resolved and _browser_executable_works(resolved):
            return resolved
    return None


def _browser_executable_works(executable: str) -> bool:
    try:
        result = subprocess.run(
            [executable, "--version"],
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=2,
            check=False,
        )
    except (OSError, subprocess.TimeoutExpired):
        return False
    return result.returncode == 0


def _detached_popen(cmd: list[str]) -> None:
    kwargs: dict[str, Any] = {
        "stdin": subprocess.DEVNULL,
        "stdout": subprocess.DEVNULL,
        "stderr": subprocess.DEVNULL,
    }
    if os.name == "nt":
        kwargs["creationflags"] = subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP
    else:
        kwargs["start_new_session"] = True
    subprocess.Popen(cmd, **kwargs)
