# Impact: add-tray-icon

## Reviewed baseline

- Revision `1911a20` on branch `refine-content-ribbons`.
- `openspec/specs/suite-distribution/spec.md` and the unsynced deltas:
  - `refresh-desktop-appearance`: "Present desktop windows in one visual style" and "Remember the Auto-generate switch";
  - `resolve-main-window-critique`: "Report automatic generations";
  - `add-dark-colour-scheme`: "Choose the colour scheme of the desktop windows".
- `openspec/specs/suite-foundation/architecture/implementation-map.md`, "Local design and desktop composition".
- Code:
  - `apps/lecturer-app/app/gui.py`: `PresentationApp.__init__`, `on_connection_status_changed`, `_show_problems`, `generate`, `edit_config`, `on_closing`, `set_icon`;
  - `app/ui/auto_generate_ui.py`: `update_auto_generate_button_state`, `_show_run_event`;
  - `app/watcher/auto_generator.py`: `AutoGenerator.status`;
  - `app/ui/problem_list.py`: the entries and their severities;
  - `app/ui/config_ui.py`: `_build_appearance_page`, `_build_auto_generate_page`, `save_and_close`;
  - `app/config.py`: `default_config`, `_SETTING_NAMES`, `_SETTINGS_PAGES`;
  - `app/assets/lecturer.svg`, the logo the tray symbol is drawn from;
  - `scripts/architecture.py`, the toolkit-free rule `PURE_UI`;
  - `apps/lecturer-app/pyproject.toml`, `uv.lock` and `requirements.txt`, and `scripts/appimage.py`, which installs the locked runtime dependencies (added in Apply with ADR-suite-015).
- Host observation (2026-12-11, Ubuntu with KDE Plasma on X11, Tk 9.0.5): see `verification.md`, "Planning evidence".

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `suite-distribution` | Owner | Contract delta | Adds "Show the application state in the system tray", "Minimize the main window to the tray" and "Bring the window forward when an automatic update has problems". "Report automatic generations" is not changed: the window still reports every run in the Log and the Problems tab. |
| `suite-foundation` | Owner of generation and automatic updates | Unchanged | The tray reads the generator's status; it does not change when or how generations run. |

## Boundary assessment

- **Tray state (new, pure).** `app/ui/tray_state.py` turns the connection, the auto-generate status, a running generation and the latest run's problem counts into one symbol name and one tooltip. It imports no `tkinter` and joins `PURE_UI` in the architecture check.
- **Tray adapter (new).** `app/ui/tray_icon.py` holds the symbol drawings and shows them, with the same interface for two protocols: a StatusNotifierItem on the D-Bus session bus through the new driven adapter `app/ui/status_notifier.py` (no `tkinter`, joins `PURE_UI`; dependency `jeepney`, ADR-suite-015), or Tk's `tk systray` where no StatusNotifierWatcher runs. Changed in Apply; planning had `tk systray` only.
- **Desktop composition.** `app/gui.py` feeds state changes to the tray, handles minimize and restore, and brings the window forward on problems. `auto_generate_ui.py` reports automatic runs to it.
- **Configuration.** `default_config` gains `appearance.tray-icon: true`, `appearance.minimize-to-tray: false` and `auto-generate.show-window-on-problems: true`. Invalid values become configuration issues through `add_issue`.

No cross-context contract, port of another context or shared kernel changes.

## Model, architecture, and documentation effects

- Domain model, glossary and process definitions: not affected; see `domain-model-changes.md`.
- `openspec/specs/suite-distribution/spec.md`: three added requirements, merged during integration.
- Implementation map: the section "Local design and desktop composition" gains one sentence on the tray state and the tray adapter. It is published during integration; see `design.md`.

## arc42 impact

No view changes. The tray is part of the desktop composition. The decision view gains ADR-suite-015 at integration (`architectural-decisions.md`).

## User documentation impact

`user-doc/README.md`: the tray icon, its symbols, minimize to the tray and the problem option (design, "User documentation plan").
