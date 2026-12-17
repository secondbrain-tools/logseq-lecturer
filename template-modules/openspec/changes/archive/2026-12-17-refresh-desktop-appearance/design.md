# Design: refresh-desktop-appearance

## Approach and decisions

The change has three parts. Each depends on the one before it.

1. **Interpreter and fonts.** The AppImage and the development environment use CPython 3.13.18 from python-build-standalone `20261208`, whose Tk renders through Xft (ADR-suite-013). The application gives fontconfig its packaged fonts through an application font configuration instead of installing them into the user's home directory.
2. **One desktop theme.** A new module `app/ui/theme.py` owns the visual tokens, the ttk theme `lecturer`, the named styles and the option-database rules for classic Tk widgets. The styles that `refine-content-ribbons` added locally to `config_ui.py` move into it.
3. **Main window rework.** The window is rebuilt on the theme from the Impeccable critique (`evidence/impeccable-critique-2026-12-10.md`) and the user's answers of 2026-12-10.

**User decisions of 2026-12-10, after the critique:**

- **Scope:** all 46 findings, including the Artifacts view, a Help menu and the P3 findings.
- **Actions:** two verbs, **Preview** and **Present**. Servers start on demand and appear only as status items.
- **Navigation:** one navigation with tabs at the top (Publish, Artifacts, Problems (n), Log). The contents stay separate.
- **Visual direction:** a project-owned, calm theme on `clam`, with no third-party theme dependency.

**User decisions of 2026-12-10, during Apply (after comparing a mockup of both tab positions at 800 px):**

- **Tabs stay at the top.** The user compared tabs at the top and at the bottom; Artifacts is a tab next to Publish in both, and the Artifacts toggle is removed.
- **Open PDF is its own footer action.** The main window gains **Open PDF** next to Preview, Present and Generate. It opens the generated PDF of the selected Publication, as the Artifacts page's document action does.
- **Every control stays visible.** The user reported that the current 800 px window cuts off buttons. The window's minimum size follows its requested size (see "Window size").

**Remaining choices and what they block:**

- **Cancel (F23), decided during Apply on 2026-12-10.** The check in slice 4.4 found that `UiCalls.generate` already accepts a `cancel` event: it is checked before each publication and passed into `processor.export` and the bounded compiler, and `test_generation_publisher.py::test_cancelled_superseded_or_old_session_job_cannot_commit_or_emit_event` shows that a cancelled job commits nothing. Publications finished before the cancel keep their committed builds, so no incomplete Current build arises. While a run is going, Generate therefore becomes **Cancel**; the footer also shows the running step.
- **Help target (F37), deferred.** No published URL of the user guide exists yet. On 2026-12-10 the user decided to leave the user-guide link out of this change and to track it in issue 7 of `secondbrain-tools/publisher-suite`. The Help menu offers the in-app items below. F37 is therefore resolved only in part, and the second critique records it as open.

## Hexagonal realization

None of the use cases below adds a port, adapter boundary or cross-context call. The architecture checker classifies `app.gui` and `app.ui.*` as `composition` (`scripts/architecture.py::layer`). `app.ui.theme` and `app.ui.fonts` stay in that layer. The existing rules still apply: core modules must not import `tkinter`, and `app.gui`/`app.ui.*` must not import concrete gateways, renderers or publishers. The existing negative controls in `scripts/tests/test_architecture.py` cover both rules. Slice 1.3 adds `app.ui.theme` to the scanned set and proves that a core fixture importing it is rejected.

### Start the desktop application (desktop composition)

