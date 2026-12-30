# ADR-suite-008: Address preview HTML and shared resources independently

Status: Accepted
Date: 2026-12-29
Scope: Publishing preview delivery

## Context

A text-only edit can change the Presentation HTML while leaving every relative dependency unchanged. Including the revision in every resource path prevents browser reuse. CSS, modules and app assets still need a consistent base directory. ADR-suite-010 allows both Direct Output and Generation History.

## Decision

Keep one stable live address per Lecture in the selected output scope. Resolve the completed Current build in Direct Output and the committed Generation in Generation History. Only retained Generations support pins. Identify the Presentation revision in the entrypoint query. Carrying unchanged slides across a Document update preserves that identity. Scope the resource directory by delivery mode, Lecture and a digest of the sorted relative paths, digests and sizes of all Presentation dependencies except the entrypoint.

Bind requests to the client's declared files. Verify Direct Output bytes against the selected revision and reject unavailable or mismatched files. Use the retained Generation and its view lease for history. Allow a finite private cache lifetime for eligible immutable resources. Resolve shell state, HTML and runtime sessions independently.

## Alternatives considered

- Cache the existing generation-prefixed URLs. This helps reopening the same revision. It causes the browser to fetch identical dependencies again on a text-only commit.
- Rewrite generated resource URLs to individual content-addressed paths. This can reuse individual files after a resource change. It would require a general rewrite and qualification of relative CSS, module and app-owned references.
- Serve the mutable stable build directory without a revision binding. Relative URLs would remain simple. The directory can contain part of a replacement while the writer reconciles files, and it cannot represent pinned immutable history.

## Consequences

Text-only commits can reuse browser asset URLs and retain relative path semantics. A change to any member moves the whole resource set to a new URL. The server must re-establish delivery bindings after reconnect and renew leases for retained views. Browser caches may retain already-delivered bytes until expiry. A cache hit gives no authority over revision selection, runtime access or a new server-side read.

## References

ADR-suite-010 governs output selection. The suite foundation requirement *Follow preview* governs revision, availability and position. The [implementation map](../../../../specs/suite-foundation/architecture/implementation-map.md#preview-delivery) identifies the adapters and their checks.
