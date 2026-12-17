# Verification: show-generation-progress

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `suite-distribution` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `openspec/specs/suite-foundation/architecture/implementation-map.md`
- `openspec/system-architecture/implementation-map.md`

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply finished on 2026-12-11 on branch `refine-content-ribbons`, on top of `a972c97`; the changes are uncommitted.

- **Delivered:** tasks 1.1 to 5.2. Every scenario of "Show the progress of a desktop generation" is proved by an automated test on the real Tk main window with a controlled clock. The step model is tested without a display, and a real export with slides and PDF proves that it recognises all eight steps.
- **Changed in Apply:** the step line wraps at the status column's width (task 4.1). Three existing tests changed with the behaviour: the step line no longer shows raw messages, and fakes of `UiCalls` accept `steps`.
- **Limits:**
  - The bar and the step line were not looked at in a run against a real Logseq graph. Their behaviour is covered by the tests, and their words and wrapping by the window tests.
  - The step weights come from one recorded run; another graph may spend its time elsewhere.
- **Protected paths:** unchanged, 53 of 53 files match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Planning evidence

| Question | Check | Result |
| --- | --- | --- |
| Why does the bar stand still? | `app/ui/ui_calls.py`, `_generate` | The percent is `index / publications * 100` for every message of a Publication, so one Publication shows 0 % until it completes. The step line shows the latest raw message. |
| Which steps does the export report, and how long do they take? | `timed_step` labels in `app/native_processor.py`; the recorded run in `impact.md` | Reading the settings 1.5 s, loading the exporter 2.5 s, preparing slides 1.4 s and document 1.1 s, building 0.5 s and 0.1 s, writing the files 2.1 s; the PDF compile failed in that run after 1.3 s and is weighted as the longest step. |
| Who else uses the progress callback? | `app/watcher/auto_generator.py` | It takes `(percent, message)` and logs the message; it keeps working with an unchanged contract. |
| Term | `openspec/system-architecture/glossary.md` | No glossary term is touched. |

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.1 Snapshot | `sha256sum` of every file under the protected paths, before the first edit | 53 files in `evidence/protected-snapshot-before.sha256`. |
| 2.1 Tests first | `pytest tests/native/test_run_progress.py`; `python3 -m unittest scripts/tests/test_architecture.py` | Collection error (no `app.ui.run_progress`); the architecture control failed for the new module. |
| 2.1 Step model | Same commands after the change | 15 passed: eight steps for "Slides + PDF" and five for "Slides only" in export order; the shares of one Publication fill its part of the bar for every output choice with one and three Publications; the scenario's bar (between one fifth and one half) and step line "Preparing the slides… · step 3 of 8 · 4 s"; completed, sub-step, problem and `Export` messages are no steps; skipped and repeated steps; `Publish generation` and `Publish direct output` starting "Writing the output files"; a long step rising for ten seconds and staying below its end even after an hour; "Publication 2 of 3 ·". Architecture OK, including the injected `tkinter` import. |
| 3.1 Tests first | `pytest tests/native/test_ui_pipeline.py tests/native/test_performance.py -k "steps or observer or normal_ui_export"` | 3 failed: `generate` and `generate_for_preview` had no `steps` keyword. |
| 3.1 UI calls and contract | Same tests after the change, with `test_run_progress.py` | 50 passed. With a fake processor that reports step messages for two Publications, `steps` gets ten steps in order and the percents never fall and end at 100; without `steps` the callback still gets two arguments; the first-Preview generation reports its five steps. Contract: a real export of the native test Publication with "Slides + PDF", including a Typst compile, reported all eight steps in order. |
| 4.1 Tests first | `pytest tests/native/test_publish_page.py` with the new tests | The six new tests failed (no step line, no timer). Three existing tests changed with the behaviour: the step line before the first step stays "Starting…" instead of showing "Exporting …" (two tests), and the fakes of `generate_incremental` accept `steps` (two tests). |
| 4.1 Main window | Same file after the change; `test_tray_window.py`, `test_ui_pipeline.py`, `test_run_progress.py` | 105 passed in `test_publish_page.py`. Every scenario on the real Tk main window with a controlled clock: the step line "Preparing the slides… · step 3 of 8 · 3 s" with the bar between one fifth and one half and the raw messages only in the Log; forty timer ticks during the compile step rising and staying below its end, the seconds reaching "10 s"; "of 5" for slides only; "Publication 2 of 3 ·" with the bar between one and two thirds during the step; the bar never falling, below 100 until the last message, and the timer stopped after the run; "Cancelling after the current step…" kept while the bar moves; the first Preview starting with "Starting…" and showing its steps. |
| 4.1 Long step lines | `test_a_long_step_line_wraps_instead_of_widening_the_window` | Failed before the step label wrapped; passes after: the label wraps at the status column's width and the Generate button stays inside the window. |
| 5.1 User documentation | Whole-unit review of `user-doc/README.md`; `docs-check.py --source-only` | One passage after "Then click **Generate**": the bar fills step by step, the step line with its example, the several-Publications prefix, the slow movement during a long step, and the Log. It agrees with the Log and status-line paragraphs. Source check passed. Read against the code and tests, not by a manual procedure run. |
| 5.2 Repository checks | `npm test`; `npm run test:architecture`; `npm run check`; `npm run docs:check` | First run: `npm test` failed in `test_first_preview_generates_html_and_reopening_reuses_it`, whose stand-in window lacked `_show_run_step`; the real first-Preview export then failed inside the step observer. The stand-in gained the method, and the test now also asserts the five reported steps; it fails without the window change. Second run of `npm test`: exit 0, 581 JS tests and 955 app tests passed. Architecture: 141 modules, no new violations. `npm run check` and `npm run docs:check`: exit 0. The developer's `state.json` kept its time stamp during both runs. |
| 5.2 OpenSpec | `npx --no-install openspec validate show-generation-progress --strict` | Valid. |
| 5.2 Ruff | Findings per changed file against `HEAD`; the new files | After splitting three new one-line statements, no changed file gained findings; the new module and its test have none. |
| 5.2 Protected snapshot | `sha256sum -c evidence/protected-snapshot-before.sha256`; `git status` on the protected paths | 53 of 53 unchanged; no files added. |
