# Design: Treat proof logs as development output

## Approach and decisions

The rule and its terms are defined in the `suite-foundation` delta and decided in ADR-suite-012. The implementation has three parts:

1. **Redirect writers.** Every tool that writes a proof log writes it below `output/proof-logs/`. The folder is already ignored (`**/output/` in `.gitignore`). One helper per language names the root, so that tools do not repeat the path:
   - Python: `apps/lecturer-app/scripts/migration/proof_logs.py` with `proof_log_dir(task)`. It returns `<app>/output/proof-logs/<task>`, or `$LECTURER_PROOF_LOG_DIR/<task>` when the variable is set, rejects absolute and escaping paths, and creates the folder (for a path with a file suffix, its parent). Writers that used `ROOT/'docs/migration/evidence/<task>…'` call it instead.
   - JavaScript: `apps/lecturer-app/tests/e2e/proof-logs.mjs` with `proofLogPath(root, ...parts)` and the same rule. Writers that used `path.join(root,'docs/migration/evidence/…')` call it instead. `input-qualification.spec.mjs` keeps `LECTURER_QUALIFICATION_DIR` as an override.
   - `scripts/release.py native` collects `<temporary app>/output/proof-logs/` into `build/qualification/native-evidence/` through `collect_proof_logs`, which replaces the earlier comparison against committed evidence.
2. **Stop recording.** `vendor_qualifications.py` seals through `seal()`, which writes no `sourceEvidence` and deletes superseded receipts instead of copying them to `superseded-receipts/`. Its default reports are the proof logs `M10-09/qualification/templates.json`, `M10-04/qualification/generated.json` and `M10-04/qualification/behavior.json` below the proof log root, which are the folders the qualification writers use. `--evidence-dir` keeps its name and meaning.
3. **Delete and declare.** The tracked proof logs are deleted. `scripts/migration_check.py` reads an optional `removedPrefixes` list from `destination-changes.json`: an imported target below such a prefix may be missing, but if it exists it must match its recorded hash or be declared in `changedAfterImport`. The declared prefixes are `apps/publisher/docs/migration/evidence/`, `apps/publisher/docs/performance/` and `apps/publisher/docs/verification/`.

The tracked check inputs stay where they are, because current readers and packaged frozen contracts name their paths:

- Frozen contract baseline: `LR-01/result.json` and `M0-01/fb51446e04f99de6/{baseline.json,input-snapshot.tar.gz}` below `apps/lecturer-app/docs/migration/evidence/`. `tests/e2e/input-baseline.json` and `app/contracts/manifest.json` name them.
- Pinned proof inputs: `M0-04/drawio-release.json`, `M0-05/template-regressions.json`, `M0-05/template-inputs.tar.gz` and `M0-01/input-snapshot.tar.gz`. `prepare_proofs.py`, `proof_assets.py` and `generate_integration_matrix.py` read them; `baseline.py` and `proof_template_regressions.py` generate them.

`apps/lecturer-app/docs/migration/evidence/README.md` lists each tracked input with its reader. `sync_contracts.py` reads the freeze gate only from the selector and requires it to match the selected input fingerprint; the inheritance audit for older gates read retired task logs and was removed.

### Script classification

Apply classified the 42 scripts in `apps/lecturer-app/scripts/migration/` and the 22 test harness files that named `docs/migration/evidence`:

- **Removed** (11 scripts): they only replay or close finished migration tasks and read their task logs. `close_contract_freeze.py`, `close_feasibility.py`, `close_native_data.py`, `close_native_release.py`, `update_backlog.py`, `archive_harness.py`, the task recorder `evidence.py`, `check_contract_inheritance.py` (inheritance audit of the M1-07 freeze), `check_native_delivery.py` (reads the M10-08 retired-source record), `check_source_draft.py` (asserts the M1-02 task report) and `render_typst_proof.py` (reads the M0-05 task report). No production spec depended only on them, so none was removed.
- **Kept unchanged** (4 scripts) as readers or generators of tracked check inputs: `baseline.py`, `proof_template_regressions.py`, `prepare_proofs.py`, `proof_assets.py`.
- **Changed** (27 scripts and 22 test harness files): 25 scripts are redirected writers; `sync_contracts.py` and `vendor_qualifications.py` changed as described above. The redirected writers are every other writer, including `proof_templates.py`, `qualify_native_inputs.py`, `complete_integration_matrix.py`, the conformance scripts, the production probes, `tests/e2e/host.mjs` and the production specs. Pairs that hand a log from one step to the next, such as `consumer_conformance.py` → `producer_conformance.py` and `production_generated_probe.py` → `generated-native.spec.mjs`, use the same proof log path on both sides.
## Hexagonal realization

### Qualify a template and seal a receipt / Publishing development tools

- Driving adapter and application entry point: `scripts/migration/proof_templates.py` and `scripts/migration/vendor_qualifications.py`, run by the maintainer.
- Domain rules and application implementation: `app.template_architecture.capabilities.CapabilityChecker` checks receipts; unchanged.
- Outbound ports and contract references: none. The tools write files.
- Driven adapters and external mappings: the proof log folder `output/proof-logs/`; the receipt folder `app/qualifications/`.
- Composition location and concrete bindings: `proof_logs.proof_log_dir` and `vendor_qualifications.seal`.
- Source dependency direction: development scripts import `app`; `app` imports no script. `scripts/architecture.py` keeps checking this.
- Representative flow: run the proofs → review the logs locally → seal → commit the receipt and `manifest.json` only.
- Verification: the tests in the verification strategy.

