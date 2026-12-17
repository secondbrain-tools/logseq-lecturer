# Tasks: Simplify the Setup panel

## 1. Foundation and affected boundary checks

- [x] 1.1 Snapshot the protected paths (`openspec/specs/**`, `openspec/system-architecture/**`, `openspec/catalog.json`) before Apply and compare them afterwards. The earlier uncommitted edits in `src/main.js` and `src/outline-controls.js` were committed in `60b61ed` before Apply started.
- [x] 1.2 Add `apps/logseq-plugin/src/setup-status.js` to the pure presentation set in `scripts/architecture-js.mjs`, with the direct, re-export, dynamic-import and store-import negative controls listed in [design.md](design.md#verification-strategy). Prove that the controls fail when the classification is removed.

## 2. Working slices

- [x] 2.1 Show the Setup status, derivation: `tests/setup-status.test.js` first, then `deriveSetupStatus`, `schemaFingerprint`, `summarizePlan` and `optionsDiffer`. Record `schemaFingerprint` in the installed checkpoint and after a successful `verify()` in `src/installer.js`. Return structured conflict and note details from `plan()`. Extend `tests/installer.test.js`, including the database-deadline cases.
- [x] 2.2 Show the Setup status, view: render the status card from `main.js` on open and on graph change, with primary and secondary actions, the failed-check repair route and a zero-query check in `tests/setup-ui-smoke.mjs`.
- [x] 2.3 Confirm Install / update from a reviewed preview: review panel with concise summary, conflicts, nothing-to-change, cancel, invalidation on option, graph or operation change, waiting and failed-review states, confirmation with the backup reminder, and the stopped status. Update the smokes that clicked `preview-install`/`install` without removing their assertions. Pages that load archived bundles keep `#install`.
- [x] 2.4 Keep options and maintenance secondary: Options and Maintenance details, the options-changed indicator, destructive styling of removal, the legacy notice from `migrationPreview`, and reduced Setup copy.
- [x] 2.5 Organize the Publisher panel by author task: tabs Setup, Start values, Appearance and Help; tag catalogue and Diagnostics entry in Help; version and Diagnostics in the footer; contextual Selected node tab. Rewrite the `SETTINGS` descriptions. Smokes that clicked the removed tabs use the `publisher-inspect` command or the footer entry.
- [x] 2.6 Reduce main-thread blocking during Install schema (added after the user reported database timeouts): coalesce operation-report rendering with `coalesce()` in `src/report.js`. Add a unit test and the long-task bound in `tests/setup-ui-smoke.mjs`, and add that smoke to the required `scripts/ribbon-smoke.mjs` gate.
- [x] 2.7 Rename the tag prefix: move the prefix input to Maintenance with the current prefix, input validation, Review rename, the renamed-tags example and Rename now. Add Options → Review and apply. Extend `tests/setup-status.test.js` and `tests/setup-ui-smoke.mjs`, and update the Python smokes that fill `#prefix`.

## 3. Documentation and evidence

- [x] 3.1 Deliver the user guide changes in `user-doc/README.md` per the [user documentation plan](design.md#user-documentation-plan). Review the whole README for stale Setup labels, and run the book build and both `docs-check.py` modes.
- [x] 3.2 Manual check in the user's Logseq with the rebuilt plugin: open Setup, review, cancel, confirm, reopen, observe an update on a large graph, and rename the prefix and confirm that `#` links in block text show the new title. Record the observations in `verification.md`.
- [x] 3.3 Record commands, basis, results, Not run items and limitations in `verification.md`. Prepare `integration.json` with pending publication states.

## Integration handoff - not executed by Apply

After separate authorization: merge the `authoring-setup` delta as a new capability. Publish the domain model additions and glossary rows per [domain-model-changes.md](domain-model-changes.md#publication-mapping). Reconcile the implementation map rows and paragraphs per [design.md](design.md#publication-and-reconciliation-mapping). Search the current user guide and specs for obsolete labels (Install / update as a button, Preview changes as a button, Styles tab, Tag catalogue tab, Diagnostics tab) and distinguish process names and historical documents. Refresh `integration.json` snapshots and run `helpers/closure.py` before the archive move. No ADR publication is required. Deployment and release remain separate.
