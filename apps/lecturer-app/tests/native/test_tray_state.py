"""The tray's symbol and tooltip (suite-distribution, "Show the application state in the system tray")."""
import pytest

from app.ui.tray_state import SYMBOLS, TrayInput, tray_state


def _input(**changes):
    values = dict(connected=True, auto_generate="off", running=False, errors=0, warnings=0, failed=False, ran=True)
    values.update(changes)
    return TrayInput(**values)


# Each condition alone, in priority order.
CONDITIONS = [
    ("disconnected", dict(connected=False)),
    ("generating", dict(running=True)),
    ("errors", dict(errors=1)),
    ("warnings", dict(warnings=2)),
    ("watching", dict(auto_generate="watching")),
]


@pytest.mark.parametrize("symbol,changes", CONDITIONS)
def test_each_condition_alone_shows_its_symbol(symbol, changes):
    assert tray_state(_input(**changes)).symbol == symbol


def test_nothing_to_report_is_idle():
    assert tray_state(_input()).symbol == "idle"


def test_a_failed_run_shows_the_error_symbol():
    assert tray_state(_input(failed=True)).symbol == "errors"


def test_an_automatic_generation_counts_as_running():
    assert tray_state(_input(auto_generate="generating")).symbol == "generating"


@pytest.mark.parametrize("higher,lower", [(high, low) for high in range(len(CONDITIONS)) for low in range(high + 1, len(CONDITIONS))])
def test_the_first_condition_that_applies_wins(higher, lower):
    symbol, first = CONDITIONS[higher]
    assert tray_state(_input(**{**CONDITIONS[lower][1], **first})).symbol == symbol


def test_every_symbol_is_named():
    assert set(SYMBOLS) == {"disconnected", "generating", "errors", "warnings", "watching", "idle"}


def test_tooltip_while_watching():
    """Scenario "Auto-generate is watching"."""
    assert tray_state(_input(auto_generate="watching")).tooltip == (
        "Logseq Lecturer · Connected · Auto-generate: watching for changes · Latest run: no problems")


def test_tooltip_counts_errors_and_warnings():
    """Scenario "An error outranks watching"."""
    state = tray_state(_input(auto_generate="watching", errors=1, warnings=1))
    assert state.symbol == "errors"
    assert "Latest run: 1 error, 1 warning" in state.tooltip


def test_tooltip_uses_plurals_and_leaves_out_zero_counts():
    assert tray_state(_input(errors=2)).tooltip.endswith("Latest run: 2 errors")
    assert tray_state(_input(warnings=3)).tooltip.endswith("Latest run: 3 warnings")


def test_tooltip_for_a_failed_run():
    assert tray_state(_input(failed=True)).tooltip.endswith("Latest run: failed")


def test_tooltip_when_not_connected():
    """Scenario "Not connected outranks every other state"."""
    state = tray_state(_input(connected=False, errors=1, auto_generate="watching"))
    assert state.symbol == "disconnected"
    assert state.tooltip.startswith("Logseq Lecturer · Not connected · ")


def test_tooltip_while_generating():
    assert "Generating…" in tray_state(_input(running=True)).tooltip
    assert "Generating…" in tray_state(_input(auto_generate="generating")).tooltip


def test_no_run_part_before_the_first_run():
    assert tray_state(_input(ran=False)).tooltip == "Logseq Lecturer · Connected · Auto-generate: off"
