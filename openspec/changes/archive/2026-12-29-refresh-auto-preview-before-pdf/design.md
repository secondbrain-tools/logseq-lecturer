# Design

## Publication and refresh

Resolve the Presentation first when desktop Auto Generate requests both enabled targets. Continue with the Document only when it needs an update. Drive them through the existing Publishing composition so the first successful result goes through normal revision selection and Preview notification before the second export enters the Document compiler. Preserve the existing changed-only check for each phase. Record the Presentation result when it commits so a later Document exception can be reported without misrepresenting the committed result.

The first phase can carry a verified prior Document with explicit freshness or record it as ungenerated. If an existing Document that must be retained cannot be verified or recovered, preserve the current completion guarantees and use the existing combined export as the repair path. Preserve the actual error if repair fails. Failure of the Presentation phase ends that automatic attempt. A newer watcher event cancels outstanding work using the existing debounce and cancellation path.

Two complete publications use the existing storage and delivery model. Keep generation history can retain one Presentation revision and one Document revision for a single edit. The first timing comparison showed that repeating acquisition and planning can delay PDF completion. The jobs share the export clock and reuse prepared inputs where possible. Document preparation can be deferred until the Presentation is available. If Document preparation failed while the Presentation was requested, run required Document preflight under the predecessor check to report its diagnostics. A fresh Document needs no further job.

### Reuse verification during publication

The desktop notifies Preview immediately after a successful result, before refreshing the artifact index. Preview reads the committed revision independently. The index reader and fresh processors for the same output root share the existing bounded file verification records. The existing file version, digest, path and store checks still apply. Selecting a different store creates a new set of records.

Direct Output previously staged retained regular files with hard links. Creating and removing each link changes the installed file's change time, invalidating verification on subsequent reads. After verifying the retained target, Direct Output now prefers a private link to the matching verified immutable cache object. If unavailable, it uses the existing installed file staging path. Installation still produces independent regular files. Generation History retains its existing staging rules.

The Publishing desktop adapter `AutoGenerateUI._show_run_event` appends progress lines to the Log without recalculating action readiness. Status changes and run outcomes still refresh readiness. The artifact reader still verifies actions when invoked.

The watcher comparison uses explicit fixture settings. The [automatic update requirement](../../../specs/suite-foundation/spec.md#requirement-schedule-automatic-updates-promptly) owns the defaults.

## Boundaries and composition

| Process | Boundary and binding |
| --- | --- |
| Schedule automatic updates | `PageMonitor` and `AutoGenerator._run` retain the worker, revision and cancellation semantics. `UiCalls.generate_automatic` supplies the captured target selection and forwards completed phases through the existing commit wakeup. |
| Publish direct output / Publish generation | `NativeProcessor.export` and `OutputLifecycle` retain ownership of target preparation and each publication. Bind the optional expected predecessor when reserving the Document job. Verify the predecessor control identity and host session under the existing Lecture lock, then reserve the next job in the same critical section. Keep manual and CLI reservations compatible. |
| Follow preview | `NativePreviewService` uses commit wakeups and the detached service uses authoritative result checks. The carried Presentation uses existing HTML identity and resource scope. Keep filesystem and HTTP imports out of the application lifecycle. |

The expected predecessor must be the job started by the Presentation phase, including a no-op, rather than a job ID read back from a carried manifest. Test a new manual reservation in the interval before the Document continuation. Use existing job/session checks again at the actual commit boundary.

## Verification and publication mapping

| Basis and audience | Target or check |
| --- | --- |
| Browser author and desktop diagnostics | Review the automatic generation procedure in `user-doc/present.md`. Describe visible ordering, the retained PDF and the Document failure path. Exercise the procedure against the real loopback service. |
| Maintainers tracing the application and adapters | Update `openspec/system-architecture/runtime.md` and publish the [binding](companions/implementation-map.md) in `openspec/specs/suite-foundation/architecture/implementation-map.md`. Review the artifact lifecycle contract and reconcile maintained references during authorized integration. |
| Real publication guarantees | Use the native watcher and UI pipeline entry points with a real output destination. Use the actual Typst path with a controlled barrier, and count browser navigations and verify PDF bytes, the visible Slide and retained fragment. Cover both modes, disabled targets, a reused target, unavailable retained output, PDF failure, a newer edit and a concurrent manual export. |
| Performance and architecture | Compare first updated browser paint and final PDF completion against combined Auto Generate using the same two-target edit. Keep a distinct result for the default installed-host workload when available. Run source architecture checks and negative controls, frozen contracts, project and migration checks, strict OpenSpec validation, and source and rendered checks for both configured books. |