- **Driving entry:** `PresentationApp.__init__` in `app/gui.py`.
- **Fonts:** `app.ui.fonts.prepare_environment()` runs before `tk.Tk()` is created. It writes an application font configuration to `$XDG_CACHE_HOME/logseq-lecturer/fontconfig/fonts.conf` (default `~/.cache/…`). That configuration includes the host configuration (`/etc/fonts/fonts.conf`, `ignore_missing`), the packaged `app/fonts` directory and an application cache directory next to it, which fontconfig uses only when the host configuration names no writable cache directory, and `FONTCONFIG_FILE` points to it for the process. The application no longer copies font files into `~/.local/share/fonts` or runs `fc-cache`. Fontconfig still keeps its standard user cache for host fonts, as every desktop application on the host does. Task 1.2 confirmed the mechanism on both pinned archives (see `verification.md`).
- **Tk 9:** the `20261208` build ships Tcl/Tk 9.0.5 instead of 8.6.14. The existing Tk tests pass on it (task 1.2). Tk 9 reads SVG images natively, so the theme renders status dots, check marks, the switch track and the header logo from SVG sources with `tk.PhotoImage` instead of Pillow-rendered PNGs, at the size `tk scaling` requires. On X11, Tk 9 delivers wheel scrolling as `<MouseWheel>`; the Settings dialog already binds it next to `<Button-4>` and `<Button-5>`.
- **Font roles:** `app.ui.fonts.configure_tkinter(root)` maps every named Tk font to DejaVu Sans, and `TkFixedFont` to DejaVu Sans Mono, at the sizes of the type scale (`NAMED_FONTS`). When Tk cannot see both families, for example on a platform without fontconfig, it keeps the platform's fonts and returns `False`.
- **Earlier font copies:** earlier versions copied `DejaVuSans.ttf` into `~/.local/share/fonts`. The application no longer reads or removes that copy; the user guide tells desktop users that they may delete it (user documentation plan).
- **Theme:** `app.ui.theme.apply(root)` then registers the `lecturer` theme, the named styles and the option-database rules.
- **Window size:** `fit_window(root, state)` restores the saved geometry or fits a default size to the screen and sets a minimum size. The default is the larger of 960 × 760 and the window's requested size, capped at 90 % of the screen; the minimum size is the requested size, so no control of the header, list toolbar or footer is cut off. A saved geometry smaller than the minimum is enlarged to it. `AppState` gains an optional `window_geometry` field. `AppState.load_from_file` drops unknown keys, so older versions ignore the field.
- **Outbound ports:** none. Fonts, styles and geometry are local Tk state.
- **Verification:** `tests/native/test_desktop_theme.py` (new) and `scripts/installed_smoke.py`.

### Publish from the main window (Publishing delivery)

