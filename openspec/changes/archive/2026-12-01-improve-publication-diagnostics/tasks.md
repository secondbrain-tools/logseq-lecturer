# Tasks: Actionable publication diagnostics

## 1. Slide reference rule

- [x] 1.1 Snapshot protected paths and existing dirty work, including the concurrent `publish-stable-build-artifacts` edits. Create the shared vectors at `contracts/slide-reference-vectors.json`, which both test suites execute (see design).
- [x] 1.2 Implement `slide_reference.py` and `slide-reference.js` test-first against the vectors. Add both pure modules to the architecture scan with their negative controls.

## 2. Plan output: Source locations and error collection

- [x] 2.1 Extend `Diagnostic` with `location` and `params`, implement `SourceLocator`, and attach locations at the mapped points. Verify the field-title source in the real Snapshot schema and record it. Check every consumer of `DiagnosticReport.to_dict`.
- [x] 2.2 Make `TargetPlanner.plan` collect recoverable node-level errors with branch omission and the 50-error cap. Structural codes keep failing fast. Verify the spec scenario through `NativeProcessor` and confirm that the current build is unchanged. *Verified at the `validate_model` boundary. Commit gating is unchanged and covered by the existing failed-target lifecycle tests; no new end-to-end `NativeProcessor` test (see verification.md).*

## 3. Describe and present diagnostics

- [x] 3.1 Implement `diagnostic_text.py` with the catalog, fallback and support text. Confirm each catalog entry against its raise site, and add the test that rejects uncategorized in-scope codes.
- [x] 3.2 Add `ProblemList` and wire it into `app.gui` in place of the raw message box. Simplify `ui_calls._generate`, and print the described text in the CLI. Run the composition and GUI smoke checks from the design.
- [x] 3.3 Run the Logseq 2.0.2 deep-link spike with a DB graph. Implement the supported link, or the copy fallback with a notice, and record the result. *The link navigates in the running host; OS protocol registration is untested, so the copy is kept (see verification.md).*

## 4. Show Slide references

- [x] 4.1 Render the outline badge with its accessible name and the plugin-local setting. Verify recomputation on reorder without graph writes in the ribbon/outline tests and the isolated Logseq harness. *e2e `specs/slide-reference.spec.mjs`.*

## 5. Documentation and evidence

- [x] 5.1 Deliver both mapped user guide updates using the actual GUI and extension labels. Review the whole affected sections, build the configured books, and run the source and rendered docs checks.
- [x] 5.2 Update the implementation-map companion to the delivered symbols, prepare `integration.json` with pending states, compare the protected snapshots, and record actual results and limitations in `verification.md`. Run `npm run check`, `npm run migration:check`, `npm test` and `npx --no-install openspec validate --all --strict`.

## Integration handoff

Under separate authorization, re-read the current baseline and do the following:

1. Merge both requirement deltas.
2. Publish the model definitions and glossary entries mapped in `domain-model-changes.md`, the implementation-map companion, and ADR-suite-005 with its handbook page and index entry after checking its identity against concurrent records.
3. Add the vectors to the ownership sentence in `contracts/README.md`, and reconcile the catalog.
4. Record semantic and link checks and fresh snapshots in `integration.json`, and run the schema's `helpers/closure.py` before any archive move.