### Check imported files / Suite foundation

- Driving adapter and entry point: `npm run migration:check` → `scripts/migration_check.py:check`.
- Rules: the import manifest and the declared destination changes, now with `removedPrefixes`.
- Ports and adapters: none beyond the files.
- Verification: `scripts/tests/test_migration_check.py` (new), with negative controls.

### Native release qualification / Distribution

- Driving adapter and entry point: `python3 scripts/release.py native` in release CI.
- Flow: the production specs write proof logs below `<temporary root>/output/proof-logs/`; `release.py` copies that folder to `build/qualification/native-evidence/`, which the job uploads as `qualification-native`. The hash comparison against committed evidence is removed, because nothing is committed to compare with.
- Verification: a unit test for the collection function; the actual native run is a release CI step and is not run in Apply.

## Delivery slices and risks

1. Writers and helper, receipt sealing and `release.py` collection, with tests. The tree still contains the old logs, so all checks stay green.
2. `migration_check.py` with `removedPrefixes`, with tests.
3. Script classification and removal.
4. Deletion of the tracked logs and the declaration in `destination-changes.json`.
5. Developer documentation.

Risks:

- A missed reader of a deleted log. Mitigation: repeat the dry run (delete, run all local checks) on the final tree, and search for the deleted paths.
- The live production specs cannot be run here (Logseq 2.0.2 and draw.io are not installed). Mitigation: unit-test the path helper and review each changed spec; the first release CI run is the live check, and `verification.md` names this limit.
- Rollback: the deleted files remain in Git history and can be restored with `git checkout <revision> -- <path>`.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/suite-foundation/spec.md` (this change) | Merge the modified and added requirements | `openspec/specs/suite-foundation/spec.md` | `openspec validate --all --strict` |
| `architectural-decisions/ADR-suite-012.md` (this change) | Publish as Accepted after the user's acceptance | `openspec/specs/suite-foundation/architecture/ADR-suite-012.md`, wrapper `openspec/system-architecture/adr-suite-012.md`, index `architectural-decisions.md` and `SUMMARY.md` | Book build and docs-check |
| Implementation map, "Contract and qualification ownership" | Add: "Proof logs are development output below `output/proof-logs/` and are not tracked (ADR-suite-012). The repository keeps the qualification receipts and the tracked check inputs listed in `apps/lecturer-app/docs/migration/evidence/README.md`." Apply prepares the edit as `companions/implementation-map.md`. | `openspec/specs/suite-foundation/architecture/implementation-map.md`, same section | docs-check |
| `apps/lecturer-app/README.md`, "Development and evidence", benchmark paragraph, the sentence on PT and M0–M10 proof reports | Rewrite: where proof logs go, what stays committed; remove links to deleted folders | Same file (Apply) | Whole-section review; link search |
| `apps/lecturer-app/tests/e2e/README.md`, `tests/fixtures/logseq2/README.md`, `docs/design-authoring-tasks.md` | Update paths and the "completion authority" statement | Same files (Apply) | Link search |
| `openspec/catalog.json` | Reconcile ADR-suite-012 and the changed spec | Same file, during integration | Closure helper |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Proof log location | `scripts/tests/test_proof_logs.py` for `proof_logs.proof_log_dir` and `proofLogPath`, including the environment overrides | Paths only |
| Receipt sealing | `apps/lecturer-app/tests/native/test_vendor_qualifications.py` calls `vendor_qualifications.seal` on a temporary report and receipt folder: no `sourceEvidence`, the superseded receipt is deleted, no `superseded-receipts` folder, `manifest.json` lists the new receipt first; a changed implementation file is not sealed; default reports are proof logs | Uses the real script against a copy of `app/qualifications` |
| Receipts still accepted | `npm test` (`test_neutral_theme.py`, capability tests) | Current receipts |
| Migration check | `scripts/tests/test_migration_check.py`: a missing file below a removed prefix passes; a changed kept file below it fails; a missing file outside it fails | Negative controls included |
| No hidden reader | Dry run on the final tree: no tracked proof logs, then `npm run check`, `npm run migration:check`, `npm test`, `npm run test:architecture`; repository search for the deleted paths outside history | Local checks only |
| Release log collection | `scripts/tests/test_release.py` calls `collect_proof_logs` with a temporary app tree that also holds other output and a stale target file | The real native run happens in release CI |
| Repository content | `git ls-files apps/lecturer-app/docs/migration/evidence` lists only the baseline files and the README | — |
| Documentation | Book build, `docs-check.py --source-only` and full docs-check; search for links to deleted folders in current docs | Historical records are excluded by design |
| Protected paths | Snapshot comparison of `openspec/specs/**`, models, ADRs and catalog before and after Apply | — |

## arc42 views

Only the implementation map changes (mapping above). The other views are reused (`impact.md`).