- **Driving adapter:** `PresentationApp` with a new `app/ui/publish_page.py::PublishPage`, which builds the Publish tab's widgets in visual order and owns the Look and Advanced controls, which write `AppState` directly. Loading publications and keeping the lists current stay in `PresentationApp`, which renders into the page's lists. The application boundary stays `UiCalls`; `AppState`, `NativeSelection`, `NativeProcessor`, `LiveServerUI` and the watcher are reused unchanged.
- **Readiness:** a pure function `app/ui/publish_readiness.py::readiness(connected, publish_type, selected, outputs, has_pdf)` returns, for each of Generate, Preview, Present and Open PDF, whether it is enabled and the reason text. It takes no Tk objects, so it can be tested without a display.
- **Threading (F21):** `start_generation()` syncs the selection, validates it and shows a validation error on the main thread, then starts `generate()` on its worker thread. `generate()` only calls `UiCalls` and schedules every UI effect with `self.after(0, …)`, as the Preview path already does. `test_publish_page.py` wraps the Tcl interpreter of every widget and variable, runs `generate()` on a worker while the main thread is in `mainloop()` (as `_tkinter` requires for cross-thread calls), and fails on any Tk call from the worker other than `after`.
- **Outcome reporting:** `UiCalls.generate` results and `_problem_groups` feed one status line and the Problems tab label. The Log is appended with a timestamped run heading and is no longer cleared.
- **Window frame (task 4.2):** `app/ui/status_item.py::StatusItem` is a `ttk.Menubutton` (style `Status.TMenubutton`) that shows a theme dot and "<name>: <state>" and rebuilds its menu with `set_actions`. `LiveServerUI` no longer receives a button and a label; it reports `on_status(running, url)`, which updates the Preview item. The Presentation item's menu replaces the right-click menu and its 5-second auto-close. The four tabs are pages of one `ttk.Notebook`; `show_tab` selects them and the Artifacts page refreshes when its tab is selected. The Help menu holds About until task 4.7 adds the setup dialog.
- **Footer (task 4.4):** `PublishPage._build_footer` holds the outputs control (`Segment.TRadiobutton`, writing `presentation_only` and `document_only`), the "Auto-generate on change" switch (`Switch.TCheckbutton`) with a text status from `AutoGenerateUI` (Off, Watching for changes, Generating…), the status line, the progress bar with its step label (shown only while running), the four actions and the shortcut hint. `PresentationApp.update_readiness` applies `readiness` after every selection, output, connection and run change; the switch is enabled when Generate is ready or while it is on. The status line shows the readiness summary until a run, Preview or Present reports an outcome, and the outcome stays until the user changes the selection. Outcomes: "Completed at <time> · <n> problems", "Stopped at <time>: <n> problems prevented the run. See Problems." (the window selects Problems, as before), "Cancelled at <time>. …" and "Failed at <time>: <first line>. Details are in the Log." (the window stays on Publish). Preview and Present report failures in the status line instead of a modal. Present now reads the selection and the output folder on the main thread; before, its worker called `sync_ui_to_state` and read the Tk variable itself. Its log no longer lists internal preflight details (F39). Open PDF uses `ArtifactStore.action(identity, "document")`, as the Artifacts page does. The publication list explains itself while connecting, loading, disconnected, after a failed load, for an empty graph, for a search without matches, and in a Publication group without a selected group (F18).
- **Help, banner, window and keyboard (task 4.7):** Help › Set up the Logseq HTTP API… opens `help_dialog` with four steps, the configured server address, **Open Settings › Connection** (accent) and Close; Escape closes it. `app/ui/configuration_banner.py::ConfigurationBanner` replaces the red notice: a warning dot, "N configuration issues. Safe defaults are active for this session.", **Show in Log** and **Open Settings**, which opens the page that `settings_page_for` maps from the first issue (configuration keys and phrases to Connection, Output, Templates, Auto-generate, Presentation or Advanced; Connection otherwise). The issues are written to the Log under a "Configuration issues" run heading. The theme gains the `warn_soft` token, checked with body text, and the `Banner.TFrame` and `Banner.TLabel` styles. `app/ui/window_size.py::plan` and `fit_window` implement "Window size"; `__init__` calls `fit_window` after the widgets exist and `on_closing` stores `wm_geometry()` in `AppState.window_geometry`. The Artifacts columns start narrower (240, 100, 130 and 220 px) because their initial widths had raised the window's requested width to 925 px; it is now 796 px, so the minimum size still allows 800 px. Ctrl+P and Ctrl+Shift+P start Preview and Present when their buttons are enabled; the footer hint reads "Ctrl+Enter Generate · Ctrl+P Preview · Ctrl+F Search · F5 Refresh from Logseq · Ctrl+, Settings".
- **Artifacts (task 4.6):** `ArtifactsPage` is a `ttk.Frame` with Present, Open PDF, Show in folder and Remove from list above one `ttk.Treeview` (Name, Type, Updated, Status), newest first, and a Refresh button. The graph tree with UUID folders, the canvas of rows with "Pres", "Doc", "Dir" and "Del", and the row badges are gone. Actions follow the single selection; Return and double-click Present a presentation or open a document's PDF. `status_text` maps the target states to text such as "Slides and PDF up to date" or "Slides up to date · PDF out of date, from an earlier run"; disabled outputs are omitted. Remove from list asks once and says that the files stay. Failures appear in a message line on the page; `open_with_system_default` returns an error text, which the window's `_open_path` shows in the status line. With no entries the page shows "No artifacts yet. …" with **Go to Publish**. The runtime listbox and its `artifact-last-activation` writes are removed: the page shows "Presentation runtimes: <labels>" from `artifact-enabled-runtimes` with **Change…**, which calls `edit_config("presentation")`; that opens Settings on the Presentation page and focuses the runtime list through `_focus_field`. Present still uses the enabled runtimes, as before.
- **Log and Problems (task 4.5):** `app/ui/log_view.py::LogView` holds Copy and Clear, a hint, and a `LogText` with a vertical scrollbar. `LogText` is a `tk.Text` in the disabled state, so readers can select and copy but not type; its `insert` and `delete` enable it for the application's own writes, so existing callers keep working. It uses `TkFixedFont`. `heading(title)` starts a run with "<title> · <date and time>" in bold after a blank line; Generate, Preview and Present call it on the main thread. `details(summary, technical)` writes a plain summary and hides the traceback in an elided range behind "Show technical details", a clickable tag; Copy copies the whole Log, hidden details included, which is the keyboard route to them. Generation, Preview and Present failures use it; the "==== ERROR ====" blocks are gone. `ProblemList.show(groups, finished_at=…)` distinguishes "No run yet…" from "The latest run at <time> reported no problems." `AppState.is_valid_for_generation` names the window's labels ("Choose an output folder.", "Select at least one Presentation.", the Advanced template boxes) instead of "Export directory" and "Typst".
- **Publish tab (task 4.3):** `app/ui/check_list.py::CheckList` is the one list widget. It is a `ttk.Treeview` that draws a check-box image per row; a click or Space toggles a row, the highlighted row is only the keyboard cursor, and branch rows of the grouped view carry no check box. It replaces the classic `Listbox`, `PresentationTree` and `native_selection_list`. A toggle keeps the checked keys that a search hides and drops keys that are not eligible in the current publication type; previously, any selection after a search replaced the stored selection with the visible rows. In a Publication group, the left list holds the groups and the right list shows their members without check boxes, because generation uses every member (`UiCalls.selected_keys`); the search filters the groups. "Group by parent page" is available in every type. The theme adds `Segment.TRadiobutton`, `Toolbar.TButton`, `Disclosure.TButton` and the images `row-check-on`, `row-check-off`, `chevron-right` and `chevron-down`. The Look Comboboxes list a saved choice that the graph no longer offers as "<name> (not available)" and name it below the controls. "Use the same theme for the PDF" is enabled only when the slides theme is also a PDF theme; while it is on, the PDF theme box is disabled. The Advanced toggle names the number of active template overrides, so a collapsed section never hides one. The effective template reads "Slides template: …".
- **Preview and Present:** they reuse `start_preview_selected_presentation` and `start_open_selected_presentation`. **Start Live Server** leaves the main area. Its start, stop, copy-URL and reload actions move into the menu of the preview server status item, which uses the existing `LiveServerUI` methods. The **Presentation server** status item gets the existing copy, reload and stop actions from `on_presentation_server_right_click`, without the 5-second auto-close.
- **Output folder (F6):** the main window's field is renamed **Output folder** and keeps writing `AppState.export_directory`. In Settings, the Output page's field is renamed **Default output folder** and keeps writing the YAML key `output-dir`. `edit_config.save_callback` no longer overwrites `export_dir`; it sets it only when the main window has no folder. The YAML keys are unchanged. Delivered in task 4.8: the Settings group is now named Location, and the field's hint reads "Used when the main window has no output folder. Choosing one there does not change this."
- **Verification:** `tests/native/test_publish_page.py` (new, real Tk), `tests/native/test_publish_readiness.py` (new, no display), the existing `test_gui_async.py`, `test_presentation_selection.py`, `test_selection.py` and `test_ui_pipeline.py`.

