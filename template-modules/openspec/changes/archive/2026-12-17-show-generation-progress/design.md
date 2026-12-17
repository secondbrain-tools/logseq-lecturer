# Design: show-generation-progress

## Approach and decisions

- **Read the steps the export already reports.** `NativeProcessor.export` reports each step through `timed_step` as "<label> — started". The window does not need a new signal from the export, only a model that understands these labels.
- **One pure model, a thin window.** `app/ui/run_progress.py` decides the steps, the shares, the bar inside a step and the step line. It is tested without a display. `UiCalls` feeds it; the window shows it.
- **Honest motion.** The bar moves within a step but never claims the step is done, never moves back, and is full only at the end.

## Hexagonal realization

### Step model (pure)

- `STEPS`: the ordered steps of one Publication's export, each with the `timed_step` label that starts it, the interface words, the output it needs, and a weight from the recorded run (`impact.md`):

  | Label (starts the step) | Step line | Needs | Weight |
  | --- | --- | --- | --- |
  | `Read publication settings` | Reading publication settings | – | 12 |
  | `Load exporter information and compiler` | Loading the exporter | – | 20 |
  | `Prepare presentation` | Preparing the slides | slides | 11 |
  | `Prepare document` | Preparing the document | document | 9 |
  | `Build presentation` | Building the slides | slides | 4 |
  | `Build document` | Building the document | document | 2 |
  | `Materialize output files` | Writing the output files | – | 17 |
  | `Compile PDF` | Compiling the PDF | document | 25 |

  `Publish generation` and `Publish direct output` also start "Writing the output files", whichever arrives first.
- `RunProgress(publications, targets)`: keeps the steps whose output is requested and turns their weights into shares of one Publication's part of the bar (`1 / publications` of the whole).
  - `begin(index)`: the Publication with zero-based `index` starts.
  - `report(message) -> RunStep | None`: a message "<label> — started" of a step later than the current one returns the new `RunStep`; any other message returns `None`. Steps that a cached or unchanged export skips are passed over.
  - `finish(index) -> float`: the percent at the end of that Publication.
- `RunStep`: `publication`, `publications`, `number`, `steps`, `label`, `start` and `end` (percent of the whole run).
- `bar(step, seconds_in_step) -> float`: `start + (end - start) * 0.9 * (1 - exp(-seconds / 2.0))`.
- `step_line(step, seconds_of_run) -> str`: "Preparing the slides… · step 3 of 8 · 4 s"; with several Publications it starts with "Publication 2 of 3 · ".
- The module imports no `tkinter` and joins `PURE_UI` in `scripts/architecture.py`.

### UI calls

- `UiCalls.generate`, `generate_incremental` and `generate_for_preview` accept the keyword `steps=None` and hand it to `_generate`.
- `_generate` creates one `RunProgress` for the run's keys and requested outputs. For each Publication it calls `begin`; for every export message it calls `progress_callback(percent, message)` as today, where `percent` is now the start of the current step, and calls `steps(run_step)` when `report` returns a step. After a Publication it reports `finish(index)` as today's completion percent.
- `AutoGenerator` passes no `steps` and is unaffected.

### Desktop composition

- `_begin_run` and the first-Preview generation reset the window's step state.
- `generate` and `preview_selected_presentation_window` pass `steps`, scheduled on the main thread with `after`, to `_show_run_step`, which stores the step and its start time.
- While the progress frame is shown, `_tick_progress` runs every 250 ms: the bar becomes the larger of its current value and `bar(step, seconds)`, and the step line becomes `step_line(step, seconds)` unless the run is being cancelled.
- The existing callbacks still set the bar, but only upwards, and no longer copy raw messages into the step line; the Log gets every message as before.
- `_finish_run` and `_end_opening` stop the timer.

## Delivery slices and risks

| Slice | Content | Risk and mitigation |
| --- | --- | --- |
| 1 | Step model and its tests; architecture rule | – |
| 2 | `UiCalls` steps; contract test with a real export | A renamed `timed_step` label would freeze the bar at a step: the contract test fails instead. |
| 3 | Window timer, step line and cancel text | Timers outliving a run: stopped in `_finish_run`, `_end_opening` and on closing. |
| 4 | User guide sentence | – |

## Publication and reconciliation mapping

| Source | Change | Target | Check |
| --- | --- | --- | --- |
| `openspec/specs/suite-foundation/architecture/implementation-map.md`, "Local design and desktop composition" | Add one sentence: `app/ui/run_progress.py` turns the export's step messages into the main window's progress bar and step line | Same file | Read against the code; link check |

## Verification strategy

| Concern | Test | Real dependency |
| --- | --- | --- |
| Step model | New `test_run_progress.py`: steps per output choice (8 and 5), shares summing to a Publication's part, the scenario's bar and step line, messages that are not step starts, skipped and repeated steps, the bar inside a step (monotonic, below the step's end after any time), several Publications | None needed |
| UI calls | `test_ui_pipeline.py`: `steps` receives the steps in order and the percents never fall, with a fake processor reporting the step messages; without `steps` the callback works as before | Fake processor |
| Contract with the export | `test_performance.py`: a real export of the native test Publication with "Slides + PDF" reports all eight steps in order through `steps` | Real `NativeProcessor`, real Typst |
| Window | New tests in `test_publish_page.py` for every scenario: the step line and bar after a step, the bar moving on the timer and staying below the step's end, the cancel text staying, the bar never falling and full only at the end, raw messages only in the Log | Real Tk main window, fake generation |
| Architecture | `npm run test:architecture`: `run_progress` must not import `tkinter`. Negative control: an injected import fails | Python graph |

## arc42 views

No view changes.

## User documentation plan

| Reader and need | Basis | Action and target | Check |
| --- | --- | --- | --- |
| Lecturer waiting for Generate | The added requirement | `user-doc/README.md`, after "Then click **Generate** (Ctrl+Enter) to export them.": one sentence on the bar and the step line | Read against the code and tests; `docs-check.py --source-only` |
