# Impact: add-dark-colour-scheme

## Reviewed baseline

- Revision `64e0158` on branch `refine-content-ribbons`, plus the uncommitted Apply of `resolve-main-window-critique`.
- `openspec/specs/suite-distribution/spec.md`, "Recover GUI startup from configuration errors"; the unsynced delta of `refresh-desktop-appearance`, "Present desktop windows in one visual style".
- `openspec/system-architecture/glossary.md` ("Theme") and `openspec/specs/suite-foundation/architecture/implementation-map.md`, "Local design and desktop composition".
- Code:
  - `apps/lecturer-app/app/ui/theme.py`: `TOKENS`, `TEXT_PAIRS`, `CONTROL_PAIRS`, `_mark_sources`, `images`, `_options`, `_configure`, `apply`;
  - colour tokens read outside the theme: `app/ui/publish_page.py` (empty state), `app/ui/log_view.py` (tags), `app/ui/config_ui.py` (`_page_background`);
  - `app/ui/config_ui.py` (`SETTINGS_PAGES`, the page builders and save);
  - `app/gui.py` (`PresentationApp.__init__`, `save_callback`);
  - `app/config.py` (`default_config`, `_SETTING_NAMES`, `_SETTINGS_PAGES`, `add_issue`);
  - `app/ui/fonts.py`, the existing host adapter for fontconfig;
  - `app/media/converters.py` and `app/presentation/sessions.py`, which pass a reduced environment to child processes.
- Host observation (2026-12-11, KDE on Ubuntu): `gdbus call … org.freedesktop.portal.Settings.ReadOne org.freedesktop.appearance color-scheme` returned `(<uint32 2>,)` (prefer light); `Read` returned `(<<uint32 2>>,)`. `gsettings get org.gnome.desktop.interface color-scheme` returned `'default'`.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `suite-distribution` | Owner | Contract delta | Adds "Choose the colour scheme of the desktop windows". "Present desktop windows in one visual style" (from `refresh-desktop-appearance`) stays true for both colour schemes and is not changed. |
| `suite-foundation` | Owner of Publication design (Themes, App presets) | Unchanged | The setting does not touch Themes, App presets, Preview or the presentation window. |

## Boundary assessment

- **Desktop composition (Tk driving adapter).**
  - Change: `theme.py` holds two palettes and recolours the open windows when the colour scheme changes. Settings gets the Appearance page.
  - Entry points: `theme.apply`, `ConfigEditor`, `PresentationApp.__init__` and `save_callback`.
- **System preference (new driven adapter).**
  - Change: `app/ui/system_appearance.py` reads the preference once and watches for changes, through `gdbus` and `gsettings` child processes. It imports no `tkinter`; watch events reach Tk only through `after`.
  - The architecture check's rule for toolkit-free modules gains this module.
- **Configuration.** `default_config` gains `appearance.colour-scheme: system`. An invalid value becomes a configuration issue through `add_issue`, mapped to the Appearance page.

No cross-context contract, port of another context or shared kernel changes.

## Model, architecture, and documentation effects

- Domain model, glossary and process definitions: not affected; see `domain-model-changes.md`.
- `openspec/specs/suite-distribution/spec.md`: one added requirement, merged during integration.
- Implementation map: the section "Local design and desktop composition" gains one sentence on the colour scheme and the system-preference adapter. It is published during integration; see `design.md`.

## arc42 impact

No view changes. The arc42 handbook names no desktop host tools; `gdbus` is optional, and without it Match system uses Light.

## User documentation impact

`user-doc/README.md`: the Settings description gains the Appearance page and its colour schemes (design, "User documentation plan").
