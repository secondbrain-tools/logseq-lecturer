# Design for faster Preview startup and output validation

## Approach and decisions

### Open the completed Presentation

Resolve the requested Publication through the existing output scope and readable-location mapping. Use the authoritative completion receipt or Generation pointer and existing pending-journal recovery. Separate a genuinely ungenerated Presentation from a disabled target or a declared but damaged entrypoint in the desktop opening result. Reuse the service's authoritative lookup when opening the live shell. Validate the selected HTML entrypoint using the same safe file opening and digest check as resource delivery. The desktop eligibility check needs metadata and status, and the HTTP service checks the entrypoint. Re-resolve the revision at the HTTP boundary so a commit between these steps cannot pair a new entrypoint with old resources. Existing History and pinned lookups retain their authorized revision and leases.

Verify each served file against the advertised dependency using the opened descriptor. Keep the existing rules for superseded direct requests, range requests, runtime session authorization and relative resource addresses. A later resource failure leaves the previously rendered Slide navigable. A pending direct journal continues to require recovery before exposing a completed result. Publish still validates the full requested closure.

### Reuse verification during publication

Use the proved-file-version approach already present in CurrentBuildWriter and Preview resource serving. Share the mechanism at Publishing's filesystem adapters and pass its bounded state explicitly at composition. Compare device, inode, mode, size, nanosecond mtime and ctime from an opened regular descriptor. Bind evidence to its scope and expected digest and size. Check the descriptor before and after the first streamed validation and recheck path authority where a subsequent operation uses a pathname. Fall back to byte validation on a miss, an uncertain filesystem, an unproved metadata change or strict verification. An existing source proof cannot certify bytes in a different installed file.

Use the same evidence when deciding reuse, validating retained dependencies and comparing installed files. Preserve staged closure checks and rollback. For changed-only staging, eliminate redundant digest passes first. If staging still dominates, reuse the existing captured immutable object or stage a verified independent copy through the existing adapter. An installed mutable file must remain independent of immutable cache and retained Generation inodes. Keep mode and ownership checks, safe path rules, publication fencing, journal recovery and required durable writes.

### Make the requested Slide usable sooner

Add browser marks and traces for the shell, iframe response, startup scripts, Reveal ready, selected Slide and fragment, layout and first usable paint. Record required resource timing, off-Slide requests and browser cache transfers. Separate App Component initialization and inference readiness from the display milestone. Select changes from traces. Favor work already identified in the runtime such as limiting initial resize and layout work to the selected Slide, avoiding unused highlighting work before paint and deferring media for other Slides. Qualify numeric and legacy named positions, including a direct link to a later Slide. Prevent layout flashes that would invalidate the first usable paint. Preserve once-per-deck app initialization after Reveal readiness even when its placements are all on later Slides. Keep visibility-driven mounts and cleanup. An alternative that requires changing the owned App Component contract is outside this design.

## Hexagonal realization

| Process and owner | Driving adapter and application boundary | Driven adapter and composition |
| --- | --- | --- |
| Follow preview / Publishing | `app.gui.PresentationApp.preview_selected_presentation_window`, Artifacts and `app.presentation.opening.open_detached_presentation` use the existing opening API. `app.ui.live_server_ui.LiveServerUI.preview_presentation` invokes the service. | `app.presentation.native_preview.NativePreviewService.open_publication`, `_resolved` and `_send_resource` use the mode-aware reader in `app.artifacts.published` and existing authorization and lease APIs. `LiveServerUI` and `app.presentation.server_process` bind the local and detached services. |
| Publish direct output and Publish generation / Publishing | `app.ui.ui_calls.UiCalls` and `app.cli.main` call `app.native_processor.NativeProcessor.export`, which binds `app.artifacts.lifecycle.OutputLifecycle.publish`. | Reuse the existing publisher-facing capabilities at `GenerationPublisher.validate_target` and `retained_source`. Bind filesystem validation through the publisher, `app.artifacts.direct.DirectStage` and `CurrentBuildWriter`. Desktop composition can share bounded state between fresh processor instances for the same scope. A CLI process can start with an empty cache. |
| Follow preview browser and standalone Presentation / Publishing | `app.renderer.runtime` emits the qualified Reveal setup used by the Preview iframe and standalone HTML. | `app/renderer/resources/runtime/native-runtime.js` owns browser startup and calls the existing App Component JavaScript interface. The rendered deck loads only its captured relative dependencies on either delivery path. |

The [maintained implementation map](../../../specs/suite-foundation/architecture/implementation-map.md) owns existing source edges. Application lifecycle decisions continue to use supplied publication operations. Filesystem proof mechanics and HTTP handler state stay in their adapters. Browser resources remain outputs of the renderer and do not become Python application dependencies.

## Delivery slices and risks

1. Correct the existing benchmark drivers and collect a comparable baseline through both modes. Keep the existing large unused-model workload and use a rendered text block for edit samples.
2. Deliver narrower Preview opening through desktop, detached and live link paths.
3. Deliver verified-version reuse through unchanged Generate, real edits and recovery. Trace file reads, copies and durable writes before choosing further staging changes.
4. Trace Preview startup, implement the measured critical-path improvement and compare before and after on the same fixtures.

