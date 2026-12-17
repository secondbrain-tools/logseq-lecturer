# ADR-suite-015: Show the tray icon as a StatusNotifierItem over D-Bus with jeepney

Status: Accepted
Date: 2026-12-11
Scope: Suite distribution and the desktop application
Provenance: User decision on 2026-12-11, during the Apply of `add-tray-icon`, to make the tray icon clickable on KDE Plasma through a D-Bus StatusNotifierItem with one small pure-Python dependency, after the evidence that Tk's own tray icon receives no clicks there.

## Context

The desktop application shows its state in the system tray (`add-tray-icon`). Tk 9 provides `tk systray`, which on X11 docks an icon through the XEmbed tray protocol. KDE Plasma 6, the development desktop, has no XEmbed tray: its `xembedsniproxy` shows XEmbed icons as StatusNotifierItems. It delivers a click by sending a button event to the docked window when that window selects button events; Tk docks a wrapper window that selects them but ignores clicks on it, and only its inner window reacts. On 2026-12-11 the icon was shown and reported as docked, but neither left nor right clicks reached the application. GNOME's AppIndicator extension, Xfce and Cinnamon also show StatusNotifierItems. No D-Bus library is in the application's dependencies, and Python has none in its standard library.

## Decision

On Linux the application publishes its tray icon as a StatusNotifierItem on the D-Bus session bus, through `jeepney` 0.9.0, a pure-Python D-Bus implementation (MIT licence, no compiled parts and no further dependencies). The item provides its icon as pixmaps, its tooltip and no D-Bus menu; the tray asks for the menu through `ContextMenu`, and the application shows its own Tk menu. The adapter lives in `app/ui/status_notifier.py`, imports no `tkinter` and hands every callback to Tk's main thread. Where no StatusNotifierWatcher runs, and on Windows and macOS, the application uses `tk systray`.

## Alternatives considered

- **Keep `tk systray` only:** no new dependency, but on KDE Plasma the icon can only show the state, and minimize to the tray would have to stay off.
- **`pystray`:** a tray library whose Linux back ends need either GTK through PyGObject or `python-xlib` with XEmbed, the same path that fails on Plasma, plus Pillow.
- **`dbus-fast`, `dbus-next` or `dbus-python`:** larger libraries, with compiled parts (`dbus-fast`, `dbus-python`) or an asyncio design that the Tk application does not use (`dbus-next`).
- **A D-Bus menu (`com.canonical.dbusmenu`):** a native menu, but a second protocol to implement; the tray's `ContextMenu` call with the application's own menu is enough.

## Consequences

The tray icon reacts to clicks on KDE Plasma and on other desktops with a StatusNotifierWatcher. The packaged application gains one pure-Python wheel; `uv.lock`, `pyproject.toml` and `requirements.txt` pin it, and the AppImage installs it through the existing `uv export`. The adapter is tested against a private `dbus-daemon`, which the test host must provide; without it those tests are skipped. A tray that offers only XEmbed still gets the Tk icon, whose clicks depend on that tray.
