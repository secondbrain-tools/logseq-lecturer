# Design for readable hierarchical output paths

## Approach and decisions

### Settings and allocation

Use a YAML `output-layout` mapping with boolean `include-graph-name` defaulting to true and integer `hierarchy-depth` defaulting to zero. Set a maximum depth of 128, consistent with the native repository's ancestry bound. Expose both settings next to Output Directory in Publisher. The CLI uses the same YAML keys when given a configuration. Automatic exports use the desktop's resolved settings.

Capture the graph label and nearest requested titled ancestors from the same authorized native graph session as the selected Publication. Capture native UUIDs and titles for ancestor pages and blocks, in outline order, omitting the virtual library root. A block Publication includes its containing page when that page is within the selected depth. Read only the selected ancestry for export. When the depth is zero, skip this additional read. Report missing or cyclic ancestry as a capture failure when it is needed to allocate a location. Already assigned Publications may reuse verified metadata without resolving ancestry again.

Reuse the current slug sanitizer with safe length, reserved-name and case-folded collision handling. Claim each ancestor directory and the Publication directory using its owner identity in validated metadata. Compare actual existing sibling names on the destination. Within the locked parent allocation, inspect the base name and each sequential suffix. Reuse an existing claim for the same owner even when a shorter suffix later becomes free. A private reservation records the chosen relative path so a retry never claims another copy. Never follow symlinks, adopt an unowned occupied path or write into an ancestor owned by another identity. Make reservations durable before installing owned files. Use the same allocation rules for the two roots, whose true assignments may differ when each contains different files.

### Identity lookup and upgrade

The pending [location lookup decision](architectural-decisions.md) records the durable choice. Store graph, Publication and Generation identities in validated local JSON. In the new layout store each new Generation under `generations/generation-N/`, where N is a monotonic number per Publication in that layout. Keep the existing random Generation UUID in the manifest, current pointer and history receipt. Persist the path mapping before exposing a pointer to the Generation. Failed or abandoned sequences may leave a gap. Preserve manifest hashes, staged closure checks, and pinned Generation selection.

Use a store-scoped location registry keyed by Publication identity and a per-Publication Generation map. Cache validated registry data against its file version and update it atomically under a store lock. Resolve preview opens from the selected identity and its validated location. Keep scope checks on every resolved relative path and require matching on-disk ownership records, pointer values and manifests. The Artifacts index is a rebuildable projection of verified locations. An unreadable or contradictory registry must fail closed for publication and retention. Provide read-only recovery inspection of owner records and history receipts. Keep repair separate from ordinary Preview.

Support legacy layouts through a read adapter with exact path and identity validation. Before the first new committed revision of a legacy Publication, the legacy current pointer remains authoritative. Under the Publication and store locks, prepare a new readable location, stage the Generation and write its verified pointer there. Activate the new location by one atomic registry replacement and retain the record resolving the earlier location for pinned history. A crash before activation leaves the legacy pointer authoritative. A retry checks the accepted job sequence and commit receipt before reusing pending work. Later commits in the active new location replace the existing `current.json` atomically. Leases and retained Generation UUIDs resolve either location. Retention considers both layouts and reclaims only verified, expired history and unreferenced objects. Live and pinned URL formats, including numbered slide fragments, retain their routing and selection semantics.

Current builds keep the incremental installation from ADR-suite-004. Adopt a prior readable directory in place only when the requested placement matches it and the earlier reservation and file ownership prove identity. Otherwise allocate the new location and preserve prior build files. A metadata-only retry can install a Current build in its new layout without introducing a redundant Generation. Existing assignments in the new layout are stable. Settings changes apply on the next allocation. Stop older Publisher writers before adopting a store with the new layout, since older executables expect fixed path components. The new reader can use unopened legacy stores.

## Hexagonal realization

| Process and owner | Entry point and application policy | Adapter and composition changes |
| --- | --- | --- |
| Capture snapshot / Publishing | `NativeProcessor.export` and the existing native acquisition boundary request labels and identities for the selected Publication. | Extend `app.logseq.repository.NativeRepository` around `summary` and `_page_ancestry` with the selected outline read. Reuse its session fences and graph boundary. Keep filesystem dependencies out of native capture and keep title-only picker results out of storage ownership. |
| Publish generation / Publishing | `UiCalls.generate`, its watcher entry point, and `app.cli.main` continue through `NativeProcessor.export` and `OutputLifecycle.publish`. Publishing resolves settings and placement inputs before the adapter installs files. | `NativeProcessor` binds the naming and location adapters to `app.artifacts.publisher.GenerationPublisher` and `app.artifacts.current_build.CurrentBuildWriter`. Keep the lifecycle's owned publisher interface. Replace adapter-specific directory construction and share versioned location resolution with the Artifacts and retention adapters. |
| Follow preview / Publishing | Tk Preview, the Artifacts action and detached delivery continue through the existing opening and Preview service entry points. | Replace fixed path composition in `app.presentation.opening` and `app.presentation.native_preview.NativePreviewService`. Bind the same location API in `app.presentation.server_process`. Make `app.presentation.sessions` validate the directory resolved for the requested Generation. Keep URLs, leases and closure serving at the delivery boundary. |

