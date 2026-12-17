# ADR-suite-004 — Update the stable filesystem build incrementally

Status: Proposed  
Date: 2026-11-23  
Scope: Publishing

## Context

Publisher uses a generation directory and atomic JSON pointer for preview consistency and for recovery from failed jobs. Repeated builds need a stable filesystem location containing the current HTML, PDF and files they depend on. Most static dependencies can have identical bytes across content edits. The configured output destination can reside on a separate filesystem from the generation store.

## Decision

Keep the existing atomic generation commit authoritative for Publisher. Update an ordinary stable build directory after that commit by retaining matching files and atomically replacing individual changed files. Clean up obsolete owned files after replacement installation succeeds. Reconcile an incomplete update from the current committed manifest and recorded path ownership. The requested compiler-style workflow prioritizes avoiding repeated copies of unchanged files.

## Alternatives considered

- Prepare a complete separate build and atomically switch a directory link. Copying the complete build repeats writes for byte-identical files. Sharing files across successive staging builds adds filesystem capabilities and ownership considerations and still recreates their directory entries.
- Link directly into the generation store. This couples copied outputs to generation retention and can expose cache-backed dependencies and private metadata.
- Redesign the generation store so the same filesystem entry controls both forms of access. This would constrain output/store placement and require migration of the existing pointer protocol.

## Consequences

The build is self-contained and reuses matching files in place. The stable directory can expose intermediate files to a filesystem reader while installation is in progress. A late disk or permissions error can leave a partial update, which a subsequent export reconciles. A failure during rendering or compilation occurs before build changes. The private generation pointer still gives live preview a complete generation in each browser load.

## References

See the Publish generation requirement in the change delta and the publication bindings in the design. The suite foundation implementation map owns the maintained binding after integration.