### Browse artifacts (Publishing delivery)

- **Driving adapter:** `app/artifacts/ui.py::ArtifactsPage`, rebuilt as one `ttk.Treeview` with the columns Name, Type, Updated and Status, plus selection-based actions: Present, Open PDF, Show in folder, Remove from list.
- **Reused:** `ArtifactStore` and `app.artifacts.models` (core) are reused unchanged. Labels come from a display mapping in the adapter, not from model changes.
- **Runtime choice (F35):** the presentation runtime choice moves out of this page. The page shows the active runtime read-only, with **Change…**, which opens Settings on its Presentation page through `ConfigEditor._focus_field`.
- **Verification:** `tests/native/test_artifacts_page.py` (new) and the existing `test_artifact_store.py`.

### Edit settings (desktop composition)

`ConfigEditor` keeps its layout from `refine-content-ribbons`. Its `_configure_styles` is replaced by the named styles of `app.ui.theme`. The hint colour changes to the theme's muted text colour, which meets AA contrast (F46). The **Default output folder** label is the only text change. Verification: `tests/native/test_config_editor.py`, extended to assert the shared theme.

### Build and qualify the AppImage (distribution tooling)

- **`scripts/appimage-toolchain.json`:** the `python` entry pins `cpython-3.13.18+20261208-x86_64-unknown-linux-gnu-install_only.tar.gz` with its SHA-256.
- **`scripts/appimage.py`:** asserts `(3, 13, 18)`, and `require_xft_tk` rejects an embedded Tk library without Xft symbols. The build job has no display, so the check reads the library instead of starting Tk; `scripts/tests/test_appimage.py` covers acceptance, rejection and a missing library. The installed smoke checks the running font system.
- **`scripts/installed_smoke.py`:** in its GUI run, after the first `PresentationApp`, starts Tk, applies `configure_tkinter` and prints one `Desktop fonts:` line with the font system, the families of `TkDefaultFont` and `TkFixedFont` and the files in the user font directory. It prints before it asserts, so a failure names the values it found. It asserts:
  - The font system is `xft`.
  - `TkDefaultFont` resolves to DejaVu Sans and `TkFixedFont` to DejaVu Sans Mono.
  - The user font directory of the temporary home holds no files.
