# Tasks: refresh-desktop-appearance

Apply starts after the Settings dialog work of `refine-content-ribbons` is committed. ADR-suite-013 was accepted on 2026-12-10.

## 1. Foundation and boundary checks

- [x] 1.1 Snapshot the protected paths (`openspec/specs/**`, `openspec/system-architecture/**`, `openspec/catalog.json`) into `evidence/protected-snapshot-before.sha256` before the first Apply write. Record the pre-existing dirty work.
- [x] 1.2 Check the pinned `cpython-3.13.18+20261208` archives (the `install_only` archive for the AppImage, the `install_only_stripped` archive through uv): SHA-256, Tk's `xft` font system, host fontconfig, `FONTCONFIG_FILE` redirection to the packaged fonts, the existing Tk tests and the full app test suite on the new interpreter. Find how uv can install the build.
- [x] 1.3 Extend `scripts/tests/test_architecture.py` with a core fixture that imports `app.ui.theme`. Prove that it is rejected and that `app.ui.theme` and `app.ui.publish_page` are in the scanned graph (design, "Hexagonal realization").

## 2. Interpreter and fonts

- [x] 2.1 Pin the new interpreter: `scripts/appimage-toolchain.json`, the version and Xft assertion in `scripts/appimage.py`, `scripts/uv-python-downloads.json` (drafted in task 1.2), `UV_PYTHON_DOWNLOADS_JSON_URL` in `scripts/suite.py`, `ci.yml` and `release.yml`, `apps/lecturer-app/.python-version`, and the 3.13.7 comment in `release.yml`. Rebuild `.venv` and run `npm test`.
- [x] 2.2 Start the desktop application with the packaged typefaces.
  - Rework `app/ui/fonts.py` into `prepare_environment()` and `configure_tkinter()`: no writes to the user font directory, `TkFixedFont` mapped to DejaVu Sans Mono, real bold faces.
  - Call `prepare_environment()` before `tk.Tk()` in `app/gui.py`. The font-role test starts Tk in its own process, because fontconfig reads `FONTCONFIG_FILE` once per process; other Tk tests keep the host's fonts.
  - Test first in `tests/native/test_desktop_theme.py` (font roles).
- [x] 2.3 Qualify the font system.
  - Extend `scripts/installed_smoke.py` with the font assertions of design.
  - Add the `x11` rejection case to `scripts/tests/test_release.py`.
  - Run `npm run build:appimage` and the installed smoke on the mounted AppImage.

## 3. Shared theme

- [x] 3.1 Add `app/ui/theme.py` with the tokens, the ttk theme `lecturer`, the named styles, the option-database rules and the SVG status, check and switch images.
  - Move the Settings styles into it, with no visible change other than the hint contrast.
  - Test first: contrast of all token pairs, and theme use in Settings (`test_desktop_theme.py`, `test_config_editor.py`).
- [x] 3.2 Read Impeccable's `craft-floor.md` before the first UI edit. Run `/impeccable init` with the user to record `apps/lecturer-app/PRODUCT.md` from this change's proposal.

## 4. Main window rework (findings as mapped in design, "Finding coverage")

- [x] 4.1 Publish from the main window without Tk calls from the worker thread (F21). Test first in `tests/native/test_publish_page.py`, then route every UI effect of `generate()` through `after`. Commit before the layout slices.
- [x] 4.2 Frame of the window: menu bar with accelerators, header with logo, graph name and focusable status items for Logseq, the preview server and the presentation server (actions in their menus), tabs at the top, removal of the Artifacts toggle and of **Start Live Server** from the main area.
- [x] 4.3 Choose what to publish: extract `PublishPage`, segmented publication type, one list toolbar in every mode, Treeview with check marks for every list, Look Comboboxes with "Use the same theme for the PDF", collapsed Advanced section, visual focus order and initial focus on search. Adapt `test_presentation_selection.py` and `test_selection.py` without weakening their selection assertions.
- [x] 4.4 Generate, Preview and Present with readiness and outcome.
  - Add `publish_readiness.readiness` (tested first without Tk), **Open PDF** (user decision during Apply), the outputs control, the Auto-generate switch with text status, the accent Generate button, the status line, the progress bar with step label while running, the Problems count, and empty and loading states of the list.
  - Decide Cancel as described in design and record the decision.
- [x] 4.5 Read the Log and Problems: read-only Log with scrollbar, mono font, timestamped run headings, Copy and Clear. Plain error summaries with technical details instead of "Error" modals and raw tracebacks. State-dependent empty text in Problems.
- [x] 4.6 Browse artifacts: Treeview with Name, Type, Updated and Status, selection actions with full labels, an empty state, and the runtime shown read-only with **Change…** into Settings. Add `tests/native/test_artifacts_page.py`.
- [x] 4.7 Help menu without a user-guide link (design, "Help target"), configuration banner with issue count and **Open Settings**, screen-fitted window with minimum size and saved `window_geometry`, and all keyboard shortcuts with a footer hint.
- [x] 4.8 Keep the chosen output folder when saving Settings: rename the two fields, change `edit_config.save_callback`, and test the spec scenario.
- [x] 4.9 Generate on the first Preview of a Publication in a session (`suite-foundation` delta, "Follow direct output in Preview"). Test first: an available Presentation is generated on the first Preview and not on the second.
- [x] 4.10 Remember the Auto-generate switch in `AppState.auto_generate`, set only by the user's toggle, and turn it on again once Generate is ready. Test both restart scenarios.
- [x] 4.11 Add `app/ui/tooltip.py` and short tooltips for the controls listed in design, "Tooltips"; disabled footer actions show their readiness reason. Test the Preview and Auto-generate scenarios and that every listed control has a tooltip.
- [x] 4.12 Keep every footer action and its menu entry disabled while Preview or Present opens, and show the first Preview's generation in the progress area with Generate disabled (second critique, N6 and N7). Test both with a negative control.

## 5. Documentation and evidence

- [x] 5.1 Update the mapped user documentation (design, "User documentation plan") and review the whole affected units against the delivered window.
- [x] 5.2 Run a second Impeccable critique of `app/gui.py` and record the score change. Record `apps/lecturer-app/DESIGN.md` with `/impeccable document`.
- [x] 5.3 Run the checks of design's verification strategy and the repository checks. Record commands, environment, results and limitations in `verification.md`. Compare the protected snapshot and prepare `integration.json` with pending states.

## Integration handoff - not executed by Apply

Separate authorization is required for these steps:

- Merge the added `suite-distribution` requirements.
- Publish ADR-suite-013 together with its include page, index entry and the amendment note on ADR-suite-002.
- Reconcile the implementation-map sentence, as mapped in design's "Publication and reconciliation mapping".

No model, glossary or contract companion is pending. Release qualification of the new AppImage and deployment remain separate.
