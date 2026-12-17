# Proposal: add-tray-icon

## Why and outcome

Lecturers keep the Lecturer app running beside Logseq, often with "Auto-generate on change" on. Today the only way to see whether it is connected, watching, generating or reporting problems is to bring the main window forward. While it is minimized, a failed automatic update stays unnoticed until the lecturer looks.

Outcome: the app shows an icon in the system tray. The icon tells at a glance whether Logseq is connected, whether auto-generate is on, whether a generation is running and whether the latest run reported problems. The window can be minimized to the tray. When an automatic update has problems, the window can come forward by itself.

## Scope and acceptance

In scope:
- **Tray icon:** one icon in the system tray, drawn from the Lecturer logo with a state badge. Six states: not connected, generating, errors, warnings, watching and idle. When several apply, the first in this order is shown. The tooltip names every state that applies.
- **Tray actions:** a left click shows or hides the main window. The tray menu offers Show window or Hide window, Generate, Auto-generate on change, "Show the window when an automatic update has problems", Settings… and Quit.
- **Minimize to the tray:** when the setting is on and a tray is present, minimizing the main window removes it from the task bar; the tray icon brings it back.
- **Show the window on problems:** when the setting is on and an automatic generation fails or reports an error, the main window comes forward with the Problems tab, or the Log for a failure.
- **Settings:**
  - Settings › Appearance gains a "System tray" group with "Show an icon in the system tray" (default on) and "Minimize to the tray" (default off).
  - Settings › Auto-generate gains "Show the window when an automatic update has problems" (default on).
- **No tray:** when the desktop offers no system tray, the app works as today, and Settings says that no tray was found.

Acceptance examples are the scenarios in `specs/suite-distribution/spec.md` of this change.

Not in scope:
- closing the window to the tray: the close button quits the app as today;
- desktop notifications;
- tray behaviour on Windows and macOS beyond what Tk provides: Linux is the qualified platform (`apps/lecturer-app/PRODUCT.md`);
- starting the app minimized or with the desktop session.

## Owning contexts and architecture

The change belongs to the `suite-distribution` capability, which owns the packaged desktop application. It adds no domain behaviour. The work stays in the desktop composition:
- a pure tray-state model, `app/ui/tray_state.py`, without `tkinter`;
- the tray adapter `app/ui/tray_icon.py`, which draws the symbols and shows them through a D-Bus StatusNotifierItem (`app/ui/status_notifier.py`, without `tkinter`) or, where no StatusNotifierWatcher runs, through Tk's own `tk systray` (changed in Apply, see below);
- `app/gui.py`, `app/ui/auto_generate_ui.py`, `app/ui/config_ui.py` and `app/config.py`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suite-distribution`: three added requirements, "Show the application state in the system tray", "Minimize the main window to the tray" and "Bring the window forward when an automatic update has problems".

## Decisions and risks

- **Tray protocol (changed in Apply).** Planning chose Tk 9's `tk systray` without a new dependency. On KDE Plasma 6 its XEmbed icon was shown but received no clicks (`verification.md`, task 2.3). By the user's decision of 2026-12-11 the icon is a StatusNotifierItem on the D-Bus session bus, through the pure-Python library `jeepney` ([ADR-suite-015](architectural-decisions/ADR-suite-015.md)); KDE Plasma, GNOME's AppIndicator extension, Xfce and Cinnamon show such items. `tk systray` remains where no StatusNotifierWatcher runs. See design, "Tray adapter".
- **One icon, one badge.** A 22-pixel icon has room for one readable badge. The badge shows the most urgent state; the tooltip and the menu name all of them. The badges differ in shape, not only in colour.
- **Sequencing.** The change builds on the unsynced deltas of `refresh-desktop-appearance`, `resolve-main-window-critique` and `add-dark-colour-scheme`. Its Apply starts from commit `1911a20`.
- **Risk: tray clicks.** Checked in Apply on the development desktop: through the StatusNotifierItem, the left click and the menu work on KDE Plasma 6.2.
- **Risk: a hidden window.** Minimizing to a tray that disappears would leave the window unreachable. The app minimizes to the tray only while the icon is docked, and shows the window again if the tray goes away.
- **Unresolved:** none. ADR assessment: ADR-suite-015 (see `architectural-decisions.md`).
