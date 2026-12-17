# Apply tasks for stabilizing ribbon text saves

Use the [design verification strategy](design.md#verification-strategy) for checks and the [publication mapping](design.md#publication-and-reconciliation-mapping) for maintained destinations.

## 1. Verify and preserve the working baseline

- [x] 1.1 For Edit publication, snapshot protected paths and record existing staged and unstaged changes. Reproduce overlapping ribbon edits where possible in the disposable Logseq harness. Capture which surface, event order and failure occur, and record any difference from the reported behavior.

## 2. Deliver ordered saves in Edit publication

- [x] 2.1 Test and implement Authoring's shared ribbon save boundary. Wire explicit commits through both surfaces and confirm that rapid requests reach the guarded application operation in order, without losing intervening drafts or replacing the current focus target. Test the source dependency rule with its negative controls and build the real plugin for the compiled gate.
- [x] 2.2 Add focus-departure commits in the outline and inspector. Verify that a changed text field saves on Tab and pointer departure, and that legacy commit controls, reverted edits, navigation and preview staging follow the ribbon delta. Run the compiled fixtures through both driving adapters.
- [x] 2.3 Deliver draft recovery at the Authoring boundary. Verify conflict detection, continued editing, target invalidation, discard, partial failures and uncertain write outcomes. Extend and run the real Logseq ribbon/contextual checks against the built plugin, including current native value review and verified read-back.

## 3. Deliver documentation and record evidence

- [x] 3.1 Update the mapped user-guide sections and arc42 Runtime and Building Blocks pages. Review the affected units, exercise the mapped procedures in the disposable graph, and run source, link and rendered-output checks.
- [x] 3.2 Prepare the change-local implementation-map companion and pending closure receipt. Run the design's suite checks, compare protected paths against their snapshots and record actual results, revisions and limitations in `verification.md`.

## Integration handoff

After separate authorization, merge the two requirement deltas against the current baseline and explicitly publish the implementation-map companion. Reconcile the mapped sections, links, navigation and catalog references. Check for stale commit-timing descriptions and validate the coverage identified in the design and model/ADR assessments. Record reviewed results and new snapshots in `integration.json` and run the selected schema's `helpers/closure.py` check before the final archive move. Required unfinished publication blocks closure.
