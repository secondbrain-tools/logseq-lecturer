# ADR-suite-022: Retire ongoing import accounting

Status: Accepted
Date: 2026-12-21
Scope: Suite foundation
Partially supersedes: ADR-suite-001

## Context

The standalone repository begins after the historical import. The source manifest and destination declarations were omitted. Reconstructing them from today's files would certify the wrong snapshot.

## Decision

Keep independent deployment packages and the reviewed dependency exceptions of ADR-suite-001. Use Git history for changes since the initial commit. Verify published contract bytes, pinned qualification inputs and architecture independently of historical import accounting.

## Alternatives and consequences

Restoring the old inventory would require reviewing ordinary edits against the former repository indefinitely. Removing every check that used migration paths would lose live coverage. The decision drops import-wide byte provenance while retaining checks at current boundaries. Historical provenance remains in the predecessor repository.