- **`scripts/release.py`:** `qualify` runs the GUI smoke in the wheel venv and in the relocated, extracted AppDir (the bytes of the AppImage), captures both logs and checks them with `desktop_fonts`; a report of another font system, other families or home font files yields no receipt. The receipt stores both reports as `desktopFonts`. `check_receipts` rejects an installed receipt without two `xft` reports.
- **Development and CI interpreter:** no uv release lists the `20261208` builds yet; uv 0.13.7 maps 3.13.18 to the non-Xft build `20261026`. `scripts/uv-python-downloads.json` lists the `install_only_stripped` 3.13.18 builds of `20261208` with their SHA-256 for Linux, macOS and Windows on x86_64 and aarch64, because uv replaces its built-in list with a custom one. `scripts/suite.py` sets `UV_PYTHON_DOWNLOADS_JSON_URL` to the file's absolute path for every uv call, and `ci.yml` and `release.yml` set the same variable. A relative path in `pyproject.toml` is not used because uv resolves it against the working directory. `apps/lecturer-app/.python-version` requests 3.13.18. uv supports the variable since 0.6.13, so the CI pins 0.8.4 and 0.8.17 may stay; the first CI run confirms that they parse the list. When a uv release lists `20261208`, the list and the variable are removed. The comment about 3.13.7 in `release.yml` is updated.
- **Verification:** `scripts/tests/test_release.py` gains cases in which a smoke log reporting the `x11` font system, another family, home font files or no report is rejected, and in which a receipt with an `x11` report or without reports cannot promote.

## Visual system

The theme is calm, light and neutral, with one accent taken from the Lecturer logo (`docs/brand/lecturer-logo.svg`: `#002B36` and `#85C8C8`). Apply reads Impeccable's `craft-floor.md` before the first UI edit and records the finished system with `/impeccable document` in `apps/lecturer-app/DESIGN.md`. The values below are the starting tokens. Slice 3.1 checks each text and background pair against WCAG AA and adjusts the value if a pair fails.

| Token | Value | Use |
| --- | --- | --- |
| `surface` | `#F6F7F7` | Window and page background |
| `field` | `#FFFFFF` | Entries, lists, trees, Log |
| `border` | `#D3D9DA` | Field and section borders, separators |
| `text` | `#15282E` | Body text, derived from the logo navy |
| `muted` | `#4A5A5F` | Hints, secondary labels |
| `accent` | `#1F6F73` | Primary button, focus ring, selected tab marker |
| `accent-soft` | `#DCEFEF` | Selection background, derived from the logo teal |
| `ok`, `warn`, `error` | `#2E7D32`, `#9A5B00`, `#B3261E` | Status dots and inline messages, always with text |
| `sunken` | `#ECEFEF` | Navigation column of Settings (added in task 3.1) |
| `control` | `#7A898E` | Outlines that identify a control: fields, buttons, check boxes, switch track; 3:1 on `surface` and `field` (added in task 3.1, because `border` reaches only 1.4:1) |
| `on_accent`, `accent_active`, `accent_pressed` | `#FFFFFF`, `#185A5D`, `#134749` | Text on the accent and the accent's hover and pressed states (added in task 3.1) |
| `disabled` | `#8C989C` | Disabled text, exempt from contrast minimums |

`app.ui.theme.TEXT_PAIRS` (4.5:1) and `CONTROL_PAIRS` (3:1) list every pair the theme draws; `test_desktop_theme.py` checks them. Named styles: `Accent.TButton`, `Title.TLabel`, `Section.TLabel`, `Hint.TLabel`, `Group.TLabelframe`, `Navigation.Treeview`, `Switch.TCheckbutton`. Named fonts: `LecturerTitle`, `LecturerSection`, `LecturerNavigation`, `LecturerHint`.

Two Tk rules shape the module. A theme created with `parent="clam"` inherits clam's elements but not its style settings, so `apply` restates the clam defaults that draw controls (for example `relief="raised"` on buttons). Option-database rules name the classic widget classes (`*Listbox.background`, `*Frame.background`, …); a bare `*Font` or `*Background` would also set the widget options of ttk labels and override their styles.

- **Type:** DejaVu Sans 10 pt for body text, 9 pt for hints, 11 pt bold for section headings and 14 pt bold for page titles. DejaVu Sans Mono 10 pt for the Log and technical details.
- **Spacing:** steps of 4, 8, 12, 16 and 24 px.
- **Groups:** sections are headings plus spacing, not nested LabelFrames.
- **Buttons:** `Accent.TButton` is used only for the window's single primary action, Generate in the main window and Save in Settings. Status dots, check marks and the switch track are SVG images that Tk 9 renders at the size `tk scaling` requires.

