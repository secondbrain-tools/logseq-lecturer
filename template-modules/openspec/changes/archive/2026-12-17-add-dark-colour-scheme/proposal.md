# Proposal: add-dark-colour-scheme

## Why and outcome

The desktop windows of the Lecturer app have one light colour scheme. Lecturers who run their desktop in a dark colour scheme see a bright window next to dark applications, often in a dimmed lecture room.

Outcome: the desktop windows have a light and a dark colour scheme. By default the app follows the colour-scheme preference of the operating system, including changes made while it runs. In Settings the user can instead fix Light or Dark.

## Scope and acceptance

In scope:
- **Dark colour scheme:** a second set of colour tokens for every desktop window of the Tk adapter, meeting the same contrast minimums as the light scheme (text 4.5:1, control and status marks 3:1).
- **Setting:** Settings gets an Appearance page with "Colour scheme": Match system (default), Light or Dark.
- **System preference:** with Match system, the app uses Dark when the operating system reports a dark preference and Light otherwise, including when the preference is unknown or cannot be read.
- **Without restart:**
  - Saving another colour scheme in Settings recolours every open window at once.
  - With Match system, a change of the system preference while the app runs also recolours them, where the system reports such changes.
- **Startup:** the first window appears in the chosen colour scheme; it does not show the light scheme first.
- **Invalid value:** an invalid saved colour scheme becomes a configuration issue with the session value Match system, like other invalid settings.

Acceptance examples are the scenarios in `specs/suite-distribution/spec.md` of this change.

Not in scope:
- slides, documents, Preview and the presentation window: their look comes from the Publication's Theme and App preset, not from this setting;
- the window frame and title bar, which the window manager draws;
- reading the system preference on Windows and macOS: Linux is the qualified platform (`apps/lecturer-app/PRODUCT.md`); elsewhere Match system uses Light;
- high-contrast colour schemes and user-defined colours.

## Owning contexts and architecture

The change belongs to the `suite-distribution` capability, which owns the packaged desktop application. It adds no domain behaviour. The work stays in the desktop composition:
- the Tk driving adapter: `app/ui/theme.py`, `app/ui/config_ui.py`, `app/gui.py` and the few windows that read colour tokens directly;
- a new driven adapter that reads the system preference, `app/ui/system_appearance.py`, without `tkinter`;
- the configuration: `app/config.py`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suite-distribution`: one added requirement, "Choose the colour scheme of the desktop windows".

## Decisions and risks

- **Term.** The interface says "Colour scheme" and "Appearance", never "theme": in the glossary a Theme is a Publication's design artifact (`openspec/system-architecture/glossary.md`).
- **System preference on Linux.** The app reads the `color-scheme` key of the XDG Desktop Portal's Settings interface (`org.freedesktop.appearance`), which GNOME, KDE and other desktops provide. It reads it with the `gdbus` tool of GLib, so no Python dependency is added. If the portal is missing, it reads GNOME's `color-scheme` setting through `gsettings`; otherwise the preference is unknown. See design, "Read the system preference".
- **Sequencing.** The change builds on the unsynced deltas of `refresh-desktop-appearance` (the desktop theme) and `resolve-main-window-critique` (the main window as delivered). Its Apply starts from their committed state.
- **Risk: recolouring open windows.** ttk widgets follow their styles, but classic Tk widgets keep the colours they were created with. The design recolours them through the tokens; a widget that takes a colour from elsewhere would keep the light colour. The test walks every window and fails on any light token left behind.
- **Risk: startup delay.** Reading the preference runs before the first window and is limited to 0.5 s.
- **Unresolved:** none that blocks planning. ADR assessment: no ADR required (see `architectural-decisions.md`).
