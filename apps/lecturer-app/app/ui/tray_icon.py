"""The system-tray icon: the symbols and the adapter that shows them.

suite-distribution, "Show the application state in the system tray". ``app.ui.tray_state``
decides which symbol and tooltip to show; this module only draws them. On Linux the icon is a
StatusNotifierItem on the D-Bus session bus (``app.ui.status_notifier``, ADR-suite-015): Tk's own
``tk systray`` docks through XEmbed, and KDE Plasma's ``xembedsniproxy`` shows such icons but sends
their clicks to a window Tk ignores. Where no StatusNotifierWatcher runs (and on Windows and macOS),
``tk systray`` is used. Tk allows one such icon per interpreter; the main window owns it.
"""
import base64
import io
import tkinter as tk

GRID = 22  # the symbols are drawn on a 22 x 22 grid
FRAMES = 6  # the generating badge turns by 30 degrees per frame
FRAME_MS = 120

TILE, INK = "#08776D", "#FFFFFF"  # the Lecturer logo's colours
DIM_TILE, DIM_INK = "#3B4649", "#97A4A8"


def _base(dim=False):
    """Keep the two-line outline above the status badge on the 22-pixel grid."""
    tile, ink = (DIM_TILE, DIM_INK) if dim else (TILE, INK)
    return (f'<path d="M1 9V19Q1 21 3 21H17M4 6V16Q4 18 6 18H20" fill="none" '
            f'stroke="{tile}" stroke-width="1.7" stroke-linecap="round"/>'
            f'<rect x="6" y="1" width="15.5" height="14" rx="2.5" fill="{tile}"/>'
            f'<circle cx="9.5" cy="5.5" r="1.4" fill="{ink}"/>'
            f'<circle cx="11" cy="10" r="1.15" fill="{ink}"/>'
            f'<path d="M13 5.5H18M14 10H18" stroke="{ink}" stroke-width="1.6" stroke-linecap="round"/>')


def _watching():
    """A teal badge with a circular arrow: auto-generate watches for changes."""
    return (f'<circle cx="16.5" cy="16.5" r="5.5" fill="#93D6D3" stroke="{TILE}" stroke-width="1.2"/>'
            '<path d="M18.88 14.84A2.9 2.9 0 1 0 19.3 17.3" fill="none" stroke="#0C2022" stroke-width="1.6" '
            'stroke-linecap="round"/>'
            '<path d="M19.75 15.2L20.9 17.95L17.85 17.25Z" fill="#0C2022" stroke="#0C2022" stroke-width="0.6" '
            'stroke-linejoin="round"/>')


def _generating(frame):
    """A light badge with two teal arcs, turned per frame."""
    angle = frame * 180 // FRAMES  # the two arcs repeat every 180 degrees
    return (f'<circle cx="16.5" cy="16.5" r="5.5" fill="#E4EBEC" stroke="{TILE}" stroke-width="1.2"/>'
            f'<g transform="rotate({angle} 16.5 16.5)" fill="none" stroke="#1F6F73" stroke-width="1.6" '
            'stroke-linecap="round">'
            '<path d="M16.5 13.4A3.1 3.1 0 0 1 19.6 16.5"/><path d="M16.5 19.6A3.1 3.1 0 0 1 13.4 16.5"/></g>')


def _warnings():
    """The warning mark of the Problems tab: an amber triangle with "!"."""
    return (f'<path d="M16.5 10.6L22.2 21H10.8Z" fill="#E3AA52" stroke="{TILE}" stroke-width="1.1" '
            'stroke-linejoin="round"/>'
            '<path d="M16.5 14.4V17.3" stroke="#2B1D05" stroke-width="1.5" stroke-linecap="round"/>'
            '<circle cx="16.5" cy="19.2" r="0.85" fill="#2B1D05"/>')


def _errors():
    """The error mark of the Problems tab: a red diamond with "!"."""
    return (f'<path d="M16.5 10.4L22.6 16.5L16.5 22.6L10.4 16.5Z" fill="#E5534B" stroke="{TILE}" '
            'stroke-width="1.1" stroke-linejoin="round"/>'
            '<path d="M16.5 13.9V17" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round"/>'
            '<circle cx="16.5" cy="19" r="0.85" fill="#FFFFFF"/>')


def _disconnected():
    """A grey badge crossed by a slash, on the dimmed logo."""
    return (f'<circle cx="16.5" cy="16.5" r="5.5" fill="#CFD8DA" stroke="{DIM_TILE}" stroke-width="1.2"/>'
            '<path d="M14.3 18.7L18.7 14.3" stroke="#2B3437" stroke-width="1.6" stroke-linecap="round"/>'
            '<circle cx="16.5" cy="16.5" r="2.9" fill="none" stroke="#2B3437" stroke-width="1.3"/>')


def symbol_svg(symbol, frame=0):
    """The SVG body of ``symbol`` (a name of ``tray_state.SYMBOLS``) on the 22 x 22 grid."""
    badges = {
        "idle": lambda: "",
        "watching": _watching,
        "generating": lambda: _generating(frame),
        "warnings": _warnings,
        "errors": _errors,
        "disconnected": _disconnected,
    }
    return _base(dim=symbol == "disconnected") + badges[symbol]()