## Main window structure

- **Menu bar** (`tk.Menu`, styled through the option database):
  - **File:** Settings… (Ctrl+,), Quit (Ctrl+Q).
  - **Publish:** Generate (Ctrl+Enter), Preview (Ctrl+P), Present (Ctrl+Shift+P), Open PDF. Added during Apply (task 4.7) so that the footer actions and their shortcuts appear in a menu, as F38 asks; `update_readiness` gives the entries the states of the footer buttons, and all are disabled while a run is going.
  - **View:** Publish, Artifacts, Problems, Log (Ctrl+1 to Ctrl+4).
  - **Logseq:** Refresh (F5), Reload schema, Connection details….
  - **Help:** Set up the Logseq HTTP API… (an in-app dialog with the connection steps of `user-doc/README.md`, "Install and connect", and **Open Settings › Connection**), About Logseq Lecturer (version). No User guide item until issue 7 provides a URL.
- **Header:** the logo mark, "Graph: <name>", and three focusable status Menubuttons: Logseq, Preview, Presentation. Each shows a dot and short text, for example "Logseq: connected", "Preview: off" or "Presentation: running"; its menu names the server in full. The mockup showed that the longer labels ("Preview server: running") exceed 800 px.
- **Tabs at the top:** Publish, Artifacts, Problems (n), Log.
- **Publish tab, top to bottom:**
  - **Publication type:** Document, Presentation or Publication group, as a segmented control.
  - **List toolbar:** search (Ctrl+F), count, Select all / none, Group by parent page, Refresh. The toolbar is the same in every mode.
  - **Publication list:** a `ttk.Treeview` with check marks. It owns the vertical space.
  - **Look:** read-only Comboboxes for the slides theme, the PDF theme and the App preset, each with "From Logseq (default)" first. Below them, "Use the same theme for the PDF" and **Reset to Logseq**.
  - **Advanced:** collapsed by default. It holds the slides and PDF template overrides as Comboboxes and the effective template.
  - **Output folder:** the path, **Change…** and **Open folder**.
- **Footer:** separated from the tab content, as in Settings.
  - First row: the outputs control (Slides + PDF / Slides only / PDF only) on the left, the switch "Auto-generate on change" on the right.
  - Second row: the status line with readiness reason or run outcome, and a progress bar with a step label while running, on the left; **Preview**, **Present**, **Open PDF** and **Generate** (accent, default button, Ctrl+Enter) on the right.
  - A shortcut hint, as in Settings.
- **Configuration banner:** shown when startup issues exist. It gives the number of issues and **Open Settings**, which opens the page of the first issue.

## Additions during Apply (user, 2026-12-10)

- **First Preview of a session (task 4.9, `suite-foundation` delta).** `PresentationApp` keeps `_previewed`, the set of Publication identities previewed in this session. The Preview worker generates the Presentation through `UiCalls.generate_for_preview` when the identity is not in the set or no committed Presentation exists, and adds the identity on the main thread after the preview opened. A failed or stopped Preview does not add it, so the next Preview generates again. Present and the Artifacts tab are unchanged.
- **Remembered Auto-generate switch (task 4.10).** `AppState` gains `auto_generate: bool = False`. `AutoGenerateUI.toggle_auto_generate` records the user's choice when the toggle succeeds; `on_closing` disables the generator without touching the field. At startup `PresentationApp` sets `_resume_auto_generate` from the field, and `update_readiness` turns the switch on once, the first time Generate is ready.
- **Tooltips (task 4.11).** `app/ui/tooltip.py::Tooltip` shows a `Tooltip.TLabel` in an undecorated `Toplevel` 500 ms after the pointer enters a widget and hides it on leave, click or key press. Its text is a string or a callable, so the footer actions read their readiness reason when disabled. Tooltips are attached to: the header status items; the Publication type segments; Search, Select all, Select none, Refresh and Group by parent page; the three Look boxes, Use the same theme for the PDF, Reset to Logseq and Advanced; the output folder's Change… and Open folder; the outputs segments; the Auto-generate switch; Preview, Present, Open PDF and Generate; the Artifacts actions and the runtime Change…; the Log's Copy and Clear; and the Problems actions. Each text is one or two sentences and names the shortcut where one exists. Information needed to proceed stays in labels, the status line and the empty states.
- **Opening state (task 4.12, second critique N6 and N7).** `PresentationApp._opening` is `"preview"` or `"present"` from the click until the worker's `finally` schedules `_end_opening` on the main thread. While it is set, `update_readiness` keeps Generate, Preview, Present, Open PDF and their Publish menu entries disabled, does not overwrite the status line, and postpones the remembered Auto-generate switch; the footer tooltips say "Wait until the preview opens." or "Wait until the presentation opens.". The first Preview's generation reports its steps through `_show_preview_step`, which shows the progress area with the step text; `_end_opening` hides it. The generation cannot be cancelled, so Generate stays disabled instead of becoming Cancel.

