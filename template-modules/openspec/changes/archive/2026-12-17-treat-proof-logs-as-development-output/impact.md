# Impact: Treat proof logs as development output

## Reviewed baseline

The baseline is the branch `remove-publisher-transition` at `b49cd76` (2026-12-09), which builds on `main` at `50d98d0`. It includes the requalification logs under `apps/lecturer-app/docs/migration/evidence/RPT-01/`. If that branch is merged first, the baseline is the merge commit; nothing else in this change depends on it.

Sources:

- The requirement "Preserve a traceable monorepo snapshot" in `openspec/specs/suite-foundation/spec.md`.
- `ADR-suite-001` (import provenance) and `ADR-suite-002` (historic feature receipts).
- The implementation map sections "Contract and qualification ownership" and "Required checks" in `openspec/specs/suite-foundation/architecture/implementation-map.md`.
- The CI workflows `.github/workflows/ci.yml` and `release.yml`.

Inventory method: a repository search for `docs/migration/evidence`, `superseded-receipts`, `docs/performance`, `docs/verification` and `current-qualification`. In addition, a dry run in a scratch worktree deleted `apps/lecturer-app/docs/migration/evidence/` and all `superseded-receipts` folders, ran the local checks and then restored the tree:

- `npm test` passed (plugin, 611 app tests with 7 display skips, scripts).
- `npm run test:architecture` passed (34 tests).
- `npm run check` failed in `sync_contracts.py`. A traced run shows that the contract check reads exactly three files: `LR-01/result.json`, `M0-01/fb51446e04f99de6/baseline.json` and `M0-01/fb51446e04f99de6/input-snapshot.tar.gz` (about 36 MB).
- `npm run migration:check` failed, as expected, because the import manifest lists 1,794 imported evidence files.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `suite-foundation` | Owns the monorepo snapshot, the migration check and the development checks | Requirement delta | "Preserve a traceable monorepo snapshot" drops "unchanged historical evidence"; new requirement "Keep proof logs out of the repository". |
| `suite-distribution` | Owns release qualification, candidate binding and stale-receipt rejection | Unchanged | Release CI already keeps its qualification output as workflow artifacts under `build/qualification/`; receipts and their rejection stay. |
| `release-ci` | Owns the CI workflows | Unchanged | The workflow steps stay; only `scripts/release.py` changes where it collects native logs from. |
| `neutral-default-theme`, `presentation-contents` and other feature specs | Their changes produced requalifications | Unchanged | They require qualified templates, not stored logs. |

## Boundary assessment

| Use case and owner | Entry point and boundary | Ports and adapters | Disposition |
| --- | --- | --- | --- |
| Qualify a template (Publishing, development tool) | `apps/lecturer-app/scripts/migration/proof_templates.py`, `--evidence-dir` | Writes `templates.json` and `<template>-capabilities.json` | Change: the default and all documented uses write below `output/proof-logs/`. |
| Seal a qualification receipt (Publishing, development tool) | `scripts/migration/vendor_qualifications.py` | Writes `app/qualifications/*.json`, `manifest.json`, `superseded-receipts/` | Change: no `sourceEvidence`, no superseded-receipt archive; fixed default report paths move to `output/proof-logs/`. |
| Check packaged receipts (Publishing, runtime) | `app.template_architecture.capabilities.CapabilityChecker` | `app.qualifications.load_qualifications` | Reuse: reads receipts only. |
| Check frozen contracts (Suite foundation, `npm run check`) | `scripts/suite.py contracts`, `sync_contracts.py`, `check_runtime_contracts.py` | Reads the three frozen contract baseline files | Reuse: the files stay at their paths. |
| Check imported files (Suite foundation, `npm run migration:check`) | `scripts/migration_check.py` | `docs/migration/import-manifest.json`, `destination-changes.json` | Change: accept a declared removed prefix. |
| Live and release qualification (Distribution) | `scripts/release.py native`, `tests/e2e/host.mjs`, production specs | Write `docs/migration/evidence/<task>/…` inside a temporary root and copy changed files to `build/qualification/native-evidence` | Change: write below `output/proof-logs/` and collect from there. |
| Replay closed migration tasks (development tools) | 42 scripts in `apps/lecturer-app/scripts/migration/` that name `docs/migration/evidence` | Read and write task logs | Classify: remove the scripts that only replay closed tasks, redirect the rest (`design.md`). |

## Model, architecture, and documentation effects

- Domain model and glossary: new term "Proof log"; "Qualification receipt" and "Frozen contract baseline" are named and distinguished from it (`domain-model-changes.md`).
- ADR: new ADR-suite-012 (`architectural-decisions.md`).
- Implementation map: the section "Contract and qualification ownership" gains the proof-log rule and a reference to the list of tracked check inputs (companion in `design.md`).
- Found during Apply: `prepare_proofs.py` and `proof_assets.py` read the pinned draw.io release (`M0-04/drawio-release.json`), `prepare_proofs.py` restores Typst packages from `M0-05/template-inputs.tar.gz` with the hashes in `M0-05/template-regressions.json`, and `generate_integration_matrix.py` reads the original identity snapshot `M0-01/input-snapshot.tar.gz`. These are pinned proof inputs and stay tracked.
- Tracked files deleted (current tree only): see proposal, "Scope and acceptance".
- Tools and tests: `proof_templates.py`, `vendor_qualifications.py`, `qualify_native_inputs.py`, the migration script set, `tests/e2e/host.mjs`, the production specs that write into `docs/migration/evidence`, `scripts/release.py`, `scripts/migration_check.py`, and `docs/migration/destination-changes.json`.
- Name check: `scripts/rename/lecturer_rename.py` and `check_names.py` exclude `docs/migration/`; the exclusions stay because the remaining files there are history.
- Developer documentation: `apps/lecturer-app/README.md` ("Development and evidence", the benchmark paragraph and the sentence on historical PT and M0–M10 proof reports), `apps/lecturer-app/tests/e2e/README.md`, `apps/lecturer-app/tests/fixtures/logseq2/README.md`, and `apps/lecturer-app/docs/design-authoring-tasks.md`, which calls the backlog the completion authority.

## arc42 impact

Only the implementation map changes (above). The building-block, runtime and deployment views describe the product, not development records; they can be reused. `goals-and-stakeholders.md` says maintainers need "explicit compatibility evidence"; receipts and CI artifacts still provide it, so the page can be reused.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Authors and operators | `user-doc/` | No impact: no page refers to proof logs or the evidence folders. |
| Maintainers running proofs and qualification | `apps/lecturer-app/README.md`, `tests/e2e/README.md` | Update: say where proof logs are written, that they are reviewed during development and not committed, and which files stay committed. |

## Slide reference impact

- `openspec/changes/treat-proof-logs-as-development-output/specs/suite-foundation/spec.md` no-impact — The delta changes the monorepo snapshot and proof-log requirements only; presentation eligibility, Slide references and their vectors are untouched.
