# Auto Generate template and selection updates

## Approach and boundaries

Paths below are relative to `apps/lecturer-app/app`. Publishing retains the [existing bindings](../../specs/suite-foundation/architecture/implementation-map.md).

### Capture snapshot

`watcher/template_monitor.py` supplies the revision to `NativeProcessor`. With incomplete coverage, `TemplateMaterializer` in `template_architecture/materializer.py` must rely on the observed file version. Admit a source to the per-file cache only if the observation starts outside the write margin defined by `application/file_version.py`. Use the same rule for streamed App resources. A later lookup cannot make an earlier observation reliable. Preserve the final identity check, immutable object verification, strict reads and reuse under a stable, fully covered revision.

### Select presentations and Auto Generate

`watcher/auto_generator.py` serializes calls to `UiCalls.generate_automatic` in `ui/ui_calls.py`. For an empty selection, release the previous claims on that worker before returning the existing validation failure. Keep the session available for a later selection. Avoid passing an empty group filter to `NativeSelection.publications`, where it would mean every Lecture. Preserve the conflict and rollback handling of `AutomaticClaims.select` in `artifacts/locations.py`. Never release locks from the UI thread during cancellation.

The desktop composition binds the adapters. Only the materializer needs a new inward dependency on the shared application policy. The worker gains no dependency on storage or Tk.

## Verification strategy

Use native tests in `test_materialization.py`, `test_app_components.py` and `test_ui_pipeline.py` with real files and locks, controlled timestamps and isolated output roots. Exercise watcher and automatic publication regressions, inspect the composition paths, and run the project's module graph and negative controls. Check the change through strict OpenSpec validation.

## Publication and reconciliation

| Reader and basis | Action and target | Check |
| --- | --- | --- |
| Publishing maintainers need the two guarantees in the [delta](specs/suite-foundation/spec.md). | During integration, merge both modified requirements into `openspec/specs/suite-foundation/spec.md`. | Preserve the prior scenarios and check catalog coverage and anchors. |
| Maintainers follow the implementation map and `openspec/system-architecture/runtime.md` under Automatic updates. | Reuse both. The existing lock lifecycle and capture wiring still apply. | Inspect the bindings and compare the change with the runtime view, quality requirements and glossary. |
| Authors follow `user-doc/present.md` under Follow changes in Preview. | Reuse this unit. It already describes template changes, conflict handling and switching windows. | Review the whole procedure, tray link and navigation. Run source checks. No change to a reader action, book output or link requires a new rendering. |

The model and decision assessments identify no companion publication. Existing names, settings, API references and glossary links remain valid.
