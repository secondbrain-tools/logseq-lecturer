# ADR-suite-012: Proof logs are development output

Status: Accepted
Date: 2026-12-09
Accepted: 2026-12-17
Scope: Suite foundation

## Context

The migration into the monorepo imported the Publisher application's task records: proof reports, capability tables, host records, screenshots and source snapshots under `docs/migration/evidence/`, with performance and verification reports beside them. `suite-foundation` required the snapshot to retain this "unchanged historical evidence", and each later requalification added its reports and archived the superseded receipts. In December 2026 the tracked logs amounted to 1,814 files and 536 MB, and a single template requalification added about 24,000 lines.

Current checks need little of this. A dry run without the logs passed `npm test` and the architecture checks. The contract check needs the frozen contract baseline (three files), the proof toolchain setup and the integration matrix generator need four pinned input files, and the migration check needs the deletion to be declared. At the time of the decision, packaged qualification receipts carried the implementation hashes checked during generation and release. Those checks did not need the logs.

## Decision

Proof logs are development output. Tools write them below the ignored folder `output/proof-logs/`. Maintainers review them while developing a change, and release CI keeps the logs of its runs as workflow artifacts. The repository tracks no proof log. It keeps the qualification receipts, which no longer reference a proof log, the frozen contract baseline and the pinned proof inputs that the proof toolchain setup reads. Superseded receipts are deleted.

ADR-suite-020 removes the packaged renderer capability receipts and their generation gate. The tracked proof inputs and release CI log policy above still apply.

Authority: the user's decision of 2026-12-09 that the logs are a tool and not a record, and that traceability through them is not needed.

## Alternatives considered

- **Keep committing logs** (current practice): keeps every report next to the code but grows the repository with each qualification and makes reviews noisy.
- **Commit only the report a receipt references** (`templates.json`, without the capability table): keeps receipts verifiable against a stored report, but still treats the logs as records, which the user rejected.
- **Compress or move logs to Git LFS**: reduces checkout size but keeps the record obligation and adds tooling.

## Consequences

- The repository stops growing with each qualification, and checkouts lose about 500 MB of tracked files. Git history keeps the old files; this decision does not rewrite history.
- A receipt can no longer be traced to a stored report. Its implementation hashes and case results remain the enforced statement; the report exists only for the developer who ran it, or as a release CI artifact for its retention period.
- Scripts that only replay closed migration tasks are removed.
- The frozen contract baseline and the pinned proof inputs remain tracked under their existing paths, listed with their readers in `apps/lecturer-app/docs/migration/evidence/README.md`.
- `ADR-suite-002` stays valid. Its sentence that historic feature receipts are not re-sealed still holds for active receipts. Superseded receipts are no longer kept.

## References

- Requirement "Keep proof logs out of the repository" in `openspec/specs/suite-foundation/spec.md`.
- Implementation map, section "Contract and qualification ownership".