## Finding coverage

| Slice | Findings |
| --- | --- |
| 2.2 Fonts | F25 |
| 3.1 Theme | F29, F36, F46 |
| 4.1 Threading | F21 |
| 4.2 Frame, menu, header, navigation, servers | F10, F11, F12, F13, F16, F17, F19, F28, F44 |
| 4.3 Publish tab | F1, F2, F3, F4, F15, F26, F27, F30, F31, F42, F45 |
| 4.4 Footer and run feedback | F5, F7, F8, F9, F14, F18, F22, F23, F39 |
| 4.5 Log and Problems | F20, F24, F43 |
| 4.6 Artifacts | F32, F33, F34, F35 |
| 4.7 Help, banner, window, keyboard | F37, F38, F40, F41 |
| 4.8 Output folder | F6 |

## Delivery slices and risks

The order follows `tasks.md`. Each slice leaves a working application. Slices 4.x need slice 3.1. Slice 2 is independent of slices 3 and 4, except that the second critique and the layout tests should run on the Xft interpreter, whose font metrics the shipped application uses.

- **Compatibility:** no YAML key, default or saved value changes meaning. `state.json` gains the optional `window_geometry` field, which older versions drop. Visible labels change; `user-doc` and the app README are updated in slice 5.1.
- **Rollback:** reverting the change restores the 3.13.7 pin and the old window. Saved settings and state stay readable in both directions.
- **Risk: thread-safety fix.** The fix in slice 4.1 changes when the Log and progress update. Slice 4.1 is therefore tested and committed before the layout work.
- **Risk: widget classes in tests.** Changing classic `tk.Listbox` lists to `ttk.Treeview` affects `test_presentation_selection.py` and `test_selection.py`. Those tests are adapted in the same slice, keeping their assertions on selection semantics.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `openspec/specs/suite-distribution/spec.md` | Merge the six added requirements of `specs/suite-distribution/spec.md` | Same file, end of Requirements | `openspec validate --all --strict` |
| `openspec/specs/suite-distribution/architecture/ADR-suite-002.md` | Publish ADR-suite-013 and add a line "Interpreter version amended by ADR-suite-013" | `openspec/specs/suite-distribution/architecture/ADR-suite-013.md`; ADR-suite-002 header | Link check in the built handbook |
| `openspec/system-architecture/architectural-decisions.md` | Add the index entry and the include page `adr-suite-013.md` | Same file; `openspec/system-architecture/adr-suite-013.md`; `SUMMARY.md` | `sh scripts/book.sh build`, `docs-check.py` |
| `openspec/specs/suite-foundation/architecture/implementation-map.md`, "Local design and desktop composition" | Add one sentence naming `app.ui.theme`, `app.ui.fonts` and `PublishPage` as parts of the Tk adapter, and replace `PresentationTree` with `CheckList` in the paragraph on the grouped picker | Same section | Review against the code after Apply |
| `user-doc/releases.md`, paragraph "AppImage embeds CPython 3.13.7 …" | Apply: change the version and state Xft rendering | Same paragraph | `docs-check.py --source-only` |

