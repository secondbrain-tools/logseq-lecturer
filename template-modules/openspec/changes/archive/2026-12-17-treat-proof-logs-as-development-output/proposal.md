# Proposal: Treat proof logs as development output

## Why and outcome

Proof and qualification runs write detailed reports: case results, capability tables, host versions, screenshots and command output. The repository keeps them as permanent records. `apps/lecturer-app/docs/migration/evidence` alone holds 1,814 tracked files (536 MB), and every requalification adds more. The change `remove-publisher-transition` added about 24,000 lines for one template requalification (`RPT-01`).

On 2026-12-09 the user decided that these reports are a development tool, not a record. They are used and reviewed while a change is developed. The repository does not keep them for traceability.

The outcome is a repository that no longer stores proof logs. Proof and qualification tools write their logs to an ignored output folder, and release CI keeps its logs as workflow artifacts. The repository keeps only what a current check or proof tool needs: the qualification receipts that the application packages and checks, the frozen contract baseline that the contract check reads, and the pinned proof inputs that the proof toolchain setup reads.

## Scope and acceptance

In scope:

- The new term **proof log** and the rule that proof logs are development output (`domain-model-changes.md`, requirement delta in `suite-foundation`, ADR-suite-012).
- Proof, qualification and live-test tools write proof logs below `output/proof-logs/` instead of `docs/migration/evidence/`. This includes `proof_templates.py`, `vendor_qualifications.py`, `qualify_native_inputs.py`, the production specs and `tests/e2e/host.mjs`.
- `vendor_qualifications.py` no longer writes `sourceEvidence` into new receipts and no longer archives superseded receipts.
- The committed proof logs are deleted from the current tree:
  - `apps/lecturer-app/docs/migration/evidence/`, except the tracked check inputs (frozen contract baseline and pinned proof inputs);
  - `apps/lecturer-app/docs/performance/` and `apps/lecturer-app/docs/verification/`;
  - `docs/migration/current-qualification/` and `docs/migration/qualification-before-startup-fix-2026-11-18/`.
- Migration scripts that only replay closed migration tasks (M0–M10, PT, LR) and cannot run without the deleted logs are removed. Scripts that current checks or current qualification use are kept and redirected.
- `scripts/migration_check.py` and `docs/migration/destination-changes.json` accept the deletion through a declared removed prefix instead of 1,790 single entries.
- `scripts/release.py native` collects the logs of the native run from `output/proof-logs/` into `build/qualification/native-evidence`, which release CI already uploads.
- Developer documentation that points to the deleted folders.

Acceptance examples:

- After `proof_templates.py --template suite-default`, the report is under `output/proof-logs/`, and `git status` shows only the changed receipt and `manifest.json`.
- A fresh checkout contains no tracked file below `apps/lecturer-app/docs/migration/evidence/` other than the seven tracked check inputs and the README that lists them. `npm run check`, `npm run migration:check` and `npm test` pass.
- A receipt sealed after this change contains no `sourceEvidence`, and `CapabilityChecker` accepts it as before.
- `python3 scripts/release.py native` in release CI still uploads the logs of its run under `build/qualification/native-evidence`.

Non-goals:

- Qualification receipts in `apps/lecturer-app/app/qualifications/` stay. They are packaged and checked (`CAPABILITY_IMPLEMENTATION_HASH_MISMATCH`); they are not proof logs.
- The frozen contract baseline stays at its current paths, because the packaged frozen contracts name them (`design.md`).
- Change-local evidence of OpenSpec changes (`openspec/changes/**/evidence/`) stays. The schema's closure helper checks it, and archived changes are history that this change does not rewrite.
- Git history is not rewritten. Deleting the files does not shrink the repository's history (about 480 MB packed); it stops further growth and removes the files from checkouts.
- Historical records such as `docs/migration/verification.md`, `STATUS.md` and archived changes keep their wording, even where they name deleted paths.

Compatibility and failure limits:

- A deleted proof log can be recovered from Git history, but no current check, document or tool depends on it.
- A receipt sealed before this change keeps its `sourceEvidence` field. Its path may name a deleted file; no code reads the field.

## Owning contexts and architecture

The rule belongs to the suite foundation, which owns the monorepo snapshot, the migration check and the development checks (`openspec/specs/suite-foundation/spec.md`). Distribution owns release qualification and its CI artifacts. Publishing owns the packaged qualification receipts and `CapabilityChecker`, which this change does not alter. No runtime boundary, port or adapter changes. The change affects development tools, checks and tracked files only.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suite-foundation`: "Preserve a traceable monorepo snapshot" no longer requires unchanged historical evidence. A new requirement "Keep proof logs out of the repository" defines the rule.

## Decisions and risks

- The user decided the rule on 2026-12-09. ADR-suite-012 records it, because it reverses a durable practice that the original migration plan and `suite-foundation` established.
- Risk: a deleted log is read by a check that the inventory missed. The impact inventory comes from a dry run that deleted the logs and ran `npm run check`, `npm test` and `npm run test:architecture`. Only the contract check failed, and its three input files stay. Apply repeats the dry run on the final tree.
- Risk: a kept migration script silently depends on a deleted log. Apply classifies each of the 42 scripts that name `docs/migration/evidence` (`design.md`, "Script classification").
- Open question for the user: should the frozen contract baseline move to a clearer location such as `apps/lecturer-app/contracts/freeze/`? Moving it rewrites the packaged frozen contract manifests. This plan keeps the current paths.
