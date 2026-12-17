# Verification: add-tray-icon

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `suite-distribution` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `docs/migration/destination-changes.json`
- `openspec/catalog.json`
- `openspec/specs/suite-distribution/architecture/ADR-suite-015.md`
- `openspec/specs/suite-foundation/architecture/implementation-map.md`
- `openspec/system-architecture/SUMMARY.md`
- `openspec/system-architecture/adr-suite-015.md`
- `openspec/system-architecture/architectural-decisions.md`
- `openspec/system-architecture/implementation-map.md`

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply finished on 2026-12-11 on branch `refine-content-ribbons`, on top of `1911a20`; the changes are uncommitted.

- **Delivered:** every Apply task, 1.1 to 5.3, including task 2.3, which Apply added. Every scenario of the three added requirements is proved by an automated test on the real Tk main window. The tray adapter is tested against real Tk and, for the StatusNotifierItem, against a private `dbus-daemon`.
- **Changed in Apply:** the tray protocol. Planning chose `tk systray`. On KDE Plasma 6.2 its icon got no clicks (finding T1), so by the user's decision the icon is a StatusNotifierItem over D-Bus, through the new dependency `jeepney` 0.9.0 ([ADR-suite-015](architectural-decisions/ADR-suite-015.md), Accepted, not yet published). `tk systray` remains the fallback.
- **Review:** `evidence/tray-review-2026-12-11.md`. On Plasma's own watcher, click, menu and minimize worked. The watching badge was made easier to read.
- **Limits:**
  - Clicks were sent through D-Bus (`gdbus`), not with the mouse.
  - GNOME with the AppIndicator extension, Xfce and Cinnamon were not tried.
  - The `tk systray` fallback was checked only for showing and docking, not for clicks on a real XEmbed tray.
  - The AppImage was not built, so `jeepney` in the AppImage is covered only by `uv.lock` and `uv export`.
