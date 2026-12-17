# Verification: add-dark-colour-scheme

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `suite-distribution` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `openspec/specs/suite-foundation/architecture/implementation-map.md`
- `openspec/system-architecture/implementation-map.md`

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply finished on 2026-12-11 on branch `refine-content-ribbons`, on top of `834b103`; the changes are uncommitted.

- **Delivered:** every Apply task, 1.1 to 5.3. Every scenario of "Choose the colour scheme of the desktop windows" is proved by an automated test on the real Tk window. The adapter is tested against stub host tools through real child processes.
- **Review:** one finding (D1, the "currently" label of Match system), fixed test-first (`evidence/dark-review-2026-12-11.md`).
- **Limits:**
  - The real portal was read once on KDE (answer: light). The desktop was not switched by hand, so the live change was checked against the stub monitor line only.
  - GNOME and other desktops were not tried; their fallback is covered by stub tests.
  - Windows and macOS report no preference by design.
- **Protected paths:** unchanged, 53 of 53 files match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending. See `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Planning evidence

These observations were made on 2026-12-11 on Ubuntu with KDE (Linux 6.8.0-149) and the project `.venv` (CPython 3.13.18 with Tk 9.0.5).

| Question | Check | Result |
| --- | --- | --- |
| Can the app read the system preference without a new dependency? | `gdbus call … Settings.ReadOne org.freedesktop.appearance color-scheme`; the same with `Read`; `gdbus monitor` on the portal object | `ReadOne` returned `(<uint32 2>,)` (prefer light), `Read` returned `(<<uint32 2>>,)`. The monitor started. The desktop was not switched during planning, so the monitor line format is checked in Apply (task 5.2). |
| GNOME fallback on this host | `gsettings get org.gnome.desktop.interface color-scheme` | `'default'`: the GNOME key exists but does not follow KDE, so the portal comes first. |
| Can a dark palette meet the light palette's contrast rules? | The design's dark values against `theme.TEXT_PAIRS` (4.5:1) and `theme.CONTROL_PAIRS` (3:1) with `theme.contrast_ratio` | All pairs pass; the lowest text pair is 6.96:1. |
| Where do colours live outside `theme.py`? | `grep` for `TOKENS[` and hex colours in `app/` | `publish_page.py`, `log_view.py` and `config_ui.py` read tokens at build time; `tool_console.py` has its own dark console colours, which stay. |
| Term | `openspec/system-architecture/glossary.md` | "Theme" is a Publication design artifact, so the setting is named "Colour scheme". |
| Planning artifacts | `npx --no-install openspec validate add-dark-colour-scheme --strict` | Valid. |

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.1 Foundation | `git log -1`; `sha256sum` over the protected paths | The Apply of `resolve-main-window-critique` is committed as `834b103` (on the user's request). 53 protected files recorded in `evidence/protected-snapshot-before.sha256`. |
| 2.1–2.2 Tests first | `pytest tests/native/test_desktop_theme.py` | 6 failed: no `PALETTES`, no `colour_mapping`, no `use_scheme`. |
| 2.1 Palettes | Same command after the change | Passed. Both palettes have the same 18 tokens, and every text pair (4.5:1) and control pair (3:1) passes in each. Changed in Apply: the fixed pressed-button colour `#C8E3E3` became the token `pressed` (dark `#2A5452`), with the new text pair `("text", "pressed")`. |
| 2.2 Recolouring | `test_desktop_theme.py`; `test_publish_page.py -k turns_dark` | Passed. After `use_scheme("dark")`: ttk styles look up dark values, the pressed button uses the dark `pressed`, a mark image carries the dark accent, Listbox, Text, Frame, Menu, `Text` tags and `Treeview` tags hold dark colours, and widgets created later take dark colours. On the whole main window (disconnected empty state, Log with a failure, search text, selection) no colour option or tag keeps a light-only colour, and the state stays. Switching back restores the light colours. Negative control: with the widget walk patched out, the leftover check reports the light colours. The pure mapping gives light `#FFFFFF` to `field` for background options and to `on_accent` for others. |
| 2 Ruff | Per-file findings against `HEAD` | No file gained findings. |
| 3.1 Tests first | `pytest tests/native/test_system_appearance.py`; `python3 -m unittest scripts/tests/test_architecture.py` | Collection error: no `app.ui.system_appearance`. Architecture: 1 failed, because the module was not yet in the toolkit-free rule. |
| 3.1 System preference | Same commands after the change | 19 passed, also with unhandled thread exceptions as errors. Against stub `gdbus` and `gsettings` programs on a temporary `PATH`: portal answers 1, 2 and 0 give dark, light and no preference; an older portal is read with `Read`; without a portal, GNOME's `prefer-dark`, `prefer-light` and `default` give dark, light and light; missing tools, failures and garbage give no preference; a hanging tool is given up within the 0.3 s limit for the whole read; other platforms report none. `watch` reports dark, then light, ignores other portal keys, and `stop` ends the process. `resolve` covers each setting with each preference. Architecture: OK, 137 modules, no new violations; the negative control injects `import tkinter` into the module and finds it. |
| 3.1 Real portal | `read_preference()` on the development machine (KDE) | `light` in 0.029 s, matching the portal answer 2 seen in planning. |
| 3.1 AppImage environment | `scripts/appimage.py`, the generated `AppRun` | It exports only `PYTHONDONTWRITEBYTECODE`; no library path to remove. |
| 4.1 Tests first | `pytest tests/native/test_config_editor.py tests/native/test_configuration_issues.py` | 10 failed: no Appearance page, no `colour_scheme()`, no issue for an unknown value. |
| 4.1 Setting and Settings page | Same command after the change; `test_legacy_template_startup.py` | 38 passed. Settings has the Appearance page before Advanced with "Match system (currently Dark)" or "(currently Light)", "Light" and "Dark"; Save stores `appearance.colour-scheme`. `colour-scheme: blue` and `colour-scheme: 5` give one issue on the Appearance page ending "this session uses Match system."; valid values are kept, and a missing key means Match system. |
| 4.2 Tests first | `pytest tests/native/test_publish_page.py -k "desktop or light_scheme or saving_dark or readable_preference or stops_the_watch"` | 4 failed: the window opened light on a dark desktop, Save did not recolour, no watch was started or stopped. The two tests for Light passed already and stay as guards. |
| 4.2 Windows | Same command after the change | 6 passed. Scenario "Start with a dark system preference": the window opens dark and the theme is built dark, without recolouring from light (`use_scheme` is not called during start). "No readable system preference": light. "Choose Dark in Settings": Save recolours the open window with no light colour left and the search text kept. "The system switches while the app runs": a watch event from another thread turns the window dark, and Tk is touched only on the main thread. "Light overrides a dark system": saving Light stops the watch and a later event changes nothing; switching back to Match system reads the desktop again and watches again. Closing stops the watch. Changed in Apply: the configuration is loaded before the theme, and a watch event that arrives before the window finished starting is ignored safely. |
| 4 Test isolation | `tests/conftest.py` | Every test outside `test_system_appearance.py` replaces `read_preference` and `watch`, so window tests neither read the real desktop nor start `gdbus monitor`; a second fixture resets the tokens to the light palette. |
| 4 App suite | `pytest -W error::pytest.PytestUnhandledThreadExceptionWarning tests` | 847 passed, 136 subtests, with no unhandled thread exceptions. |
| 5.1 User documentation | Whole-unit review of `user-doc/README.md`, "Install and connect"; `docs-check.py --source-only` | One paragraph on Settings › Appearance: the three choices, Match system on Linux desktops including changes while the app runs, the light fallback, immediate effect on Save, and that slides, documents, Preview and the presentation window keep the Publication's Theme. Source check passed. Read against the code and tests, not by a manual procedure run. |
| 5.2 Review | Nine captures in Dark (not kept); `evidence/dark-review-2026-12-11.md` | One finding, D1: "Match system (currently Light)" was shown without reading the desktop while Dark was fixed. Fixed test-first: Settings now reads the desktop when no watch runs. No other finding. |
| 5.2 Real portal | `read_preference()` on the development machine (KDE) | `light` in 0.029 s (task 3.1). The desktop was not switched by hand, so the live monitor line was checked only against the documented `SettingChanged` format in the stub tests. |
| 5.3 Repository checks | `npm test`; `npm run test:architecture`; `npm run check`; `npm run docs:check` | All exit 0. `npm test`: 581 JS tests and 848 app tests passed. Architecture: 137 modules, no new violations. Docs: local sources verified; external URLs and code conformance are not checked by these tools. |
| 5.3 OpenSpec | `npx --no-install openspec validate add-dark-colour-scheme --strict` | Valid. |
| 5.3 Ruff | Per-file findings against `HEAD` for every changed or new Python file | No file gained findings. |
| 5.3 Protected snapshot | `sha256sum -c evidence/protected-snapshot-before.sha256`; `git status` on the protected paths | 53 of 53 unchanged; no files added. |