No configuration or API contract companion is affected.

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Pinned interpreter renders through Xft and finds packaged fonts without home writes | Slice 1.2 probe on the extracted archive; `installed_smoke.py` assertions in the mounted AppImage | Linux x86_64 only. CI hosts provide their own fontconfig. |
| Qualification rejects a bitmap-font Tk | `scripts/tests/test_release.py` with a smoke log reporting `x11` | Unit level on the receipt logic |
| Font roles | `test_desktop_theme.py`: `TkFixedFont` resolves to DejaVu Sans Mono, bold resolves to a real bold face | Needs the Xft interpreter; skipped with a reason otherwise |
| One theme in every window | `test_desktop_theme.py` opens the main window, Settings, Artifacts and a dialog, then asserts theme `lecturer` and that no classic `tk.Button`, `tk.Checkbutton` or `tk.Label` with a set `bg` remains | Real Tk on a display; skipped without one |
| AA contrast of all token pairs | `test_desktop_theme.py` computes the contrast ratio of each text and background pair | Pure computation, no display |
| Readiness reasons | `test_publish_readiness.py`: disconnected, none selected, one selected, two selected, PDF only with Present, Open PDF before the first PDF exists | Pure function, no Tk |
| Outcome reporting, Problems count, Log kept | `test_publish_page.py` with a stub `UiCalls` returning two warnings | Real Tk |
| Tk calls stay on the main thread | `test_publish_page.py` wraps Tk calls and runs `generate()` on its worker thread | Real Tk |
| Keyboard flow | `test_publish_page.py` drives search, arrow, space and the Generate shortcut with `event_generate` | Real Tk; focus order checked by `tk_focusNext` |
| Output folder kept on Settings save | `test_publish_page.py` with a temporary config and state | Real Tk |
| Server status items | `test_publish_page.py`: preview item text before and after `LiveServerUI.start_live_server` with a stub service | Does not start a real HTTP server |
| Architecture rules | `npm run test:architecture`, with the slice 1.3 negative control | Python graph only |
| Composition smoke | `scripts/installed_smoke.py` opens the main window from the installed wheel and the AppImage | Existing smoke, extended |
| Layout at the minimum width | `test_publish_page.py`: every mapped control of the header and the Publish tab is whole and inside the window at 800 px, in the Presentation and Publication group types with Advanced open; the status line wraps before the actions. Negative controls reintroduce the defects found by inspection. | Real Tk with a window manager |
| Visual result | A second Impeccable critique of `app/gui.py`; its findings are kept, captures are not (evidence rule in `openspec/config.yaml`) | Review, not a test |

## arc42 views

See the publication and reconciliation mapping: only the ADR index and the new include page change. Building blocks, runtime and deployment views do not describe desktop styling.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Desktop users who select, generate and preview | `user-doc/README.md`: "Install and connect" (lines 9–17), Preview (lines 92–98) and the recovery paragraph (line 143) | Rename the controls to the delivered labels: Output folder, Preview, Present, Generate, Settings via File › Settings…. Describe the status items once, at the first mention of Preview. | Whole-unit review of README sections 1–3 and the Preview section; `docs-check.py --source-only` |
| Desktop users who upgraded from an earlier version | `user-doc/README.md`, "Install and connect" (lines 9–17) | Add one sentence: earlier versions copied `DejaVuSans.ttf` into `~/.local/share/fonts`; the application no longer needs that copy, and the user may delete it. | Whole-unit review of the section |
| Desktop users who choose Themes | `user-doc/themes.md` lines 36–43 (double-click a Theme marked **Both**, **Reset to Logseq selections**, "**Auto Generate**") | Use the Look controls, "Use the same theme for the PDF", **Reset to Logseq** and "Auto-generate on change". | Read against the delivered window |
| Developers who run the app | `apps/lecturer-app/README.md` line 74 ("**Reload schema from Logseq**") | Point to Logseq › Reload schema. | Read against the delivered window |
| Maintainers who build releases | `user-doc/releases.md` line 26 | See the publication mapping. | `docs-check.py --source-only` |
| Desktop users who read problems and failures (added in Apply, task 5.1) | `user-doc/README.md`, "Read and resolve export problems" | State the Problems count in the tab label, the "No run yet" and clean-run texts, and the Log's run headings, technical details, Copy and Clear. | Whole-unit review; `docs-check.py` |
| Desktop users who browse artifacts (added in Apply, task 5.1) | `user-doc/README.md`, "First export", paragraph on generated files | Replace "Use the Artifacts page for interactive preview" with the Artifacts tab's columns and actions, and state that removing an entry keeps the files. | Read against the delivered window |
| Desktop users who choose Themes, further mentions (added in Apply, task 5.1) | `user-doc/themes.md`, Zukunftsspender section and the removed-templates paragraph | Replace **Presentation Themes**, **Document Themes** and the **Themes** list with the Slides theme and PDF theme under **Look**. | Search for the old labels |
| Developers who change settings (added in Apply, task 5.1) | `apps/lecturer-app/README.md`, the paragraphs on generation history and export consistency | Replace "Settings → Edit Configuration → …" with "File › Settings… › …". | Search for the old labels |