No stored-data migration is needed. A fresh process or a cache eviction uses the full verification path. The current rollback journal continues to recover interrupted replacements.

## Publication and reconciliation mapping

| Inspected basis | Action or proposed section | Maintained target | Check |
| --- | --- | --- | --- |
| Foundation delta and existing performance overlay | Integrate the two modified requirements and reconcile the earlier overlay's first-Preview and unused-model wording when both changes are integrated. | `openspec/specs/suite-foundation/spec.md`, Publish direct output and Follow direct output in Preview | Preserve existing scenarios and assign each overlapping clause one owning requirement. |
| Existing mode-aware bindings | Record the actual opening and validation bindings as a change-local implementation-map update. | `openspec/specs/suite-foundation/architecture/implementation-map.md`, Boundaries and composition and Current-build publication | Verify actual symbols, source edges and App Component ABI. |
| Runtime and lifecycle contract | Update the Runtime explanation from the production wiring. Review the existing `commit`, `currentBuild` and `publicationMode` clauses as consumers. | `openspec/system-architecture/runtime.md`, Preview paragraphs, and `apps/publisher/contracts/drafts/artifact-lifecycle-contract.json` | Preserve public shapes. Reconcile contract references if affected and run the frozen contract checks. |
| Existing measurement guidance | Keep one qualification owner and verify links to the current plan and conclusion. | `openspec/system-architecture/quality-requirements.md`, interactive Publishing latency | Check the source target and rendered anchor. |
| Strict Suite Default template verification | Qualify the current renderers with the existing template proof and seal its checked cases as an additive runtime receipt. Preserve earlier evidence. | `apps/publisher/app/qualifications/manifest.json` and the new content-addressed neutral-theme receipt | Verify actual HTML and PDF output and the strict receipt in both targets. |

## Verification strategy

| Behavior or risk | Test and observable outcome | Scope |
| --- | --- | --- |
| Open and request exact bytes | Drive `tests/native/test_presentation_opening.py` and `test_preview.py` through Tk composition and loopback delivery. Count server model reads before readiness. Reopen with an unused damaged file, reject its bytes on demand, report a damaged entrypoint and exercise pending-journal recovery, changed-resource races, range and retained pins. | Use actual filesystem and HTTP adapters. Separate check of first Preview still reaches the requested mode and only renders Presentation. |
| Reuse and repair | Extend `test_performance.py`, `test_current_build.py` and `test_output_lifecycle.py`. Count digest-read and copy bytes for warm no-op and text edits. Replace and overwrite files at unchanged size and restored mtime. Exercise missing output, a cold proof cache, strict verification, retained unrequested output, cancellation, rollback and a real Typst failure in a combined request. | Check output bytes, revision and file identity through the production composition in both modes. |
| Browser semantics | Drive the real service and bundled Chromium using `tests/e2e/production-specs/preview-status.spec.mjs`, `app-components.spec.mjs`, and the standalone behavior coverage. Verify requested position and fragment, visible text and assets, app initialization and mount/dispose, no unused model request before a usable Slide, and compatibility with reconnect and existing pinned links. | Record cold cache and warm cache. Keep one scenario for a Slide that actually needs a deferred resource. |
| Benchmarks | Extend `scripts/benchmark_publisher.py` and `scripts/benchmark_preview.mjs` to select the production mode and validate every measured edit. Use the existing [V5 workload](../../accelerate-generation-and-preview/design.md#verification-strategy) for both modes with Direct Output as default and real Typst in the combined case. Record samples, median, p90, errors, phase durations and read, copy, write and transfer counts. Attribute installed-host, watcher and desktop time separately in the Task 4.2 handoff. | Count failures explicitly. Measure DOM content and requested slide/fragment along with readiness and a paint boundary. A fixture result cannot close installed-host acceptance. |
| Source architecture and check coverage | Run `npm run test:architecture` against the real Python module graph. Keep the negative control rejecting concrete publisher or writer imports from the lifecycle and cover the equivalent alias or re-export if a new edge is introduced. Run `npm run check`, `npm run migration:check`, `npm test` and strict OpenSpec validation. | Use production scan membership and installed-wheel coverage via the existing isolated harness. |

## arc42 views

Use the publication map above. The existing Runtime view and implementation map cover the changed collaborations without new handbook navigation.

## User documentation plan

| Audience or need | Inspected basis | Maintained target and action | Check |
| --- | --- | --- | --- |
| Author opens Preview or recovers an unavailable Presentation | Existing Preview instructions and Problems flow | Review Preview and troubleshooting in `user-doc/README.md`. Describe the observed recovery action if a missing entrypoint or later resource changes the procedure. | Run a safe isolated Preview and repair procedure. Review existing links and adjacent Problems guidance as a unit. |
| Developer reproduces the performance measurements | Existing V5 commands and benchmark summary | Update the benchmark section of `apps/publisher/README.md` for actual modes, flags and metrics. | Execute the documented commands. Build both configured books and run the source-only and rendered documentation checks for affected book content. |
