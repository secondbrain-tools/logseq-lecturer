# Design: add-tray-icon

## Approach and decisions

- **Derive, do not store.** The tray state is computed from state the main window already holds: the connection, the generator's status, whether a generation runs, and the latest run's problems. Nothing new is stored except the three settings.
- **One pure function, one thin adapter.** `app/ui/tray_state.py` decides the symbol and the tooltip; `app/ui/tray_icon.py` only draws and docks. The decision is tested without a display; the adapter is tested against real Tk.
- **Never strand the window.** Minimize to the tray, and hiding from the tray, happen only while the icon is docked. Losing the tray shows the window again.

## Hexagonal realization

### Tray state (pure)

- `TrayInput`: `connected` (bool), `auto_generate` (`"off"`, `"watching"` or `"generating"`), `running` (bool: any generation, also one the user started), `errors` and `warnings` (counts of the latest run), `failed` (bool: the latest run failed).
- `tray_state(TrayInput) -> TrayState(symbol, tooltip)`. The symbol is the first that applies:

  | Priority | Symbol | Condition |
  | --- | --- | --- |
  | 1 | `disconnected` | not `connected` |
  | 2 | `generating` | `running` or `auto_generate == "generating"` |
  | 3 | `errors` | `failed` or `errors > 0` |
  | 4 | `warnings` | `warnings > 0` |
  | 5 | `watching` | `auto_generate == "watching"` |
  | 6 | `idle` | otherwise |

- Tooltip: `"Logseq Lecturer"`, then the parts joined by `" · "`: `"Connected"` or `"Not connected"`; `"Auto-generate: off"`, `"Auto-generate: watching for changes"` or `"Generating…"`; `"Latest run: no problems"`, `"Latest run: 1 error, 2 warnings"` or `"Latest run: failed"`. The run part is left out before the first run of the session.
- The module imports no `tkinter` and joins `PURE_UI` in `scripts/architecture.py`.

### Tray adapter

Changed in Apply (task 2.3, ADR-suite-015). Planning had only `tk systray`; on KDE Plasma 6 its icon was shown but received no clicks, because `xembedsniproxy` sends them to Tk's wrapper window.

- `TrayIcon(root, on_activate, on_menu, *, bus="SESSION")` keeps one interface for two protocols: `show(TrayState)`, `docked()`, `destroy()` and `backend`.
- **StatusNotifierItem (first choice on X11).** `app/ui/status_notifier.py` connects to the session bus with `jeepney`, owns `org.kde.StatusNotifierItem-<pid>-<n>`, serves `/StatusNotifierItem` (properties, `Activate`, `ContextMenu`, `SecondaryActivate`, `Scroll`, `Introspect`) on its own thread and registers with `org.kde.StatusNotifierWatcher`; it registers again when the watcher's owner changes. The icon is `IconPixmap` at the tray size and twice that size (ARGB32 in network byte order, rendered from the SVG symbols through Tk and Pillow); the tooltip is `ToolTip`; `NewIcon` and `NewToolTip` announce changes. There is no D-Bus menu: `ContextMenu` opens the Tk menu. Callbacks reach Tk only through `after`. `docked()` is whether the watcher accepted the item.
- **`tk systray` (fallback).** Used where no watcher answers, and on Windows and macOS: `tk systray create -image … -text … -button1 … -button3 …`; `docked()` reads the `-docked` option of the X11 tray widget (`._tray`) and is `True` on other windowing systems once created. Tk allows one such icon per interpreter; the main window owns it.
- **Symbols.** Drawn as SVG on a 22 × 22 grid in the module, like the marks of `theme.py`, and rendered as `PhotoImage` at the tray's size. Drafts: `design/tray-symbols-draft.svg`.
  - Drafts updated in Apply to the delivered drawings of `app/ui/tray_icon.py`.
  - Base: the Lecturer logo simplified for 22 pixels: the dark tile `#002B36` with the slide frame and two bullet lines in `#85C8C8`. Its own tile keeps it readable on light and dark panels, so it does not follow the colour scheme.
  - Badge, lower right, 11 pixels, outlined in the tile colour:

    | Symbol | Badge |
    | --- | --- |
    | `idle` | none |
    | `watching` | light teal circle `#93D6D3` with a dark circular arrow (changed in Apply from `#5BBDBA` with a thinner arrow, after the review on the real panel) |
    | `generating` | light circle with two teal arcs, turned by 30° every 120 ms while a run lasts (six frames) |
    | `warnings` | amber triangle `#E3AA52` with a dark "!", the warning mark of the Problems tab |
    | `errors` | red diamond `#E5534B` with a white "!", the error mark of the Problems tab |
    | `disconnected` | the base dimmed to grey, with a grey circle crossed by a slash |

  - Apply may adjust values; the symbol tests decide.
- **Menu.** A `tk.Menu` posted at the pointer by `-button3`, built when it opens: the state line (disabled), Show window or Hide window, Generate, "Auto-generate on change" (check), "Show the window when an automatic update has problems" (check), Settings…, Quit. Generate and the switch follow `update_readiness`.

### Desktop composition