Runtime calls flow outward through the existing acquisition and publication contracts. Source dependencies point inward to native identities and the consumer-owned lifecycle interfaces. Composition selects filesystem layout and metadata adapters. Keep storage imports out of the Publishing planning and lifecycle layers. The production graph must continue to reject concrete location-storage imports from those layers.

## Delivery slices and risks

1. Deliver settings, selected ancestry and the metadata-backed allocator through a complete Current build export. Preserve earlier build directories and retry invariants.
2. Wire Generation location resolution through publication, Artifacts, Preview, sessions, retention and detached startup. Exercise newly created and mixed-layout stores, including failed first activation and reopening after restart.
3. Exercise packaged desktop and CLI with the same settings, document the upgrade and preserve both numbered and legacy Preview links. Prepare companion publication separately.

## Publication and reconciliation mapping

| Basis | Action | Maintained target | Check |
| --- | --- | --- | --- |
| Current build and Generation bindings | Add concrete placement and lookup bindings from this design | `openspec/specs/suite-foundation/architecture/implementation-map.md`, Current-build publication and Follow preview | Check production imports, all path consumers and negative controls. |
| Existing lifecycle contract | Prepare a versioned location companion and point the old root and Current build descriptions at the version mapping | `apps/publisher/contracts/drafts/artifact-lifecycle-contract.json` and the packaged contract manifest for any newly consumed schema | Verify earlier manifests and pointer fixtures, including both layouts. Preserve archived freeze evidence. |
| Model and decision assessments | Publish the approved Current build text and location decision | Targets in [domain-model-changes.md](domain-model-changes.md) and [architectural-decisions.md](architectural-decisions.md) | Check identity meaning, anchors and decision disposition during integration. |
| Configuration and CLI output | Document settings and placement in existing units | `apps/publisher/docs/native-config.example.yaml`, `apps/publisher/README.md`, Outputs and preview | Check actual saved YAML, CLI report paths, absent keys and invalid values. |

## Verification strategy

| Check | Test level and concrete evidence | Scope |
| --- | --- | --- |
| V1 Placement and ownership | Exercise settings defaults and rejection, depth trimming, mixed page and block ancestry, Unicode and filesystem safety. Extend `tests/native/test_current_build.py` with owner reuse, same-name sibling owners, unowned directories, racing exports and interrupted installation. | Check desktop and CLI share settings and earlier user data survives. |
| V2 Store compatibility and commit | Extend `test_generation_publisher.py`, `test_artifact_store.py` and retention tests with a real mixed store, legacy no-op, first successful readable commit, crashes before and after the activation receipt, supersession, lost or tampered metadata and legacy pinned leases. | Check actual pointer, history and bytes. Use independent processes for lock checks. |
| V3 Preview and installed composition | Extend `test_presentation_opening.py`, `test_preview.py` and the production browser test with new and legacy disk locations. Exercise in-process and detached opening, numbered and named legacy links, runtime sessions, restart and history. Run an installed CLI export and desktop flow with the graph folder disabled and depth two. | Check correct Publication resolves without unrelated scans. Installed checks use an isolated native Logseq graph. |
| V4 Dependencies and documentation | Run the actual architecture graph with a negative control importing the concrete location adapter into the application lifecycle. Run project, contract, migration, test and strict OpenSpec checks. Build configured books and run source and rendered anchor checks. | Record architecture, real procedure and rendered checks independently. |

## arc42 views

Add the active-location lookup and legacy cutover to the [Runtime view](../../system-architecture/runtime.md). Keep low-level bindings in the owned implementation map. Reconcile navigation for the new decision after approved publication.

## User documentation plan

| Audience and need | Inspected basis | Action and target | Checks |
| --- | --- | --- | --- |
| Author finding current and retained output | `user-doc/README.md`, First export and Preview and troubleshooting | Add working examples for graph off, depth two, a numeric suffix and an already assigned path. Keep fixed-file and live Preview guidance with their existing actions. | Export using the described UI settings, compare the actual folder tree, open HTML and pinned Preview, and verify existing anchors. |
| CLI operator configuring paths or upgrading a store | Outputs and preview and the native example YAML | Update the existing units mapped above. Explain the prior locations and the behavior of an unchanged Generate. | Run the documented configuration in isolation and check paths, errors and rendered links. |
