# Implementation map companion: Actionable publication diagnostics

Status: prepared in Apply to match the delivered symbols; publish at integration.

Target: `openspec/specs/suite-foundation/architecture/implementation-map.md`.

## Boundaries and composition: row to add

| Process | Owning boundary | Binding |
| --- | --- | --- |
| Report problems | Publishing delivery adapters | `app.authoring.boundary.locate_all` (composing `app.authoring.source_location.SourceLocator` with `NativeAdapter.kind`) and `NativeProcessor._located` attach Source locations. `app.authoring.diagnostic_text.describe` renders English text. `app.ui.problem_list.ProblemList`, composed in `app.gui` with `webbrowser.open`, the Tk clipboard and `UiCalls.logseq_graph_name`, presents the text, and `app.cli` adds `problems` to its JSON. |

## New section: Diagnostics and Slide references

**Publishing**

- Capture snapshot numbers Slides on the full native page outline: `SnapshotAcquirer._slide_references` calls the pure `app.authoring.slide_reference.number_slides` and stores the result in `NativeSnapshot.slide_references`.
- `TargetPlanner.plan` collects node-level `NativeDataError`s outside `FATAL_PLAN_CODES` at each child boundary, omits the failing branch, caps the count at `PLAN_ERROR_LIMIT` per target, and raises `PlanErrors` after the outline build. `validate_model` unpacks these errors and adds `DIAGNOSTICS_TRUNCATED`.
- `boundary.native_diagnostic` translates normalization notices and names the unknown or retired field they concern.
- `diagnostic_text`, `source_location` and `slide_reference` are core: the Python architecture tests reject tkinter, gateway and UI imports into them.

**Authoring**

- `structure-context.js:createFirstSlideResolver` numbers Slides through the pure `src/slide-reference.js`.
- `outline-fields.js` exposes `$slideReference`.
- `outline-controls.js:slideReferenceBadge` renders the badge when the plugin-local `showSlideReferences` setting is enabled.
- The JS architecture scan includes direct, re-export and dynamic-import negative controls for `slide-reference.js`.

**Shared**

- Both test suites execute `contracts/slide-reference-vectors.json`.