- **Protected paths:** unchanged, 53 of 53 files match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending, including the publication of ADR-suite-015. See `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Planning evidence

These observations were made on 2026-12-11 on Ubuntu with KDE Plasma on X11 (Linux 6.8.0-149) and the project `.venv` (CPython 3.13.18 with Tk 9.0.5).

| Question | Check | Result |
| --- | --- | --- |
| Does Tk provide a tray icon without a new dependency? | `info commands ::tk::systray::*` in the project's Tk | `tk systray` exists with `create`, `configure`, `exists` and `destroy`, and the options `-image`, `-text`, `-button1` and `-button3`. `pystray` is not installed and is not needed. |
| Does the desktop show it? | A test icon created with `tk systray create`; `RegisteredStatusNotifierItems` of `org.kde.StatusNotifierWatcher` before and after | The list gained one item while the icon existed; `xembedsniproxy` runs. The X11 tray widget `._tray` reported `-docked 1`. |
| Can the app tell whether a tray took the icon? | `._tray configure` | It offers `-docked`, `-visible`, `-image` and `-shape`. |
| Are the symbols readable at tray size? | The drafts rendered with Tk's SVG support at 16, 22 and 32 pixels on light and dark panel colours, looked at by the planner | Readable at 22 and 32 pixels; at 16 pixels the badge shapes still differ but the glyphs blur. The tests in task 2.2 decide; the captures were not kept. |
| Term | `openspec/system-architecture/glossary.md` | No glossary term is touched; "automatic update" follows "Report automatic generations". |
| Planning artifacts | `npx --no-install openspec validate add-tray-icon --strict` | Valid. |

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.1 Snapshot | `sha256sum` of every file under the protected paths, before the first edit | 53 files in `evidence/protected-snapshot-before.sha256`; `add-dark-colour-scheme` is commit `1911a20`. |
| 2.1 Tests first | `pytest tests/native/test_tray_state.py`; `python3 -m unittest scripts/tests/test_architecture.py` | Collection error (no `app.ui.tray_state`); the architecture control failed for the new module. |
| 2.1 Tray state | Same commands after the change | 26 passed: each condition alone, every ordered pair of conditions (the first wins), a failed run, an automatic run counting as running, the tooltip texts of the scenarios, plurals, no run part before the first run. Architecture OK, including the injected `tkinter` import. |
| 2.2 Symbols and `tk systray` | `pytest tests/native/test_tray_icon.py` (written first; the module did not exist) | Passed after the change: every symbol at 16, 22 and 32 px; every pair of symbols differs in grey values on a light and a dark panel (smallest distance 9.9 against a threshold of 4; identical symbols give 0, the negative control); six distinct generating frames; create, show, tooltip read-back, destroy and create again; the frames turn until another state; both click scripts reach their callbacks. |
| 2.3 D-Bus adapter | `pytest tests/native/test_status_notifier.py tests/native/test_tray_icon.py`, ten runs | Written after the module (deviation from tests first, because the adapter replaced a failed design during Apply). 8 adapter tests on a private `dbus-daemon` with a stand-in watcher: registration, properties without a D-Bus menu, introspection, `NewIcon` and `NewToolTip`, `Activate` and `ContextMenu` reaching the callbacks while `SecondaryActivate` and `Scroll` do not, an error for an unknown method, no start without a watcher or without a bus, registration again after the watcher restarts, the name released on close. A first run found a race in the restart test (the stand-in records before it answers); the test now waits. 10 of 10 runs passed. In `test_tray_icon.py`: the ARGB pixmap layout, the StatusNotifierItem backend's pixmaps and tooltip, clicks reaching Tk on the main thread while the main loop runs, frames reaching the bus, and the `tk systray` fallback without a watcher. 48 passed with the state tests. |
| 3.1 Tests first | `pytest tests/native/test_configuration_issues.py tests/native/test_config_editor.py -k "tray or problem_option"` | 9 failed: no `flag`, no tray groups, no problem option. |
| 3.1 Settings | `test_config_editor.py`, `test_configuration_issues.py`, `test_legacy_template_startup.py` | 47 passed. Defaults on, off and on; saved values kept; a value that is not on or off gives one issue on the right page ending "is not on or off; this session uses on." or "off."; the "System tray" group, the no-tray hint "No system tray was found on this desktop.", the problem option on Auto-generate, and Save storing all three. The Dark save test now also expects the tray settings in `appearance`. |
| 4 Tests first | `pytest tests/native/test_tray_window.py` | 23 failed: no `tray`, `_on_unmap`, `_check_tray` or `_tray_menu`. |
| 4.1 and 4.2 Window | Same command after the change; with `test_publish_page.py`, `test_config_editor.py`, `test_tray_icon.py` and `test_tray_state.py`, unhandled thread exceptions as errors | 172 passed. Every scenario of the three requirements: the watching tooltip, an error outranking watching, generating during a run and the result after it, not connected outranking all, show and hide with search text and geometry kept, no icon without the setting, the no-tray hint, minimize to the tray only while docked (and as usual without a tray or with the setting off; a child's Unmap does nothing), the window coming back when the tray goes away, the Log after a failed automatic update, Problems after an error, warnings, manual runs and the setting off keeping the window hidden, the menu's entries and states, its problem option and Generate, Settings turning the icon off and on, and closing removing the icon. A first run found that the connection test did not set the status as the connection watcher does; the test now sets it. |
| 4 Test isolation | `tests/conftest.py`, `tests/native/conftest.py` | Window tests use `FakeTrayIcon`; only `test_tray_icon.py` creates real icons. The bus tests use a private `dbus-daemon` (fixture `bus`) and skip where none is installed. |
| 5.1 User documentation | Whole-unit review of `user-doc/README.md`; `docs-check.py --source-only` | New section "Watch the app from the tray" before "Read and resolve export problems": the symbols in words, click and menu, the Settings options and the no-tray sentence, GNOME's AppIndicator extension, and when the window comes back. It agrees with "Install and connect" (Appearance) and the Auto-generate paragraph. Source check passed. Read against the code and tests, not by a manual procedure run. |
| 5.2 Desktop review | `evidence/tray-review-2026-12-11.md` | T1: no clicks reached the `tk systray` icon on Plasma 6.2 (led to task 2.3). T2: with the StatusNotifierItem, click, second click, menu and minimize worked through Plasma's own watcher. T3: the watching badge was hard to read; fixed. T4: no action. |
| 5.3 Repository checks | `npm test`; `npm run test:architecture`; `npm run check`; `npm run docs:check` | All exit 0. `npm test`: 581 JS tests and 928 app tests passed. Architecture: 140 modules, no new violations. Docs: local sources verified; external URLs and code conformance are not checked by these tools. |
| 5.3 OpenSpec | `npx --no-install openspec validate add-tray-icon --strict` | Valid. |
| 5.3 Ruff | Findings per changed file against `HEAD`; the new files | No changed file gained findings; the new modules and tests have none. |
| 5.3 Protected snapshot | `sha256sum -c evidence/protected-snapshot-before.sha256`; `git status` on the protected paths | 53 of 53 unchanged; no files added. |
| 5.3 Working tree | `git status` | A fontconfig cache file (`app/fonts/.uuid`) that the review's capture run created was removed. |

## Later finding (2026-12-11, after commit `a972c97`)

| Finding | Check | Result |
| --- | --- | --- |
| `test_closing_removes_the_tray_icon` called `on_closing` without replacing `save_state`, so a test run wrote the developer's own `state.json` (`~/.config/logseq-lecturer/`). The file's earlier content could not be restored. | A full app test run with `XDG_CONFIG_HOME` pointing to an empty scratch folder | Only `state.json` was written, with a pytest temporary path as its output folder; no test wrote `config.yaml`. |
| Fix | `tests/conftest.py` gains the autouse fixture `_no_user_settings_folder` (`XDG_CONFIG_HOME` and `APPDATA` point into the test's temporary tree); the closing test replaces `save_state` like the older closing tests; `test_tests_never_reach_the_users_settings_folder` in `test_configuration_issues.py` | The new test failed with the fixture's two `setenv` lines removed and passes with them; 42 tests of the two files passed and the developer's `state.json` kept its time stamp. Delivered in the working tree together with `show-generation-progress`. macOS, which uses `~/Library/Application Support`, is not covered by the fixture. |
