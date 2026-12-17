# Tasks: Treat proof logs as development output

## 1. Boundary checks

- [x] 1.1 Snapshot the protected paths (`openspec/specs/**`, the domain model, the glossary, ADR records, `openspec/catalog.json`) and record the base revision. List the tracked proof logs that the proposal names and the readers that the design names.

## 2. Working slices

- [x] 2.1 Redirect the writers of proof logs: add `scripts/migration/proof_logs.py` and `proofLogPath` in `tests/e2e/host.mjs`, change `proof_templates.py`, `qualify_native_inputs.py` and the production specs that write below `docs/migration/evidence`, and make `scripts/release.py native` collect from `output/proof-logs/`. Add the path and collection tests from the design's verification strategy.
- [x] 2.2 Seal receipts without logs: change `vendor_qualifications.py` so that it writes no `sourceEvidence`, deletes superseded receipts and reads its default reports from `output/proof-logs/qualification/`. Test it as the design describes.
- [x] 2.3 Accept removed prefixes in `scripts/migration_check.py` and add `scripts/tests/test_migration_check.py` with its negative controls.
- [x] 2.4 Classify the 42 migration scripts that name `docs/migration/evidence` as the design describes. Remove the scripts that only replay closed tasks, and their production specs if nothing else uses them; redirect the kept ones. Record the classification in `verification.md`.
- [x] 2.5 Delete the tracked proof logs named in the proposal, keep the frozen contract baseline and add the README of `apps/lecturer-app/docs/migration/evidence/`. Declare the removed prefixes in `docs/migration/destination-changes.json` and drop the entries below them. Run the dry-run check of the design on the final tree.

## 3. Documentation and evidence

- [x] 3.1 Update the developer documentation mapped in the design (`apps/lecturer-app/README.md`, `tests/e2e/README.md`, `tests/fixtures/logseq2/README.md`, `docs/design-authoring-tasks.md`). Review the whole affected sections and search current documentation for links to the deleted folders. Build and check the configured books.
- [x] 3.2 Prepare `companions/implementation-map.md` as mapped in the design. Run `npm run check`, `npm run migration:check`, `npm test`, `npm run test:architecture`, `openspec validate --all --strict` and the Slide reference gate on the commit range. Compare the protected snapshots. Record the actual commands, results and limitations in `verification.md` and prepare `integration.json` with pending states.

## Integration handoff - not executed by Apply

Under separate authorization, merge the `suite-foundation` delta, publish ADR-suite-012 with its index entries (`architectural-decisions.md`), apply `companions/implementation-map.md`, and reconcile the catalog as mapped in the design. Check that no current spec, map or ADR still requires keeping proof logs. Record the checks and the final snapshots in `integration.json`, follow the installed archive guidance, and run the closure helper before the archive move.
