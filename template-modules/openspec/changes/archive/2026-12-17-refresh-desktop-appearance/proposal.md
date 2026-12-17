# Proposal: refresh-desktop-appearance

## Why and outcome

The change `refine-content-ribbons` reworked the desktop **Settings** dialog on 2026-12-10. On the same day the user asked to give the main window of the Lecturer app the same usability and visual care, with the Impeccable design review as input, and to improve its styling and font rendering. The user decided to keep the Tk/ttk framework and to avoid building Tcl/Tk from source. The AppImage must support the improved rendering.

The inspected state on 2026-12-10 is:

- **Bitmap fonts in the shipped application.** The AppImage embeds CPython 3.13.7 from python-build-standalone release `20250918` (`scripts/appimage-toolchain.json`). Its Tk 8.6.14 was built without Xft. In the project's `.venv`, which uses the same interpreter build, Tk lists 20 font families and resolves `DejaVu Sans` to the X11 core font `fixed`. The bundled DejaVu fonts are therefore never used, and text is not anti-aliased. The uv-managed CPython 3.11.13, 3.12.11 and 3.13.5 builds on the same host behave the same way. When the distribution's Xft-enabled Tk 8.6.12 is loaded into the same interpreter instead, Tk lists 1760 families and resolves `DejaVu Sans` and `Inter` correctly. Both renderings were compared with empty settings and without a Logseq connection (`verification.md`, "Planning evidence").
- **Upstream fix without a local build.** python-build-standalone merged "Enable Xft support in Linux Tk builds" (pull request 1485) on 2026-12-08. It links FreeType, fontconfig, Xrender and Xft statically into Tk. Release `20261208` contains the change and offers `cpython-3.13.18+20261208-x86_64-unknown-linux-gnu-install_only.tar.gz`.
- **Font setup defects.** `app/ui/fonts.py` maps `TkFixedFont` to the proportional `DejaVu Sans` although `DejaVuSansMono.ttf` is packaged. It installs only `DejaVuSans.ttf`, so bold text is synthesized. It copies the font into the user's font directory and runs `fc-cache` on every first start.
- **Main window.** `app/gui.py` uses Tk's `default` theme, mixes classic Tk widgets with ttk widgets, shows server and connection status as coloured `tk.Label`s, builds its menu bar from a raised `tk.Frame` with one `Menubutton`, and gives **Generate** no more weight than the four buttons around it. The Impeccable critique of 2026-12-10 scores the window 15 of 40 and lists 46 findings in `evidence/impeccable-critique-2026-12-10.md`. One finding is a defect: `generate()` calls Tk from its worker thread (F21).

After this change a lecturer who starts the Lecturer app, from the AppImage or from a development checkout, sees anti-aliased text in the packaged typeface, a main window that follows the same visual language as the Settings dialog, and status indicators that state their state in words.

## Scope and acceptance

In scope:

- **Font rendering.** The AppImage embeds an interpreter whose Tk renders through Xft. The development environment uses the same interpreter build. The packaged typefaces are made available to Tk without writing into the user's home directory, and fixed-width text uses the packaged monospace face.
- **Shared desktop theme.** One theme module defines the colours, spacing, typography and named ttk styles of the desktop application. The Settings dialog's current styles move into it unchanged in appearance. The main window, the Artifacts view, the Problems tab and the application's dialogs use it.
- **Main window rework.** The main window, its Log and Problems tabs and the Artifacts view are reworked to resolve all 46 findings of the Impeccable critique (`evidence/impeccable-critique-2026-12-10.md`). Preview and Present become the two output actions, with the servers shown as status items; one tab navigation replaces the Artifacts toggle; Generate becomes the primary action with readiness reasons and an outcome report; the window gets a menu bar, keyboard shortcuts and a Help menu. Functions, configuration keys and the export path stay unchanged. The window's saved state gains an optional geometry field.
- **Release qualification.** The installed AppImage smoke check fails when the embedded Tk cannot render anti-aliased fonts.
- **Additions requested during Apply (user, 2026-12-10).** Short tooltips explain controls where the label alone does not say enough, and a disabled action's tooltip gives the reason it is unavailable. The Auto-generate switch is remembered across sessions and turned on again once Generate is ready. The first desktop Preview of a Publication in a session always generates its Presentation, so that Preview never shows output older than the session.

