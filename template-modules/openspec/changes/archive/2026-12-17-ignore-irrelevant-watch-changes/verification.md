# Verification: ignore-irrelevant-watch-changes

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `suite-foundation` against the approved deltas and the adjacent requirements.

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply finished on 2026-12-11 on branch `refine-content-ribbons`, on top of `6d2fa8e`; the changes are uncommitted.

- **Delivered:** tasks 1.1 to 4.2. Each scenario of "Start automatic updates only for relevant changes" is proved by an automated test: one run when Auto Generate is turned on (real generator and monitor threads), timestamps on the native fixture graph (real repository, with a negative control), and the reason in the real main window's Log.
- **Changed in Apply:** a superseded run hands its reasons to the run that replaces it; a change that counts no row and no file reads "Logseq data changed for …". The design records both.
- **Not changed:** the 100 ms quiet time and the 200 ms check interval, by the lecturer's decision.
- **Limits:**
  - Not tried against a real Logseq graph. Whether Logseq updates a page's `updated-at` when a block on it is edited remains unchecked; the reason line now shows any remaining trigger.
  - An edit within the fraction of a second between the start's generation reading Logseq and the first check is only picked up with the next edit.
  - The first full run of `npm test` failed once in `test_open_all_survives_a_refresh_and_the_flat_view_hides_the_buttons` (change `remember-list-grouping`): the remembered groups were empty after a refresh. It did not recur in 12 repeated runs, 9 of them under CPU load, nor in the final full run. The cause is unknown; the test now checks the Lab group directly instead of relying on `all()` over the rows, so a recurrence shows more.
- **Protected paths:** unchanged, 53 of 53 files match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Planning evidence

| Question | Check | Result |
| --- | --- | --- |
| Does turning Auto Generate on run more than once without edits? | Scratch experiment: the real `AutoGenerator` and `PageMonitor` with a probe that always returns the same digest after 0.3 s and an export that takes 1 s, watcher settings 200 ms and 100 ms, five seconds | `['run', 'cancelled', 'run']`: the first dependency check counted as a change and cancelled the first run. |
| Does the dependency digest include timestamps? | `DependencyProbe._capture`; row fields of `tests/fixtures/logseq2/native-code-2.0.2.json` | It hashes whole rows of the Publication, its ancestors, referenced rows, property values and the schema. Rows carry `updated-at` and `created-at`. |
| Does any export read those fields? | `grep -rn "updated-at\|created-at" apps/lecturer-app/app` | No match. |
| Does Logseq change a page's `updated-at` when a block on it is edited? | Not checked on a real graph | Unknown; the reason line lets the lecturer see remaining triggers. |
| Quiet time | User decision on 2026-12-11 | Keep 100 ms, as "Schedule automatic updates promptly" requires. |
| Term | `openspec/system-architecture/glossary.md` | No glossary term is touched. |

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.1 Snapshot | `sha256sum` of every file under the protected paths, before the first edit | 53 files in `evidence/protected-snapshot-before.sha256`. |
| 2.1 Tests first | `pytest tests/native/test_watcher.py tests/native/test_publish_page.py -k "timestamps or baseline or turning_on or reason or runs_report"` before the change | 6 failed, 1 passed: the probe had no row hashes, the first check started a run, runs had no reason. |
| 2.1 Timestamps | `test_timestamps_alone_do_not_change_the_dependency_digest` on the native fixture graph (`TargetSnapshotTests`, real `NativeRepository`) | Passes. New `updated-at`, `created-at` and `:block/updated-at` on every row keep the digest and row hashes; a changed title changes the digest and exactly the Publication's row hash. |
| 2.1 Negative control | The same test with `VOLATILE_FIELDS` emptied | Fails: the digest changes. |
| 2.1 Existing probe tests | `test_native_probe_tracks_asset_bytes_sources_profiles_and_invalid_model_fixes`; `test_performance.py` | Pass: asset bytes, source titles, properties and invalid-model fixes still change the digest. |
| 2.2 Baseline and counts | `test_the_first_check_is_a_baseline_and_changes_are_counted`; `test_group_membership_add_remove_reorders_tracked_native_identities` (now on `capture_rows`) | Pass: the first check reports nothing, one changed row gives `(1, False)`, a new row with an asset change `(1, True)`, a newly selected key still counts. |
| 2.2 One run at start | `test_turning_on_without_edits_runs_once`: the planning experiment with the real `AutoGenerator` and `PageMonitor` threads | Passes: `['run']`, no cancelled run, in five seconds. |
| 3.1 Reasons | `test_each_trigger_reports_its_reason`; `test_runs_report_progress_and_outcome_without_tk` | Pass: one block, several blocks with files, files only, a newly selected key, templates and selection each give their text; the first run reports "Auto-generate was turned on". A superseded run hands its reasons to the next run. |
| 3.1 Log | `test_an_automatic_run_names_its_reason_in_the_log` on the real Tk main window | Passes: the reason follows the run's "Auto-generate" heading. |
| 3.1 Affected suites | `pytest tests/native/test_watcher.py tests/native/test_publish_page.py tests/native/test_tray_window.py tests/native/test_performance.py` | 171 passed. |
| 4.1 User guide | `user-doc/README.md`, the Auto-generate sentences in "Preview and troubleshooting"; `docs-check.py --source-only` | The reason line, its examples and that a new edit time alone generates nothing are described; sources verified. |
| 4.2 Repository checks | `npm test`; `npm run test:architecture`; `npm run check`; `npm run docs:check` | Final run: all exit 0. `npm test`: 581 JS tests and 973 app tests passed. Architecture: 141 modules, no new violations. The developer's `state.json` kept its time stamp. An earlier full run had the one failure described in the conclusion. |
| 4.2 OpenSpec | `npx --no-install openspec validate ignore-irrelevant-watch-changes --strict` | Valid. |
| 4.2 Ruff | Findings per changed file against `HEAD` | No file gained findings; the new code is written one statement per line. |
| 4.2 Protected snapshot | `sha256sum -c evidence/protected-snapshot-before.sha256`; `git status` on the protected paths | 53 of 53 unchanged; no files added. |
