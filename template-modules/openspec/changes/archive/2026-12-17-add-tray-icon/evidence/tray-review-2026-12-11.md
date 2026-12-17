# Review of the tray icon on the development desktop (2026-12-11)

This record keeps the findings of the review that task 5.2 requires. The findings are review output. They are not tests and do not establish acceptance. The captures were made only for the review and are not kept (evidence rule in `openspec/config.yaml`).

## Method

- **Host:** Ubuntu 22.04 with KDE Plasma 6.2.0 on X11, top panel; the project `.venv` (CPython 3.13.18, Tk 9.0.5, `jeepney` 0.9.0).
- **App:** the working tree after tasks 2.1 to 4.2, started with a scratch configuration (`appearance: {minimize-to-tray: true}`) and an unreachable Logseq address.
- **Clicks:** `Activate` and `ContextMenu` sent with `gdbus` to the item that Plasma's own `org.kde.StatusNotifierWatcher` listed; minimize through the window manager (`wm iconify`).
- **Symbols:** each of the six symbols shown in turn and the panel captured with `spectacle`, then looked at enlarged.

## Findings

| ID | Finding | Disposition |
| --- | --- | --- |
| T1 | With `tk systray` the icon appeared in Plasma's tray through `xembedsniproxy` and reported `-docked 1`, but `Activate` and `ContextMenu` reached no callback. Synthetic clicks (`xdotool click --window`) showed that only the inner window of the Tk tray widget reacts; the proxy sends clicks to the docked wrapper window. | Fixed by the user's decision: the icon is a StatusNotifierItem over D-Bus (ADR-suite-015, task 2.3). |
| T2 | With the StatusNotifierItem: Plasma's watcher listed `org.kde.StatusNotifierItem-<pid>-1`; `Activate` hid the window and a second `Activate` showed it; `ContextMenu` opened the tray menu; minimizing withdrew the window, and it came back from the tray. | No action. |
| T3 | At panel size the error, warning, generating, not-connected and idle symbols were clear. The watching badge, a teal circle with a thin dark arrow, read as a blob on the dark panel. | Fixed: a lighter badge (`#93D6D3`) and a thicker arrow; looked at again on the panel, the arrow reads. The symbol tests still pass. |
| T4 | Watching and generating are both light circles; they differ by the glyph (dark arrow against teal arcs). | No action; the grey-value test keeps them apart, and the generating badge turns. |
