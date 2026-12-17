# Apply tasks for faster Preview startup and output validation

## 1. Establish comparable Preview and export measurements

- [x] 1.1 Record the starting revision and existing work. Snapshot the protected specs, maintained models, decision records and catalog, including already-dirty content and generated writes.
- [x] 1.2 Adapt the existing V5 drivers to use the production output mode and stable destination, then measure comparable Direct Output and Generation History baselines. Reject edit samples unless the rendered revision includes the expected edit. Record the phases and byte counts in the design's Benchmarks row.

## 2. Open the completed Presentation

- [x] 2.1 Update desktop and detached opening and the loopback service to check the selected completion metadata and HTML entrypoint. Cover a genuinely ungenerated Presentation and a damaged completed entrypoint through the normal desktop action.
- [x] 2.2 Verify resource delivery on demand and show that the unused model is not read during opening. Use the actual HTTP and filesystem cases in the design's Open and request exact bytes row.

## 3. Reuse verified file versions during publication

- [x] 3.1 Bind bounded verification evidence at the existing Publishing composition boundary. Reuse the evidence across direct validation, staging and Current build reconciliation. Verify repeated unchanged requests and a heavy edit through the normal export entry points and preserve proof isolation.
- [x] 3.2 Run the repair and failure cases in the design's Reuse and repair row, including restored mtime, missing and retained outputs, concurrent updates, cancellation, rollback, and real Typst. Keep required commits and repair behavior intact in both output modes.

## 4. Reduce browser startup work

- [x] 4.1 Trace the small and unused-model fixtures to localize time before the requested Slide is usable. Implement the supported change indicated by the trace. Verify numbered and legacy links, the requested fragment and required media, standalone HTML, and the App Component lifecycle using the design's Browser semantics row.
- [x] 4.2 Compare the corrected baseline and candidate using the same workloads and timing boundaries. Record gains, uncertainty and remaining budget gaps. Supply evidence for the original change's [Task 4.2](../../accelerate-generation-and-preview/tasks.md), including the outstanding installed-host and watcher legs or their exact limitations.

## 5. Document and verify

- [x] 5.1 Deliver the mapped Publisher README update and review the user guide procedure as a whole. Prepare the Runtime and owned implementation-map changes for authorized publication. Verify safe recovery instructions, source and rendered links, and the configured book builds according to the design.
- [x] 5.2 Run the design's executable boundary checks and negative controls and the project, contract, migration and strict OpenSpec checks. Compare protected snapshots, record actual results in `verification.md` and prepare `integration.json` with pending publication states.

## Integration handoff

The [design mapping](design.md#publication-and-reconciliation-mapping) assigns requirement merge, implementation-map and Runtime publication, and supporting reference review. Reconcile the active Faster generation and preview overlay during separately authorized integration, preserve each unique obligation and keep its qualification disposition current. Review actual requirement and companion publication, run `python3 openspec/schemas/ddd+arc42+user-doc/helpers/closure.py --root . check --change optimize-preview-start-and-output-validation` against the finalized receipt, and resolve outstanding requirements before archive. Deployment requires separate authorization.