Acceptance examples are the scenarios in `specs/suite-distribution/spec.md` of this change.

Not in scope: a change of GUI framework, Windows or macOS packaging, a dark mode, a third-party ttk theme, changes to generation semantics, other changes to Preview than its first generation in a session, and changes to the Logseq plugin. The changed configuration behaviors are that saving Settings keeps the output folder chosen in the main window and that the Auto-generate switch is remembered in `state.json`.

## Owning contexts and architecture

The change adds no domain behavior. It belongs to the `suite-distribution` capability, which owns the packaged desktop application and its release qualification. The work stays inside the existing Tk driving adapter of the desktop composition (`app/gui.py` and `app/ui/`, see the section "Local design and desktop composition" of `openspec/specs/suite-foundation/architecture/implementation-map.md`) and inside the build and release tooling in `scripts/`. Core modules already reject `tkinter` imports in the Python architecture checks; the new theme module is adapter code and must stay outside the core.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suite-distribution`: adds the requirements "Render desktop text with the packaged typefaces", "Present desktop windows in one visual style", "Explain why a desktop action is unavailable", "Report the outcome of a desktop generation", "Operate the main window from the keyboard", "Keep the chosen output folder when saving Settings", "Explain desktop controls in tooltips" and "Remember the Auto-generate switch".
- `suite-foundation`: modifies "Follow direct output in Preview": the first desktop Preview of a Publication in a session generates its Presentation even when one is available.

## Decisions and risks

- **Decision (user, 2026-12-10):** keep Tk/ttk, plan the work as its own change, do not build Tcl/Tk from source, and make the AppImage support the improved rendering.
- **Proposal:** adopt python-build-standalone release `20261208` with CPython 3.13.18 for the AppImage and the development environment. This changes the interpreter pinned by ADR-suite-002; see `architectural-decisions.md` and ADR-suite-013, which the user accepted on 2026-12-10.
- **Decision (user, 2026-12-10, after the Impeccable critique):** resolve all 46 findings; reduce the output actions to Preview and Present with servers as status items; one navigation with tabs at the top, keeping Publish and Artifacts separate; a project-owned calm theme on `clam` without a third-party theme dependency.
- **Decision (user, 2026-12-10, during Apply):** add tooltips with short explanations, remember the Auto-generate switch, and make the first Preview of a Publication in a session always generate; plan these in this change and apply them.
- **Decision (user, 2026-12-10):** the Help menu ships without a link to the user guide, because no published URL exists. Issue 7 of `secondbrain-tools/publisher-suite` tracks the link.
- **Resolved by Apply task 1.2:** the statically linked fontconfig of the `20261208` build reads the host's `/etc/fonts/fonts.conf` and honours `FONTCONFIG_FILE`.
- **Resolved by Apply task 1.2, with the user's choice of 2026-12-10:** no uv release lists the `20261208` builds yet. The development environment and CI install them through a project download list for uv (`UV_PYTHON_DOWNLOADS_JSON_URL`) until uv lists them.
- **Finding of task 1.2:** the `20261208` build ships Tcl/Tk 9.0.5 instead of 8.6.14. The existing Tk tests pass on it; the design uses Tk 9's native SVG images.
- **Risk:** CPython 3.13.7 to 3.13.18 is a patch update across eleven releases. All Python tests, the installed smoke and the native qualification must run again; earlier qualification receipts do not cover the new AppImage.
- **Risk:** the working tree holds the uncommitted Settings dialog rework of `refine-content-ribbons` in `app/ui/config_ui.py`. This change moves its styles into the shared theme module. Apply starts only after that work is committed.