- **Feeding the tray.** `PresentationApp._update_tray()` builds the `TrayInput` and calls `show` when the state changed. It is called from `on_connection_status_changed`, `update_auto_generate_button_state`, the start and end of `generate`, and `_show_problems`; the counts come from the Problems entries by severity.
- **Show and hide.** The left click calls `toggle_window`: `deiconify`, `lift` and the size fit of `window_size` when hidden or minimized; `withdraw` otherwise, only while docked.
- **Minimize to the tray.** A `<Unmap>` binding on the main window checks `state() == "iconic"`, the setting and `docked()`, and then calls `withdraw()`. A check every 5 s while hidden shows the window again when `docked()` turns false.
- **Problems.** `AutoGenerateUI._show_run_event` calls `app.show_for_problems(tab)` after a failed run (`"log"`) or a run with an error (`"problems"`), when the setting is on and the window is withdrawn or iconic.
- **Settings.** Appearance gains the group "System tray" with "Show an icon in the system tray" and "Minimize to the tray", and the hint "No system tray was found on this desktop." when the icon is not docked. Auto-generate gains "Show the window when an automatic update has problems". Save creates or destroys the icon at once.
- **Configuration.** `appearance.tray-icon` (default `true`), `appearance.minimize-to-tray` (default `false`), `auto-generate.show-window-on-problems` (default `true`); a value that is not a boolean becomes a configuration issue on its page.
- **Closing.** `on_closing` destroys the icon and stops the frame timer.

## Delivery slices and risks

1. Tray state and its tests; the architecture rule.
2. Symbols and the adapter, tested against real Tk.
3. Settings and configuration.
4. Composition: feeding, show and hide, minimize, problems, closing.
5. Documentation and review on the development desktop.

Risks:
- **Right click through `xembedsniproxy`.** Realised in Apply: no click reached the XEmbed icon. Resolved by the StatusNotifierItem (ADR-suite-015).
- **Unmap during startup.** `<Unmap>` also fires when the window is withdrawn for other reasons; the handler acts only on `iconic`.
- **Tests and the real tray.** Window tests must not dock icons on the developer's desktop. An autouse fixture replaces `TrayIcon` with a fake, except in the adapter's own tests.

## Publication and reconciliation mapping

| Basis | Action | Maintained target | Check |
| --- | --- | --- | --- |
| `specs/suite-distribution/spec.md` (this change) | Merge the three added requirements | `openspec/specs/suite-distribution/spec.md` | `openspec validate --strict` |
| `openspec/specs/suite-foundation/architecture/implementation-map.md`, "Local design and desktop composition" | Add one sentence: `app/ui/tray_state.py` decides the tray symbol and tooltip, `app/ui/tray_icon.py` shows them through the StatusNotifierItem of `app/ui/status_notifier.py` or through `tk systray` | Same file | Read against the code; link check |
| `architectural-decisions/ADR-suite-015.md` | Publish the record | See `architectural-decisions.md`, "Records and publication mapping" | Link check; status Accepted |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Priority and tooltip | New `test_tray_state.py`: every row of the priority table, including all pairs of conditions; the tooltip texts of the scenarios; no run part before the first run | Pure |
| Symbols | New `test_tray_icon.py`: every symbol renders at 16, 22 and 32 pixels; every pair of symbols differs in grey values, so none depends on colour alone; the six generating frames differ | Real Tk SVG |
| Adapter contract | `test_tray_icon.py`: with `bus=None`, create, `show`, the tooltip read back through `tk systray configure -text`, `docked()` returns a bool, `destroy`, and create again; with a private bus, the StatusNotifierItem backend, its pixmaps and tooltip, clicks reaching Tk on the main thread, and the fallback to `tk systray` without a watcher | Real `tk systray` on the test display; private `dbus-daemon` |
| D-Bus adapter | New `test_status_notifier.py` against a private `dbus-daemon` and a stand-in watcher: registration, properties and introspection, `NewIcon` and `NewToolTip`, `Activate` and `ContextMenu` reaching the callbacks, no start without a watcher or a bus, registration again after a watcher restart, the bus name released on close | Real bus daemon; the stand-in watcher plays the panel |
| Window behaviour | New `test_tray_window.py` with a fake `TrayIcon`: the states of the scenarios after connection changes, Generate and automatic runs; left click hides and shows with selection and search text kept; minimize withdraws only while docked; losing the tray shows the window; problems show the window with the right tab, and warnings, manual runs and the setting off do not; closing destroys the icon | Real Tk main window |
| Settings and configuration | `test_config_editor.py` and `test_configuration_issues.py`: the groups, defaults and save; the no-tray hint; a non-boolean value gives an issue | Temporary config |
| Architecture | `npm run test:architecture`: `tray_state` and `status_notifier` must not import `tkinter`. Negative control: an injected import fails for each | Python graph |
| Desktop | Task 5.2 on KDE Plasma (X11): the icon appears, `Activate` and `ContextMenu` sent through Plasma's own watcher show, hide and open the menu, minimize and restore work, and the symbols read at panel size; findings recorded, captures not kept | Review, not a test |

## arc42 views

No view changes (impact, "arc42 impact").

## User documentation plan

| Audience / need | Basis | Action / target | Check |
| --- | --- | --- | --- |
| Lecturers who keep the app running beside Logseq | The delivered tray | `user-doc/README.md`: a short section "Tray icon" with the six symbols in words, the left click and the menu, Minimize to the tray, the problem option, and that GNOME needs the AppIndicator extension | Whole-unit review against the delivered app; `docs-check.py --source-only` |
