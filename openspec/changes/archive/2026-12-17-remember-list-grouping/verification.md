# Verification: remember-list-grouping

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `presentation-selection` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `openspec/specs/command-line-automation/spec.md`

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply finished on 2026-12-11 on branch `refine-content-ribbons`, on top of `aa77016`; the changes are uncommitted.

- **Delivered:** tasks 1.1 to 4.2. Every scenario of the modified "Select presentations by parent page" is proved by an automated test on a real Treeview or the real main window with the selection fixture's graph.
- **Changed in Apply:** the search field requests less width, after a review capture showed Refresh cut off at 781 pixels; a test guards it.
- **Already remembered, unchanged:** the Auto-generate switch and the Outputs choice.
- **Limits:**
  - Not tried against a real Logseq graph. The fixture graph has one group level; deeper nesting is covered by the list tests.
  - A group whose page moves to another parent starts closed at its new place.
- **Protected paths:** unchanged, 53 of 53 files match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; `add-command-line-automation` modifies the same requirement. See `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Planning evidence

| Question | Check | Result |
| --- | --- | --- |
| Are Auto-generate and the Outputs choice already remembered? | `app/state.py`; `restore_ui_from_state` and `_resume_auto_generate` in `app/gui.py` | Yes: `auto_generate`, `presentation_only` and `document_only` are saved in `state.json` and restored at start. |
| Is Group by parent page remembered? | `app/ui/publish_page.py`, `app/state.py` | No: `group_by_parent_page` is a session variable that starts off. |
| How are groups opened today? | `CheckList.render_groups` | Open by default; the open state is kept between renders of one session only. |
| Do two buttons fit the list toolbar? | The main window at 781 × 764 pixels, measured with Tk | The toolbar is 737 pixels wide and requests 661. "Expand all" and "Collapse all" as text need 90 and 98 pixels; an icon button needs 33. Text buttons would leave the search field about 30 pixels, icon buttons about 150. |
| User decisions | Questions on 2026-12-11 | Remember the opened groups and nothing else; icon buttons. |
| Term | `openspec/system-architecture/glossary.md` | No glossary term is touched. |

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.1 Snapshot | `sha256sum` of every file under the protected paths, before the first edit | 53 files in `evidence/protected-snapshot-before.sha256`. |
| 2.1 and 2.2 Tests first | `pytest tests/native/test_list_grouping.py` (state and list tests) | 2 failed and 6 errors: `AppState` had no `group_by_parent_page` or `expanded_groups`; `CheckList` had no `on_expand`. |
| 2.1 and 2.2 State and list | Same file after the change | 8 passed on a real Treeview and a real state file: groups start closed; remembered groups open and survive a new render, and an unknown remembered row is ignored; Tk's open event and the Return key update the memory and report it; a search opens matching branches without changing the memory; open all and close all outside a search survive a new render; close all during a search keeps the memory; both fields round-trip through `state.json`; an older file without them loads the defaults and keeps `auto_generate` and `presentation_only`. A first run of the Return test failed because the key went to an unmapped window; the test now maps and focuses it. |
| 3.1 Tests first | The window tests in the same file | 5 failed: the view was not restored, the buttons and marks did not exist. |
| 3.1 Main window | Same file; `test_gui_async.py`; `test_publish_page.py`, `test_tray_window.py`, `test_config_editor.py` | 15 passed in the first two files and 145 in the others. On the real main window with the selection fixture's graph: the grouped view and an opened group saved on closing and restored in the next session with the selection; first grouping closed with both buttons shown after the toggle and before Refresh; open all surviving a refresh and recorded in the state; close all; the flat view hiding the buttons; the marks `expand-all` and `collapse-all` on the buttons and their tooltips; the marks changing with the colour scheme. The existing picker test, which opens and closes a group with Return and searches, still passes. |
| 3.1 Toolbar width (finding) | A capture of the toolbar at 781 pixels, looked at by the implementer and then deleted | Refresh was cut off: the search field requested 16 characters and did not give them up. A test now requires Refresh at its full width inside the toolbar; it failed (69 of 73 pixels) and passes after the field's requested width became 8 characters. The field still fills the free space and was about 150 pixels wide in the capture. Both chevron icons were clearly readable. |
| 4.1 User documentation | Whole-unit review of `user-doc/README.md`; `docs-check.py --source-only` | The **Group by parent page** paragraph now says that groups start closed, names the two buttons, the search's temporary opening and what is remembered. Source check passed. Read against the code and tests, not by a manual procedure run. |
| 4.2 Repository checks | `npm test`; `npm run test:architecture`; `npm run check`; `npm run docs:check` | All exit 0. `npm test`: 581 JS tests and 968 app tests passed. Architecture: 141 modules, no new violations. The developer's `state.json` kept its time stamp. |
| 4.2 OpenSpec | `npx --no-install openspec validate remember-list-grouping --strict` | Valid. |
| 4.2 Ruff | Findings per changed file against `HEAD`; the new test file | No changed file gained findings; the new file has none. |
| 4.2 Protected snapshot | `sha256sum -c evidence/protected-snapshot-before.sha256`; `git status` on the protected paths | 53 of 53 unchanged; no files added. |
| 4.2 Working tree | `git status` | A fontconfig cache file (`app/fonts/.uuid`) that the review capture created was removed. |

## Baseline rebase (2026-12-12)

Integration of `add-command-line-automation` merged a MODIFIED block for *Select presentations by parent page* into `openspec/specs/presentation-selection/spec.md`. The delta of this change was rebased onto that baseline without changing its own meaning: the intro sentence now also names the command-line start, the command-line grouping paragraph and the scenario *List the same hierarchy on the command line* were copied in. `npx --no-install openspec validate remember-list-grouping --type change --strict` is valid. The protected snapshot of this change predates that integration; compare against the new baseline at its own integration.
