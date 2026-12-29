# Apply tasks for responsive editing

## 1. Establish the editor comparison

- [x] 1.1 Recheck the [active overlays](impact.md#reviewed-baseline), snapshot protected sources and record existing dirty work before Apply. Confirm the scanner coverage and add the forbidden dependency fixtures in the [verification strategy](design.md#verification-strategy).
- [x] 1.2 Implement the isolated comparison and negative controls for the [qualification protocol](design.md#qualification-protocol) in the maintained native harness. Separate work counts from timed launches. Keep the earlier native persistence failures and unchanged branch as controls. Check that the harness detects a missing character, wrong UUID and incorrect nesting.
- [x] 1.3 Record the SDK shapes for ordinary edits, Page and Journal rows, expanded Slide field names, both move directions and the native unlinked references view.
- [x] 1.4 Complete the native event matrix for [schema changes from an independent HTTP client](verification.md#native-schema-events-from-another-client). The [native checks](verification.md#native-coverage-and-review) cover references, a schema change outside the installer in the same client, installation after an ordinary page and graph switches. Keep the tests independent of saved measurements.

## 2. Edit lecture without slowing ordinary notes

- [x] 2.1 Test and implement the pure scope decision and graph-bound definition reads. Cover verified absence, cold discovery, external definition changes, failed reads, settings and installation. Reject stale results.
- [x] 2.2 Wire the decision to DB, route and DOM events. Limit model invalidation and style scheduling on ordinary notes. Preserve native defaults and change hints. Check the ordinary edit and second-indent sequences from the [Authoring delta](specs/authoring-ribbons/spec.md) on both graph types.
- [x] 2.3 Update affected models and projected styles inside Lectures. Cover ancestor changes, remote references and obsolete reads with deterministic tests.
- [x] 2.4 Verify moves across Slide boundaries, reused hosts, references, native focus and guarded saves. Measure both Lecture sizes and run the existing long-page regression separately.
- [x] 2.5 Reuse verified initial tagged rows for visible Slides. Reject superseded and incomplete reads, retry after a competing read-only operation and test conservative handling of available Block type controls. Check bounded discovery while scrolling past unmounted hosts.
- [x] 2.6 Complete the native sidebar and simultaneous-view checks after edits and moves.

## 3. Capture snapshot and Follow preview during editing

- [x] 3.1 Add the blocked-scan and continuity cases from the [Publishing delta](specs/suite-foundation/spec.md). Measure background and edit-driven work separately with the installed worker. Attribute every extra pass before changing scheduling.
- [x] 3.2 Retain the existing observation schedule after checking burst coalescing and documenting the evidence. Verify independent discovery of a newly relevant move and the final Presentation and Document.
- [x] 3.3 Exercise cold navigation with the installed worker and the desktop connection check. Verify the visible Preview and both outputs before and after unannounced moves, including persistence after reopening.
- [x] 3.4 Limit repeated automatic starts after confirmed interruptions. Check the deadline, selection, session, file, template and early Presentation boundaries. Compare the installed workers with identical plugin builds. Verify complete text after settled moves in native data, Preview, HTML and PDF.

## 4. Qualify and prepare the handoff

- [x] 4.1 Wire deterministic regression checks into the project wrappers. Check the real plugin build, installed worker, production wiring, architecture and contracts.
- [x] 4.2 Deliver the [mapped descriptive documentation](design.md#publication-and-reconciliation-mapping), check both books, rehearse the native move caution and review complete units, links, warnings and language against the selected overlay.
- [x] 4.3 Compare protected paths with the initial snapshot. Update [verification](verification.md) with the actual commands, revisions, coverage and remaining limitations. Prepare integration.json with pending states and references to the mappings.
- [x] 4.4 Run six matched sets per graph on AC, compare the native controls and installed Auto Generate, repeat cold navigation and investigate large Lecture rendering and superseded updates. Record each limit and exception in the [combined comparison](verification.md#native-editor-qualification).
- [x] 4.5 Rehearse the full editor comparison command on disposable graphs. Check the installed worker, browser, native persistence and both outputs.
- [x] 4.6 Resolve or explain the remaining first-outdent, mixed-note opening and scrolling costs, large Lecture movement costs and native input loss before accepting a latency or persistence claim. Follow up on the [targeted repeat](verification.md#six-matched-sets-on-the-long-mixed-workloads), including the slow transition from Lecture to note and remaining Lecture renderer cost. Verify the desktop Preview procedure under qualifying conditions.
- [x] 4.7 Remove the desktop lock cycle during Preview and Generate. Verify progress delivery while the main thread is busy, completion ordering and the installed desktop workflow.

## Integration handoff outside Apply

Separate authorization covers current-baseline reconciliation, requirement integration, protected companion publication and dependent references. Use the [publication map](design.md#publication-and-reconciliation-mapping), [model assessment](domain-model-changes.md) and [decision assessment](architectural-decisions.md). Reconcile configuration, contracts, implementation bindings, glossary, translations and catalog status before checking closure. Run the configured closure helper before any final archive move. Required unfinished work prevents closure. Acceptance and deployment remain separate.
