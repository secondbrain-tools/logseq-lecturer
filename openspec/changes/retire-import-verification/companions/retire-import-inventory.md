# Retire ongoing import accounting

Status: Proposed

## Context

The standalone repository begins after the historical import. The source manifest and destination declarations were omitted. Reconstructing them from today's files would certify the wrong snapshot.

## Decision

Keep independent deployment packages and the reviewed dependency exceptions of ADR-suite-001. Use Git history for changes since the initial commit. Verify published contract bytes, pinned qualification inputs and architecture independently of historical import accounting.

## Alternatives and consequences

Restoring the old inventory would require reviewing ordinary edits against the former repository indefinitely. Removing every check that used migration paths would lose live coverage. The proposed approach drops import-wide byte provenance while retaining checks at current boundaries. Historical provenance remains in the predecessor repository.
