# Impact: Actionable publication diagnostics

## Reviewed baseline

- `openspec/specs/suite-foundation/spec.md` defines Capture snapshot and plan output and Publish generation. It has no diagnostic presentation requirement.
- `openspec/specs/suite-foundation/domain-model.md` defines Snapshot, Plan output and Publish generation. It has no Diagnostic, location or Slide numbering concept.
- `openspec/specs/authoring-ribbons/spec.md` owns outline controls. Its requirement *Present meaningful default states without changing resolution* forbids the extension from implying resolved effective provenance. The extension therefore cannot compute rendered, Visibility-dependent slide numbers.
- `openspec/specs/document-heading-numbering/spec.md` owns PDF heading numbers. That numbering is unrelated to Slide references.
- Implementation evidence:
  - `apps/publisher/app/authoring/diagnostics.py` defines `Diagnostic(code, graph_uuid, publication_uuid, node_uuid, field, target, severity, message)`, `DiagnosticReport` and `PreflightError`, whose text concatenates code, target and UUID.
  - `app/authoring/boundary.py:validate_model` collects diagnostics, but `TargetPlanner.plan` raises `NativeDataError` on the first node-level problem, for example `PRESENTATION_SLIDE_REQUIRED` at `planner.py:102`.
  - `app/native_processor.py:_export` converts errors and renderer diagnostics into `Diagnostic` values.
  - `app/ui/ui_calls.py:_generate` appends raw details through `add_note`. `app/gui.py` shows `str(error)` in `tk.messagebox.showerror`.
  - `app/renderer/presentation.py` assigns footer numbers at render time, including generated Contents and Bibliography slides.
  - About 536 `NativeDataError(...)` raise sites exist under `apps/publisher/app`.
  - The packaged `authoring-contract.json` field `ui` entries carry no display labels. Native property titles exist in the captured snapshot schema.
  - `apps/logseq-plugin/src/native-diagnostics.js` already establishes the rule that shareable reports omit titles and values.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `suite-foundation` | Publishing owns Plan output and Publish generation reporting; the foundation owns shared rules | Requirement delta | Adds the Slide reference rule, actionable diagnostics, error collection and source navigation. |
| `authoring-ribbons` | Authoring owns outline controls | Requirement delta | Adds the Slide reference badge and its plugin-local setting. |
| `document-heading-numbering` | Document numbering | Unchanged | Slide references neither replace nor change heading numbers. |
| `presentation-selection`, `interactive-app-components`, `neutral-default-theme`, `slide-context-formatting` | Consumers of planned output | Unchanged | Their outputs are unaffected. Their existing codes receive catalog text or the generic fallback without a change in meaning. |
| `suite-distribution`, `suite-release-ci` | Packaging and release checks | Unchanged | No new runtime resource outside existing packaged paths. Existing `npm test`/`npm run check` gates run the new tests. |

## Boundary assessment

| Process and owner | Entry point and application boundary | Ports and adapters |
| --- | --- | --- |
| Plan output in Publishing | GUI and CLI call `NativeProcessor.export`. `TargetSnapshotBuilder.prepare` calls `validate_model`, which calls `NativeAdapter` and `TargetPlanner`. | No new outbound port. Source locations are derived from the captured Snapshot already passed into the boundary. Change `TargetPlanner` to record recoverable node-level errors. |
| Publish generation in Publishing | `NativeProcessor._export` collects target errors and renderer diagnostics. | Reuse the existing renderer diagnostic shape (`code`, `nodeUuid`, `field`). Locations are attached from the prepared snapshot. The lifecycle failure record keeps codes only. |
| Report problems (desktop and CLI) in Publishing | `app.ui.ui_calls.UiCalls._generate`, `app.gui.PresentationApp`, `app.cli.main`. | Create a Tk problem-list view as a driving adapter. Opening a Logseq link and the clipboard are environment effects behind an injected callable. |
| Edit publication in Authoring | `outline-controls.js` renders per-host controls. `main.js` composes settings. | Reuse the existing Logseq SDK gateway reads of ordered children and types. No graph writes. Add a pure numbering module. |

## Model, contract and language effects

- New shared-language terms: Diagnostic, Source location and Slide reference. Definitions are in `domain-model-changes.md`.
- A new pair of shared vector files is needed for the Slide reference rule. Publishing owns the draft beside the existing output contracts (`apps/publisher/contracts/drafts/`) with its packaged copy. The plugin test suite reads the draft file at test time only.
- `Diagnostic` gains optional structured fields. Its serialized form in `DiagnosticReport.to_dict` gains keys. The lifecycle failure record (`generation-job` diagnostics) keeps `code` and `message` only. Consumers of `to_dict` must be checked during Apply.
- No authoring field, native identity or configuration key changes. A new plugin-local display setting is not a graph field.

## arc42 impact

- The building-block and runtime views remain valid.
- The implementation map gains bindings for diagnostic presentation and Slide reference numbering, prepared as a companion for integration.
- The glossary gains three entries that link to the unpublished model sections and is therefore staged for integration.
- The ADR index gains the proposed record after integration.

## User documentation impact

| Audience and task | Existing unit and gap | Action |
| --- | --- | --- |
| Authors exporting a Publication | `user-doc/README.md` § Preview and troubleshooting explains rendering failures but not how to read a problem or locate its source. | Add a coherent subsection *Read and resolve export problems* in the same page covering the problem list, Source location, Slide references, Open in Logseq and the two copy actions. Keep the existing paragraph and navigation. |
| Authors editing a Publication | `user-doc/README.md` § Edit publication settings has no mention of Slide references. | Add one paragraph on the badge, its numbering rule, the difference from footer numbers, and the setting to hide it. |
| Maintainers and support | No support-report guidance exists. | Cover "Copy for support" in the same troubleshooting subsection. No separate page is needed. |
