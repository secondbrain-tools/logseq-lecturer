# Design for direct exports with optional Generation history

## Approach and decisions

### Mode selection and completed output

Read `export.keep-generations` as a boolean in the shared configuration, with false as the default. Expose **Keep generation history** in the export settings. Validate the value before allocating or changing output, and use the same setting for CLI, desktop and watcher execution.

Select the publication adapter in `NativeProcessor`. Use the readable Current build reservation in both modes. Keep the existing Generation publisher for history mode. The direct adapter writes no Generation manifest, stages no permanent Generation directory and acquires no retained-history lease. It records an owned Current build manifest with target freshness, file digests, entrypoints, native Publication identity and a current revision. Use the existing job ordering, session validation and cancellation fences. Define one common Publication lock scope across direct and history writers before issuing an install or switching the live source. Keep per-output-root direct ownership and support explicit artifact-root overrides for retained history.

### Stage and install directly

Reuse the compile workspace for Typst and the existing composition and media caching. In direct mode, produce accepted files in a temporary stage on the destination filesystem. Export the complete requested set before installation begins. Use `CurrentBuildWriter`'s filename mapping, ownership proofs, unchanged-file comparisons and incremental replacement. Move changed staged files directly into the stable build and leave verified matching files in place. Retain accessible unrequested files in place. Preserve newly staged bytes until validation and abort cleanly on compilation or validation failure.

Extend the existing recoverable install procedure for direct mode. Before replacing files, persist a journal of touched owned paths, previous metadata and rollback files. Reuse hard links to regular previous files when the destination filesystem supports them safely. Use verified copies where required. During installation use the same Publication lock for current-view selection and file acquisition, so Preview does not see partially installed resources. Atomically replace Current build metadata after verified installation and cleanup. Publish the completion event only after the new result is authoritative. On startup or retry recover an unfinished install before treating its build as current. An interrupted or damaged rollback remains a reported incomplete state. Independent filesystem readers can observe per-file installation, as with the existing Current build. Each PDF is replaced as one complete file.

For an unchanged direct request validate the applicable destination closure without generating a new revision. If requested files are absent and no verified copy is reusable, render that requested target. For a required retained unrequested target with incomplete files, reuse a known verified source or stop before making the candidate current.

### Live source, compatibility and sessions

Keep the live path and numbered slide fragments. Use the validated Current build state scoped to the output root, artifact store and Publication to identify a completed direct revision. A completed state without a direct receipt uses the history pointer. Preserve a verified legacy lookup for stores that predate mode records. Prepare the mode change under the Publication lock, complete the target adapter's installation, then atomically replace the build state. A pending switch keeps the previously published live result authoritative. On direct adoption accept matching current files through validated ownership and digests. On history adoption import available retained targets from the verified direct build into the versioned closure as needed. Keep older retained Generations at their existing paths and continue resolving pinned routes through the history adapter. Mode switches authorize no retention cleanup.

The live delivery adapter consults the completed-output reader on open and after a notification or reconnect. Use the direct revision and validated resource digests for a mode-aware resource route. Open and verify current file descriptors under the publication coordination boundary before streaming, so a concurrent file replacement cannot change the selected bytes. Bounded browser authorizations remember previous revision file digests without retaining old content. If an old request would receive different bytes, return an unavailable response and let the live shell recover through the current manifest. Retain browser caching for verified unchanged resources. Reuse the existing Slide and fragment navigation.

The current browser session bootstrap expects a UUID-shaped value under `generationId`. In direct mode bind an opaque delivery token to the completed Presentation and its captured runtime specification. Use that token solely in the existing browser-facing field for compatibility. Runtime configuration and renewals validate it against the current direct Presentation and respect the existing ownership and authorization checks. Revoke superseded direct runtime sessions when their Presentation changes. Generation storage, pin routes and CLI reports never treat the token as a Generation ID. A carried Presentation can keep its usable token and resources across an unrelated PDF update. When importing a direct Presentation into history, record its delivery token as a validated composition input and bind the carried closure to the importing Generation for retention.

### Reporting

Preserve the versioned CLI record and add a mode discriminator. Direct results expose `outputMode: direct`, the build revision and the assigned build directory and entrypoints. Use `generationId: null` for direct reports. Report the installed Current build directory in the top-level `directory` in direct mode and preserve the history-mode meaning. Document the YAML option for automation that needs a Generation UUID.

## Hexagonal realization

