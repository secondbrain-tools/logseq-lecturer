# Impact: show-generation-progress

## Reviewed baseline

- Revision `a972c97` on branch `refine-content-ribbons`.
- `openspec/specs/suite-distribution/spec.md` and the unsynced deltas of `resolve-main-window-critique` ("Report the outcome of a desktop generation", "Report automatic generations") and `add-tray-icon`.
- Code:
  - `apps/lecturer-app/app/native_processor.py`: `export`, `_export` and `_build`, whose `timed_step` labels name the steps;
  - `app/performance.py`: `timed_step`, `report_progress` and `export_progress`;
  - `app/ui/ui_calls.py`: `generate`, `generate_incremental`, `generate_for_preview` and `_generate`;
  - `app/gui.py`: `_begin_run`, `_finish_run`, `generate`, `toggle_generate` (the cancel text), `_show_preview_step` and `preview_selected_presentation_window`;
  - `app/ui/publish_page.py`: the progress bar and `step_text`;
  - `app/watcher/auto_generator.py`: its progress callback, which must keep working;
  - `scripts/architecture.py`, the toolkit-free rule `PURE_UI`.
- A recorded run with its step durations: `openspec/changes/archive/2026-11-20-simplify-authoring-ribbons/evidence/history-profile-mixed-runtime.log`.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `suite-distribution` | Owner | Contract delta | Adds "Show the progress of a desktop generation". "Report the outcome of a desktop generation" is unchanged: the Log keeps every message. |
| `suite-foundation` | Owner of generation | Unchanged | The export and its step messages are not changed; the desktop only reads them. |

## Boundary assessment

- **Step model (new, pure).** `app/ui/run_progress.py` maps step messages to steps, sizes each step's share of the bar, computes the bar inside a step and writes the step line. It imports no `tkinter` and joins `PURE_UI`.
- **UI calls.** `UiCalls._generate` keeps its `progress_callback(percent, message)` contract and now passes a step-weighted percent. A new optional keyword `steps` receives one `RunStep` whenever a step begins. The automatic generator does not pass it.
- **Desktop composition.** `app/gui.py` keeps the current step and moves the bar and the step line on a short timer while a run is shown.

No cross-context contract, port of another context or shared kernel changes.

## Model, architecture, and documentation effects

- Domain model, glossary and process definitions: not affected; see `domain-model-changes.md`.
- `openspec/specs/suite-distribution/spec.md`: one added requirement, merged during integration.
- Implementation map: the section "Local design and desktop composition" gains one sentence on the step model. It is published during integration; see `design.md`.

## arc42 impact

No view changes.

## User documentation impact

`user-doc/README.md`: one sentence on what the progress bar and the step line show while Generate runs (design, "User documentation plan").
