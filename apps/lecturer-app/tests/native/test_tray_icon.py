"""The tray symbols and both tray adapters, against real Tk.

The ``tk systray`` tests create a real tray icon; on a desktop with a system tray it appears for a
moment. The StatusNotifierItem tests use a private ``dbus-daemon`` and a stand-in watcher
(``private_bus.py``), never the desktop's own bus.
"""
import itertools
import threading
import tkinter as tk

import pytest

from app.ui import tray_icon
from app.ui.status_notifier import ITEM_INTERFACE, ITEM_PATH
from app.ui.tray_state import SYMBOLS, TrayState
from private_bus import Client, wait

LIGHT_PANEL, DARK_PANEL = (0xEF, 0xF0, 0xF1), (0x20, 0x23, 0x26)


@pytest.fixture
def root():
    try:
        window = tk.Tk()
    except tk.TclError:
        pytest.skip('Tk display unavailable')
    window.withdraw()
    yield window
    window.destroy()


def _grey_values(image, panel):
    """The luminance of every pixel of ``image`` laid over ``panel``."""
    values = []
    for y in range(image.height()):
        for x in range(image.width()):
            if image.transparency_get(x, y):
                rgb = panel
            else:
                rgb = image.get(x, y)
            r, g, b = rgb
            values.append(0.2126 * r + 0.7152 * g + 0.0722 * b)
    return values


def _grey_distance(first, second, panel):
    a, b = _grey_values(first, panel), _grey_values(second, panel)
    return sum(abs(x - y) for x, y in zip(a, b)) / len(a)