| Process and owner | Entry point and application policy | Concrete adapters and binding |
| --- | --- | --- |
| Publish direct output / Publishing | `app.ui.ui_calls.UiCalls`, the automatic worker and `app.cli.main` drive `app.native_processor.NativeProcessor.export`. `app.artifacts.lifecycle.OutputLifecycle` retains shared render, carry and withdrawal decisions. | Add a direct publishing adapter under `app.artifacts`, bound at `NativeProcessor` through the lifecycle-facing interface. It uses `app.artifacts.current_build.CurrentBuildWriter` for destination resolution and installation. The compiler stays in the existing composition. |
| Publish generation / Publishing | Reuse the existing lifecycle-facing publisher boundary when history is enabled. | Keep `GenerationPublisher`, immutable dependency verification, readable artifact locations and collection. Reconcile switching through the published-output record. |
| Follow preview / Publishing | Desktop Preview, Artifacts and detached preview drive the current reader; pinned views select the history reader. | Adapt `app.presentation.opening`, `NativePreviewService`, `server_process`, `app.artifacts.models.ArtifactStore` and `RuntimeSessionService` to resolve the mode and verify its available output. Preserve loopback trust and session authorization. |

Keep modules providing filesystem and HTTP access on the driven side. Use the lifecycle interface and an owned completed-output reader instead of importing either concrete mode into policy modules. Preserve existing adapter exceptions only where still needed. The executable dependency graph must reject a concrete direct-publisher import in lifecycle code.

## Delivery slices and risks

1. Bind the mode and complete the direct HTML/PDF export through the stable build while retaining the existing history branch. Test failure and retry behavior before Preview wiring.
2. Connect live and pinned readers to the current mode, verify session isolation and switching, and run browser checks for changed and carried resources.
3. Exercise installed CLI and desktop with an isolated native graph. Compare direct and history timing and bytes copied for identical exports. Document actual results and the default change.

## Publication and reconciliation mapping

| Basis | Action | Maintained target | Check |
| --- | --- | --- | --- |
| [Publication modes companion](companions/publication-modes.md) | Publish the mode and Current build receipt additions | `apps/publisher/contracts/drafts/artifact-lifecycle-contract.json` and any versioned location companion from the readable paths overlay | Verify prior pointer schemas, current report compatibility and recovery. |
| Model, owned runtime binding and decision drafts | Publish approved definitions, mode adapters and decision after review | `openspec/specs/suite-foundation/domain-model.md`, `architecture/implementation-map.md` and targets in [architectural-decisions.md](architectural-decisions.md) | Check scope, links and actual production composition. |
| Active readable paths and Preview changes | Reconcile their Generation-specific wording with the selected mode | `openspec/specs/suite-foundation/spec.md`, Allocate readable output locations and Follow preview at integration | Preserve stable names, numbered links and pin retention. |
| Configuration and CLI reports | Add default option and mode-aware reporting to existing references | `apps/publisher/docs/native-config.example.yaml`, `apps/publisher/README.md`, Headless export and Outputs and preview | Check actual values, output paths and errors through an installed command. |

## Verification strategy

| Check | Test level and concrete evidence | Scope |
| --- | --- | --- |
| V1 Direct publication and rollback | Extend `test_ui_pipeline.py`, `test_current_build.py` and `test_output_lifecycle.py` with direct success, real Typst failure, partial target carry, file replacement, corrupted or missing output, interrupted install and process restart. Race jobs with both mode selections. | Verify bytes, ownership, previous publication and absence of retained Generation files in direct mode. |
| V2 Live and pinned Preview | Extend real HTTP tests in `test_preview.py` and browser coverage in `preview-status.spec.mjs` for direct first open, changed resources, the former content address after commit, a carried Presentation, live source switching, positions and pinned history. Exercise runtime sessions and detached opening. | Require valid closure, real rendered content and scoped session data. |
| V3 Installed composition and cost | Use the isolated native host with installed GUI and CLI. Exercise direct HTML, PDF, history opt-in and reporting. Measure elapsed phases and bytes written for cold, warm unchanged and text-only changes in both modes. | Report the environment and limits of the comparison. |
| V4 Dependency and documentation gates | Run project, contract, migration, test and strict OpenSpec checks. Extend the production architecture negative control for the direct adapter. Build configured books and run source and rendered anchor checks. | Verify real procedure, boundary and rendering evidence independently. |

## arc42 views

Update `openspec/system-architecture/runtime.md` with direct installation, completion and live reader flow and the unchanged history option. Link the owned implementation map. Stage links to the decision for integration.

## User documentation plan

| Audience and need | Inspected basis | Action and maintained target | Checks |
| --- | --- | --- | --- |
| Author exporting or previewing a Publication | `user-doc/README.md`, First export and Preview and troubleshooting | Explain direct mode, save the history option with settings, and describe existing pins and failed installation recovery. | Execute first Preview and changed Generate in both modes. Review the existing sections as one reader workflow. |
| CLI operator moving to direct output | `apps/publisher/README.md`, Headless export and Outputs and preview, and native YAML example | Show the optional setting and fields for each mode, including the setting needed for generation-based automation. | Exercise the documented flags and YAML in both modes, check output files and link integrity. |
