# Impact of direct exports with optional Generation history

## Reviewed baseline

[Publish generation](../../specs/suite-foundation/spec.md#requirement-publish-generation), [ADR-suite-004](../../specs/suite-foundation/architecture/ADR-suite-004.md) and the [lifecycle contract](../../../apps/publisher/contracts/drafts/artifact-lifecycle-contract.json) currently make a Generation the source of the Current build. The active [Preview overlay](../accelerate-generation-and-preview/specs/suite-foundation/spec.md) uses the committed Presentation for live and pinned views, and the [readable paths overlay](../readable-hierarchical-output-paths/specs/suite-foundation/spec.md) defines location allocation across both trees. Those overlays are implementation inputs. Their baseline integration remains separate.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `suite-foundation` | Owns Publishing lifecycle and delivery. | Contract delta | Define direct publication as default and retain opt-in Generation history. |
| `interactive-app-components` | Consumes the active Presentation closure and scoped runtime sessions. | Compatibility verification | A direct revision supplies session ownership and verified resources through the existing interface. |
| `suite-distribution` | Packages desktop and CLI entry points. | Compatibility verification | Installed products must share settings, output layout and recovery semantics. |
| `presentation-selection` | Supplies native Publication identity for export and Preview. | Reuse existing | Location and selection do not depend on the mode. |

## Boundary assessment

- **Publish direct output** and **Publish generation** remain Publishing processes. `NativeProcessor.export` and `OutputLifecycle` retain the shared staging decision, target policy and validation. Composition selects a filesystem publisher using the requested mode. `CurrentBuildWriter` supplies stable destination allocation and incremental installation primitives. The versioned adapter retains the immutable store and its leases and retention.
- **Follow preview** retains the existing compact and pinned routes. `NativePreviewService`, desktop opening, the detached process and Artifact actions resolve the selected identity through a mode-aware published-output reader. Direct resources are authorized by verified Current build metadata. Runtime sessions use the published revision and mode internally and keep the existing browser response shape.
- **Capture snapshot** and **Plan output** reuse the existing native acquisition, rendering and compilation contracts in both modes. Keep layout lookup and replacement journaling at the filesystem boundary.

## Model, architecture, and documentation effects

Update the Current build definition and add Publish direct output to the Publishing terminology. Generation identity, immutability and retention retain their existing meaning. Update the implementation map, Output Lifecycle companion and CLI report mapping for successful, failed and incomplete direct exports. A direct revision needs explicit metadata independent of Generation IDs. Keep frozen historical schemas and already-written Generation manifests and pointers readable.

Inspect `app.cli.main`, `UiCalls`, the watcher, `app.presentation.opening`, `NativePreviewService`, `RuntimeSessionService`, Artifact actions and the detached server registry. Inspect production release probes and report consumers for required `generationId` fields and assumption of a mandatory artifact directory. Historical-generation probes must select the history mode explicitly. Source path naming and public PDF names remain governed by the readable paths overlay.

## arc42 impact

Update the Runtime view of publication, recovery and Preview source selection. Prepare a decision extending ADR-suite-004 for direct publication. Reuse deployment, context and building block views. Reconcile navigation after publication of approved records.

## User documentation impact

| Audience and task | Existing unit | Action |
| --- | --- | --- |
| Author generating and opening the latest output | `user-doc/README.md`, First export and Preview and troubleshooting | Explain the default, first-preview behavior, retained pins and the history setting. |
| CLI operator and template author | `apps/publisher/README.md`, Headless export and Outputs and preview, and `apps/publisher/docs/native-config.example.yaml` | Document the setting, report fields, interrupted-installation recovery and explicit use of history for existing automation. |
