# Proposed Publish generation binding

Publishing still owns Publish generation. Amend **Boundaries and composition** of the suite foundation implementation map with these bindings.

| Responsibility | Binding |
| --- | --- |
| Drive export | Desktop `app.ui.ui_calls.UiCalls` resolves the selected Output Directory. `app.cli.main` resolves `--output-dir`, YAML and the store fallback. Watch-triggered exports enter through the same desktop path. |
| Publish generation | `app.native_processor.NativeProcessor` binds `OutputLifecycle`, `GenerationPublisher` and the optional `CurrentBuildWriter`. `OutputLifecycle.publish` uses the injected publisher's staging and reconciliation API. |
| Commit generation and update current build | `GenerationStage.commit` validates both staged and finalized closures and publishes the same pointer. `app.artifacts.current_build.CurrentBuildWriter` prepares and installs changed files under publication and destination locks. New readable folder names are allocated and persisted from the native graph label and manifest title under the destination naming lock. New readable reservations also bind separate output state, allowing old ID-based builds to remain intact. The writer maps the public PDF entrypoint to a safe form of the manifest display title and uses the configured title length passed by NativeProcessor. A metadata-only retry enters through `GenerationPublisher.reconcile_build`. The writer persists owned paths and a pending state independently from the generation manifest. |
| Materialize compiler inputs | `TemplateMaterializer.materialize_compile_inputs` uses verified cache objects as private, regular workspace files. The same Typst worker consumes hard links or copies. |
| Follow preview | The preview service continues to read the committed generation pointer and the associated verified resources. |

The current-build module is a filesystem adapter. Neither the domain nor the lifecycle imports it. The architecture test injects a forbidden import through the actual module resolver. Real filesystem tests verify repair and ownership, and the export tests compile through the existing Typst worker. See [verification](../verification.md) for actual checks and limits.
