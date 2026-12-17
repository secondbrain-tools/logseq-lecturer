# Impact of readable hierarchical output paths

## Reviewed baseline

[Publish generation](../../specs/suite-foundation/spec.md#requirement-publish-generation) defines the stable filesystem build and [ADR-suite-004](../../specs/suite-foundation/architecture/ADR-suite-004.md) separates it from the immutable Generation. The [lifecycle contract](../../../apps/publisher/contracts/drafts/artifact-lifecycle-contract.json) declares the old graph-key, Publication UUID and Generation UUID layout. The [active preview delta](../accelerate-generation-and-preview/specs/suite-foundation/spec.md) adds direct identity lookup and stable live and pinned Preview behavior.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `suite-foundation` | Owns Publishing lifecycle and storage. | Contract delta | Define placement, conflicts, adoption and identity resolution for both output trees. |
| `presentation-selection` | Uses native ancestry for its picker. | Reuse existing native relationships | Keep picker behavior and reuse repository reads for export labels. |
| `interactive-app-components` | Uses leased Generations through Preview. | Compatibility verification | Runtime sessions must resolve the same files after adoption. |
| `suite-distribution` | Ships the CLI and desktop Publisher. | Compatibility verification | Both packaged entry points need the same configuration and layout. |

## Boundary assessment

- **Capture snapshot** reuses the native repository and the accepted graph session. The repository currently has a UUID-and-title page ancestry and a separate title-only outline breadcrumb. Extend the selected-Publication read to return ordered native page and block identities and labels without depending on the picker or scanning all Publications.
- **Publish generation** retains the `NativeProcessor.export` and `OutputLifecycle` entry points. Composition supplies the selected destination, layout settings and captured placement inputs to the filesystem adapters. `CurrentBuildWriter` retains safe incremental installation and receives the shared naming policy. `GenerationPublisher` uses validated location metadata for publication and history lookup and keeps UUID-based job ordering.
- **Follow preview** retains the browser routes and lease model. Route lookup, desktop preflight, detached opening, Artifacts, retention and runtime sessions depend on an owned identity-to-location API. Use it in place of fixed-depth traversal and path construction. Keep browser transport identifiers and slide anchors independent of disk paths.

## Model, architecture, and documentation effects

The owned Current build definition and `Publish generation` requirement need to account for the configured location allocation. Generation and Publication identities retain their meaning. The owned implementation map and the lifecycle contract need updated path and ownership bindings. Preserve published schema compatibility by introducing a versioned location metadata companion separately from existing pointers and manifests. Label and path metadata remain technical representations.

Update the native configuration example, CLI configuration reference and Desktop export settings for the graph-name and hierarchy-depth options. Check saved settings, absent keys, report paths, earlier build reservations, duplicate titles across graphs, and all routes that previously derived paths from UUIDs.

## arc42 impact

Update the Runtime view of Publish generation and Follow preview for the metadata lookup and upgrade handoff. Reuse the deployment and context views. Prepare an accepted-record candidate for metadata-backed location lookup and reconcile the ADR index at integration.

## User documentation impact

| Audience / task | Existing unit | Action |
| --- | --- | --- |
| Author browsing HTML or PDF | `user-doc/README.md`, First export | Show both folder layouts, depth selection and numeric suffixes. Explain stable assigned names and earlier build copies. |
| Operator using CLI or inspecting the artifact store | `apps/publisher/README.md`, Outputs and preview, and `apps/publisher/docs/native-config.example.yaml` | Document settings, ownership metadata, upgrade behavior and finding the current result. Keep Preview guidance with the existing live versus fixed output instructions. |