@pytest.mark.parametrize("size", [16, 22, 32])
def test_every_symbol_renders_at_tray_sizes(root, size):
    for symbol in SYMBOLS:
        image = tray_icon.symbol_image(root, symbol, size)
        assert (image.width(), image.height()) == (size, size)
        assert not image.transparency_get(size // 2, size // 2), symbol


def test_idle_symbol_shows_the_stacked_slides(root):
    icon = tray_icon.symbol_image(root, "idle", 22)
    assert icon.transparency_get(2, 2)
    assert icon.get(9, 3) == (8, 119, 109)
    assert not icon.transparency_get(1, 16)
    assert not icon.transparency_get(4, 16)


def test_symbols_differ_without_colour(root):
    """Each pair of symbols differs in grey values on light and dark panels, so none relies on colour alone."""
    images = {symbol: tray_icon.symbol_image(root, symbol, 22) for symbol in SYMBOLS}
    for first, second in itertools.combinations(SYMBOLS, 2):
        for panel in (LIGHT_PANEL, DARK_PANEL):
            assert _grey_distance(images[first], images[second], panel) > 4, (first, second, panel)


def test_identical_symbols_have_no_grey_distance(root):
    """Negative control for the distance measure."""
    image = tray_icon.symbol_image(root, "warnings", 22)
    assert _grey_distance(image, tray_icon.symbol_image(root, "warnings", 22), LIGHT_PANEL) == 0


def test_generating_frames_turn(root):
    frames = [tray_icon.symbol_image(root, "generating", 22, frame) for frame in range(tray_icon.FRAMES)]
    assert tray_icon.FRAMES == 6
    for first, second in itertools.combinations(frames, 2):
        assert _grey_distance(first, second, LIGHT_PANEL) > 0


def test_adapter_shows_states_and_can_be_created_again(root):
    clicks = []
    icon = tray_icon.TrayIcon(root, on_activate=lambda: clicks.append("activate"), on_menu=lambda: clicks.append("menu"), bus=None)
    try:
        assert root.tk.call("tk", "systray", "exists") in (1, "1", True)
        icon.show(TrayState("warnings", "Logseq Lecturer · Connected · Latest run: 1 warning"))
        assert root.tk.call("tk", "systray", "configure", "-text") == "Logseq Lecturer · Connected · Latest run: 1 warning"
        assert str(root.tk.call("tk", "systray", "configure", "-image")) == str(tray_icon.symbol_image(root, "warnings", icon.size))
        assert isinstance(icon.docked(), bool)
    finally:
        icon.destroy()
    assert root.tk.call("tk", "systray", "exists") in (0, "0", False)
    again = tray_icon.TrayIcon(root, on_activate=lambda: None, on_menu=lambda: None, bus=None)
    again.destroy()


def test_generating_animates_until_another_state(root):
    icon = tray_icon.TrayIcon(root, on_activate=lambda: None, on_menu=lambda: None, bus=None)
    try:
        icon.show(TrayState("generating", "Generating…"))
        seen = set()
        for _ in range(tray_icon.FRAMES):
            seen.add(str(root.tk.call("tk", "systray", "configure", "-image")))
            icon._next_frame()
        assert len(seen) == tray_icon.FRAMES
        icon.show(TrayState("idle", "idle"))
        assert icon._animation is None
        assert str(root.tk.call("tk", "systray", "configure", "-image")) == str(tray_icon.symbol_image(root, "idle", icon.size))
    finally:
        icon.destroy()


def test_clicks_reach_the_callbacks(root):
    calls = []
    icon = tray_icon.TrayIcon(root, on_activate=lambda: calls.append("activate"), on_menu=lambda: calls.append("menu"), bus=None)
    try:
        root.tk.eval(root.tk.call("tk", "systray", "configure", "-button1"))
        root.tk.eval(root.tk.call("tk", "systray", "configure", "-button3"))
        assert calls == ["activate", "menu"]
    finally:
        icon.destroy()


# ------------------------------------------------------------------ StatusNotifierItem backend

def test_pixmaps_are_argb_in_network_byte_order(root):
    width, height, data = tray_icon.symbol_pixmap(root, "idle", 22)
    assert (width, height, len(data)) == (22, 22, 22 * 22 * 4)

    def pixel(x, y):
        offset = 4 * (y * width + x)
        return tuple(data[offset:offset + 4])

    assert pixel(0, 0)[0] == 0  # the rounded corner is transparent
    assert pixel(16, 14) == (255, 0x08, 0x77, 0x6D)  # opaque teal on the front slide


def _pump(root, condition, timeout=3.0):
    """Run Tk's main loop until ``condition()``: tkinter accepts calls from other threads only then."""
    import time
    deadline = time.monotonic() + timeout

    def poll():
        if condition() or time.monotonic() > deadline:
            root.quit()
        else:
            root.after(10, poll)

    root.after(10, poll)
    root.mainloop()
    return condition()


def test_with_a_tray_watcher_the_icon_is_a_status_notifier_item(root, bus, watcher):
    icon = tray_icon.TrayIcon(root, on_activate=lambda: None, on_menu=lambda: None, bus=bus)
    client = Client(bus)
    try:
        assert icon.backend == "status-notifier" and icon.docked()
        icon.show(TrayState("errors", "Logseq Lecturer · Connected · Latest run: 1 error"))
        reply = client.call(icon._item.name, ITEM_PATH, "org.freedesktop.DBus.Properties", "GetAll", "s",
                            (ITEM_INTERFACE,))
        properties = {name: value for name, (_signature, value) in reply.body[0].items()}
        assert properties["IconPixmap"] == [tray_icon.symbol_pixmap(root, "errors", icon.size),
                                            tray_icon.symbol_pixmap(root, "errors", 2 * icon.size)]
        assert properties["ToolTip"][3] == "Logseq Lecturer · Connected · Latest run: 1 error"
        assert root.tk.call("tk", "systray", "exists") in (0, "0", False)  # no XEmbed icon besides it
    finally:
        client.close()
        icon.destroy()
    assert not icon.docked()


def test_bus_clicks_reach_tk_on_the_main_thread(root, bus, watcher):
    calls = []
    icon = tray_icon.TrayIcon(root, on_activate=lambda: calls.append(("activate", threading.current_thread())),
                              on_menu=lambda: calls.append(("menu", threading.current_thread())), bus=bus)
    client = Client(bus)

    def click():
        client.call(icon._item.name, ITEM_PATH, ITEM_INTERFACE, "Activate", "ii", (5, 5))
        client.call(icon._item.name, ITEM_PATH, ITEM_INTERFACE, "ContextMenu", "ii", (5, 5))
    try:
        # The tray clicks while the main loop runs, as in the app.
        root.after(0, lambda: threading.Thread(target=click, daemon=True).start())
        assert _pump(root, lambda: len(calls) == 2)
        assert calls == [("activate", threading.main_thread()), ("menu", threading.main_thread())]
    finally:
        client.close()
        icon.destroy()


def test_generating_frames_reach_the_bus(root, bus, watcher):
    icon = tray_icon.TrayIcon(root, on_activate=lambda: None, on_menu=lambda: None, bus=bus)
    try:
        icon.show(TrayState("generating", "Generating…"))
        icon._next_frame()
        assert icon._item.pixmaps[0] == tray_icon.symbol_pixmap(root, "generating", icon.size, 1)
        assert wait(lambda: watcher.signals.count("NewIcon") >= 3)
    finally:
        icon.destroy()


def test_without_a_tray_watcher_tk_systray_is_used(root, bus):
    icon = tray_icon.TrayIcon(root, on_activate=lambda: None, on_menu=lambda: None, bus=bus)
    try:
        assert icon.backend == "tk-systray"
        assert root.tk.call("tk", "systray", "exists") in (1, "1", True)
    finally:
        icon.destroy()
