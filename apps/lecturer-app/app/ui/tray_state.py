"""The tray icon's symbol and tooltip, derived from the main window's state (no toolkit).

suite-distribution, "Show the application state in the system tray": the icon shows the
first state that applies, in the order of ``SYMBOLS``; the tooltip names every state.
"""
from dataclasses import dataclass

# Priority order: the first symbol whose condition applies is shown.
SYMBOLS = ("disconnected", "generating", "errors", "warnings", "watching", "idle")

AUTO_GENERATE_TEXT = {
    "off": "Auto-generate: off",
    "watching": "Auto-generate: watching for changes",
    "generating": "Generating…",
}


@dataclass(frozen=True)
class TrayInput:
    connected: bool
    auto_generate: str = "off"  # "off", "watching" or "generating"
    running: bool = False  # any generation, also one the user started
    errors: int = 0  # of the latest run
    warnings: int = 0
    failed: bool = False  # the latest run failed
    ran: bool = False  # a run finished in this session


@dataclass(frozen=True)
class TrayState:
    symbol: str
    tooltip: str


def _symbol(state):
    if not state.connected:
        return "disconnected"
    if state.running or state.auto_generate == "generating":
        return "generating"
    if state.failed or state.errors:
        return "errors"
    if state.warnings:
        return "warnings"
    if state.auto_generate == "watching":
        return "watching"
    return "idle"


def _count(number, noun):
    return f"{number} {noun}{'' if number == 1 else 's'}"


def _latest_run(state):
    if state.failed:
        return "Latest run: failed"
    counts = [_count(n, noun) for n, noun in ((state.errors, "error"), (state.warnings, "warning")) if n]
    return "Latest run: " + (", ".join(counts) if counts else "no problems")


def tray_state(state):
    """The symbol and tooltip for ``state`` (a ``TrayInput``)."""
    generating = state.running or state.auto_generate == "generating"
    parts = ["Logseq Lecturer",
             "Connected" if state.connected else "Not connected",
             AUTO_GENERATE_TEXT["generating" if generating else state.auto_generate]]
    if state.ran and not generating:
        parts.append(_latest_run(state))
    return TrayState(_symbol(state), " · ".join(parts))
