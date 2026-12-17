# Impact of faster Preview startup and output validation

## Reviewed baseline

The [suite foundation](../../../specs/suite-foundation/spec.md) owns Publish direct output, Publish generation and Follow direct output in Preview. The [active performance change](../../accelerate-generation-and-preview/design.md) provides the existing delivery implementation and the V5 qualification plan. Its generic Follow preview proposal predates the accepted direct-mode baseline in ADR-suite-010. Both changes apply to the same code. The new delta modifies only maintained requirements with distinct headings. Before integration of the older change, reconcile its first-Preview and unused-model clauses with the more specific direct-mode rule and preserve each unique obligation.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `suite-foundation` | Owns export and live Preview | Contract delta | Define the scope of direct Preview opening and per-resource validation. Require same-version reuse in the warm direct export case with repair on a mismatch. |
| `interactive-app-components` | Owns captured module bytes and browser placement lifecycle | Implementation and qualification | Preserve exact capture, relative imports, visibility, mounting, disposal and fallback when moving startup work. |
| `suite-distribution` | Packages the desktop, detached and CLI composition | Qualification | Exercise the packaged paths through the existing installed harness. |
| `presentation-selection` and `authoring-ribbons` | Supply Publication identity or edits | Unchanged | The selected identity, native writes and automatic update triggers retain their existing meaning. |

## Boundary assessment

- Follow preview stays in Publishing. Tk `App.preview_selected_presentation_window`, Artifacts and detached opening drive `app.presentation.opening` and `NativePreviewService`. Reuse the mode-aware completed-output lookup and Publisher-owned lifecycle and App Component contracts. Change the delivery adapter's startup verification and the generated Reveal bootstrap. Keep loopback, session, resource-set, range and pinned delivery through their existing adapter boundaries.
- Publish direct output and Publish generation remain behind `NativeProcessor.export` and `OutputLifecycle.publish`. Desktop, watcher and CLI keep their bindings. Reuse the existing publication adapter API. `GenerationPublisher`, `DirectStage` and `CurrentBuildWriter` own version checks, staging and durable installation. The same filesystem mechanisms can serve both modes without sharing policy or weakening closure checks.

## Model, architecture, and documentation effects

The process meanings and glossary anchors in suite foundation stay applicable. The lifecycle draft sections `commit` and `currentBuild` and the App Component interface retain their public shapes. Existing output settings and routes remain applicable. The owned implementation map's Boundaries and composition and Current-build publication sections need a proof-cache and startup binding update. Review benchmark commands in the Publisher README and the Preview procedure in the user book together.

## arc42 impact

Update the completed-output and Preview explanation in Runtime through the design map. Quality requirements should continue to refer to the current qualification owner. The existing views and navigation cover this change.

## User documentation impact

| Audience / task | Existing unit | Action |
| --- | --- | --- |
| Author opens an existing Preview or recovers unavailable output | `user-doc/README.md`, Preview and troubleshooting and Read and resolve export problems | Review the entire procedure and its existing links. Explain recovery for an unavailable later resource only if the delivered behavior changes what the author sees or does. |
| Publisher developer reproduces Preview and export timing | `apps/publisher/README.md`, V5 performance workload | Update the existing commands and report semantics when the benchmark harness is corrected. |