def symbol_image(root, symbol, size, frame=0):
    """``symbol`` as a ``PhotoImage`` of ``size`` pixels, created once per interpreter."""
    cache = root.__dict__.setdefault("_tray_symbols", {})
    key = (symbol, size, frame)
    if key not in cache:
        data = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" '
                f'viewBox="0 0 {GRID} {GRID}">{symbol_svg(symbol, frame)}</svg>')
        cache[key] = tk.PhotoImage(master=root, format="svg", data=data)
    return cache[key]


def symbol_pixmap(root, symbol, size, frame=0):
    """``symbol`` as a StatusNotifierItem pixmap: ``(width, height, ARGB32 bytes in network byte order)``."""
    cache = root.__dict__.setdefault("_tray_pixmaps", {})
    key = (symbol, size, frame)
    if key not in cache:
        from PIL import Image
        png = symbol_image(root, symbol, size, frame).data(format="png")
        if isinstance(png, str):
            png = base64.b64decode(png)
        red, green, blue, alpha = Image.open(io.BytesIO(png)).convert("RGBA").split()
        cache[key] = (size, size, Image.merge("RGBA", (alpha, red, green, blue)).tobytes())
    return cache[key]


def tray_size(root):
    """The icon size in pixels: 22 at 96 dpi, scaled like the theme's marks."""
    return max(16, round(GRID * float(root.tk.call("tk", "scaling")) * 0.75))


class TrayIcon:
    """The application's tray icon. ``on_activate`` runs on a left click, ``on_menu`` on a right click,
    both on Tk's main thread.

    ``bus`` is the D-Bus address for the StatusNotifierItem (``None``: use ``tk systray`` only).
    """

    def __init__(self, root, on_activate, on_menu, *, bus="SESSION"):
        self.root = root
        self.size = tray_size(root)
        self.symbol = "idle"
        self.tooltip = "Logseq Lecturer"
        self._frame = 0
        self._animation = None
        self._commands = []
        self._item = None
        if bus is not None and root.tk.call("tk", "windowingsystem") == "x11":
            from app.ui.status_notifier import StatusNotifierItem
            item = StatusNotifierItem("logseq-lecturer", "Logseq Lecturer", self._on_main(on_activate),
                                      self._on_main(on_menu), bus=bus)
            if item.start():
                self._item = item
                self._set_image()
                item.set_tooltip(self.tooltip)
                return
        self._commands = [root.register(on_activate), root.register(on_menu)]
        root.tk.call("tk", "systray", "create", "-image", symbol_image(root, "idle", self.size),
                     "-text", self.tooltip, "-button1", self._commands[0], "-button3", self._commands[1])

    @property
    def backend(self):
        return "status-notifier" if self._item is not None else "tk-systray"

    def _on_main(self, callback):
        """Hand a call from the bus adapter's thread to Tk's main thread."""
        def call():
            try:
                self.root.after(0, callback)
            except (RuntimeError, tk.TclError):
                pass  # the main loop has ended
        return call

    def show(self, state):
        """Show ``state`` (a ``tray_state.TrayState``); the generating badge turns until another state."""
        if state.symbol != self.symbol:
            self.symbol = state.symbol
            self._stop_animation()
            self._frame = 0
            self._set_image()
            if state.symbol == "generating":
                self._animation = self.root.after(FRAME_MS, self._next_frame)
        if state.tooltip != self.tooltip:
            self.tooltip = state.tooltip
            if self._item is not None:
                self._item.set_tooltip(state.tooltip)
            else:
                self.root.tk.call("tk", "systray", "configure", "-text", state.tooltip)

    def docked(self):
        """Whether a system tray shows the icon. ``tk systray`` can tell only on X11; elsewhere a created
        icon counts as shown."""
        if self._item is not None:
            return self._item.registered
        if self.root.tk.call("tk", "windowingsystem") != "x11":
            return True
        try:
            return bool(int(self.root.tk.call("._tray", "cget", "-docked")))
        except tk.TclError:
            return False

    def destroy(self):
        self._stop_animation()
        if self._item is not None:
            self._item.close()
            self._item = None
            return
        try:
            self.root.tk.call("tk", "systray", "destroy")
        except tk.TclError:
            pass
        for command in self._commands:
            try:
                self.root.deletecommand(command)
            except tk.TclError:
                pass
        self._commands = []

    def _set_image(self):
        if self._item is not None:
            # Plasma picks the best size; twice the size serves scaled panels.
            self._item.set_icon([symbol_pixmap(self.root, self.symbol, size, self._frame)
                                 for size in (self.size, 2 * self.size)])
            return
        image = symbol_image(self.root, self.symbol, self.size, self._frame)
        self.root.tk.call("tk", "systray", "configure", "-image", image)

    def _next_frame(self):
        self._stop_animation()
        self._frame = (self._frame + 1) % FRAMES
        self._set_image()
        self._animation = self.root.after(FRAME_MS, self._next_frame)

    def _stop_animation(self):
        if self._animation is not None:
            try:
                self.root.after_cancel(self._animation)
            except tk.TclError:
                pass
            self._animation = None
