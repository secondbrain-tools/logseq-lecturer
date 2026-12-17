# Verification: Treat proof logs as development output

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `suite-foundation` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `apps/lecturer-app/docs/migration/evidence/README.md`
- `docs/migration/destination-changes.json`
- `openspec/catalog.json`
- `openspec/specs/suite-foundation/architecture/ADR-suite-012.md`
- `openspec/specs/suite-foundation/architecture/implementation-map.md`
- `openspec/specs/suite-foundation/spec.md`
- `openspec/system-architecture/SUMMARY.md`
- `openspec/system-architecture/adr-suite-012.md`
- `openspec/system-architecture/architectural-decisions.md`

- The maintainer accepted publication in the batch on 2026-12-17. Published ADR-suite-012 in Accepted status and retained the change-local proposal as history.
- Retained proof-log placement and tracked-input coverage and reconciled the former renderer receipt clauses with ADR-suite-020.

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply ran on 2026-12-09 on base `b49cd76` (branch `remove-publisher-transition`). The changes are uncommitted on the local branch `qualification-logs-dev-only`. The repository tracks no proof log. Proof, qualification and live-test tools write their logs below `output/proof-logs/`, receipts are sealed without a log reference, and the migration check accepts the removed imported logs through declared prefixes. All local checks pass on the tree without logs.

Not verified here: the live production specs and the release CI native run. They need Logseq 2.0.2 and the release candidate, which this environment does not run. Their changes are path redirections reviewed by syntax check and diff; the first release CI run is their live check. Requirement integration, ADR publication, the companion and the catalog await separate authorization (`integration.json`).

## Checked basis

- **Inventory (task 1.1):** 53 protected files under `openspec/specs/`, `openspec/system-architecture/` and `openspec/catalog.json` are in `evidence/protected-snapshot-before.sha256`. After Apply a fresh snapshot matches it byte for byte. Before Apply, 1,876 files were tracked below `apps/lecturer-app/docs/migration/evidence/`, `apps/lecturer-app/docs/performance/`, `apps/lecturer-app/docs/verification/`, `docs/migration/current-qualification/` and `docs/migration/qualification-before-startup-fix-2026-11-18/`.
- **Writers (task 2.1):**
  - New helpers `apps/lecturer-app/scripts/migration/proof_logs.py` and `apps/lecturer-app/tests/e2e/proof-logs.mjs`.
  - 25 migration scripts and 22 test harness files write through them; `rg` finds no `docs/migration/evidence` write path left in `tests/e2e`.
  - `node --check` passes for every changed `.mjs` file, and `py_compile` for every script in `scripts/migration`.
  - `scripts/release.py native` collects `output/proof-logs/` through `collect_proof_logs`.
  - `scripts/tests/test_proof_logs.py` (6 tests: default root, environment override, folder creation, rejected paths, Git ignore, JavaScript helper) and two new tests in `scripts/tests/test_release.py` pass.
- **Receipts (task 2.2):** `vendor_qualifications.py` seals through `seal()`. `apps/lecturer-app/tests/native/test_vendor_qualifications.py` (3 tests) shows no `sourceEvidence`, deletion of the superseded receipt without a `superseded-receipts` folder, the new receipt first in the manifest, refusal for a changed implementation file, and proof-log default reports. The existing receipts are unchanged; `CapabilityChecker` accepts them in `npm test`.
- **Migration check (task 2.3):** `scripts/tests/test_migration_check.py` (4 tests) passes. A deleted log below a declared prefix passes; the same deletion without the prefix, a changed kept file below the prefix, and a deleted file outside it fail.
- **Script classification (task 2.4):** of 42 scripts that named `docs/migration/evidence`, 11 were removed, 4 kept unchanged and 27 changed, as listed in `design.md`, "Script classification". `sync_contracts.py` lost the inheritance branch for older freeze gates.
- **Deletion (task 2.5):**
  - 1,869 log files were deleted.
  - Seven tracked check inputs remain with unchanged hashes, listed in the new `apps/lecturer-app/docs/migration/evidence/README.md` (51 MB):
    - frozen contract baseline: `LR-01/result.json`, `M0-01/fb51446e04f99de6/*`;
    - pinned proof inputs: `M0-01/input-snapshot.tar.gz`, `M0-04/drawio-release.json`, `M0-05/template-regressions.json`, `M0-05/template-inputs.tar.gz`.
  - `docs/migration/destination-changes.json` declares three `removedPrefixes`. The review of the recomputed declaration showed only the 11 removed scripts as new removals and only the edited scripts, harness files and documents as new changes.
- **Documentation (task 3.1):** `apps/lecturer-app/README.md` ("Development and evidence", benchmark paragraph, historical proof reports), `tests/e2e/README.md`, `contracts/drafts/README.md`, and a historical-record note in `docs/design-authoring-tasks.md`. The whole affected sections were reviewed. User documentation is unaffected.
- **Commands (task 3.2), all on the final tree:**
  - `npm run check`: exit 0.
  - `npm run migration:check`: 3,872 files, 394 reviewed changes, 2 renamed prefixes, 3 removed prefixes.
  - `npm run test:architecture`: OK.
  - `npm test`: plugin 544 passed, 0 failed; app 614 passed, 7 skipped (no display); scripts 46 OK.
  - `npx openspec validate --all --strict`: 19 passed.
  - `sh scripts/book.sh build`, `docs-check.py --source-only` and the full `docs-check.py`: pass.
  - `python3 scripts/rename/check_names.py`: 0 findings.
  - `scripts/check-slide-reference-impact.py` on a dangling commit of the tree (`69822451`): 1 path assessed, passed.

## Limitations

- Live production specs, `input-qualification.spec.mjs` and `scripts/release.py native` were not run (see conclusion). The open live requalification of `remove-publisher-transition` (task 2.2 there) will be the first run that writes its logs below `output/proof-logs/`.
- Packaged and frozen metadata still name deleted paths: `app/contracts/integration-matrix.json` (field `evidence` entries and `qualification.evidenceDirectory`), `app/contracts/qualification.json` (`proofSourceSnapshot`, `inheritedContractFreeze.sourceSnapshot`) and the `sourceEvidence` of the seven receipts sealed before this change. No code reads these paths; changing them would change packaged contract bytes and receipt hashes. They are historical values.
- Historical records keep their wording and now contain dangling links: `docs/migration/verification.md`, `docs/migration/STATUS.md`, `apps/lecturer-app/docs/migration/RELEASE-CANDIDATE.md`, `apps/lecturer-app/docs/design-authoring-tasks.md`, test fixtures under `tests/fixtures/logseq2/derived/`, and archived changes.
- `proof_template_regressions.py` and `baseline.py` still write into `docs/migration/evidence/`, because they generate tracked check inputs. Running them can change those inputs; the e2e README says so at the command.
- Git history keeps the deleted files; the repository's packed size does not shrink.
