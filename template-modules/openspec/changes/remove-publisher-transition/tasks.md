# Tasks: Remove the Publisher transition features

## 1. Boundary checks

- [x] 1.1 Snapshot the protected paths (`openspec/specs/**`, the domain model, the glossary, ADR records, `openspec/catalog.json`) and record the base revision. Run the name check without the transition allowance and keep its findings as the removal inventory.

## 2. Working slices

- [x] 2.1 Remove Migrate from Publisher from the plugin: Setup notice and section, `src/transition/`, the transition call sites in `src/main.js`, unused methods of the transition block in `src/api.js`, unused CSS, the transition tests, live probes and the fixture. Remove the plugin transition allowances and negative controls from `scripts/architecture-js.mjs`. Rebuild `dist/` and run the plugin checks in the design matrix.
- [ ] 2.2 Remove the Publishing transition features: the snapshot diagnostic and its text, settings adoption in `app.gui` and `app.cli`, the owner-file and lease-root fallbacks, the runtime alias file and the base template alias, the package `app.transition`, and the transition rules in `scripts/architecture.py`. Replace the transition tests with the tests named in the design. Delete the `test:transition` script and CI step. Refresh any runtime input record that the existing checks reject, with its own command.
- [x] 2.3 Remove the transition allowance from `scripts/rename/check_names.py` and its test, the exclusions from `scripts/rename/lecturer_display.py`, and `scripts/rename/identity-map.mjs`. Prove the negative control in `test_check_names.py`. Run the name check to 0 findings.

## 3. Documentation and evidence

- [x] 3.1 Deliver the user documentation plan: delete `user-doc/migrate-from-publisher.md` and its navigation entry, update the install section of `user-doc/README.md`, the alias paragraph of `apps/lecturer-app/README.md`, line 115 of `apps/lecturer-plugin/docs/LIVE-HOST-CHECKLIST.md` and the draft lifecycle contract. Review the whole affected units and build and check the configured books.
- [x] 3.2 Record changed and deleted imported files in `docs/migration/destination-changes.json` and run `npm run migration:check`. Update the Slide reference impact entries in `impact.md` for every covered path the Apply actually changes, and run `scripts/check-slide-reference-impact.py` on the commit range. Compare the protected snapshots. Record the actual commands and results in `verification.md` and prepare `integration.json` with pending states.

## Integration handoff - not executed by Apply

Under separate authorization, merge the three requirement deltas, remove the domain model section and the glossary row (`domain-model-changes.md`, publication mapping), apply `companions/implementation-map.md`, and reconcile the catalog as mapped in the design. Check that no current spec, model, glossary or map entry names Migrate from Publisher, `PUBLISHER_GRAPH_NOT_MIGRATED` or `app.transition`. Record the checks and the final snapshots in `integration.json`, follow the installed archive guidance, and run the closure helper before the archive move.
