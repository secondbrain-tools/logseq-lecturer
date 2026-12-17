# ADR-suite-009: Resolve readable artifact locations by identity metadata

Status: Accepted  
Date: 2026-12-04  
Scope: Publishing

## Context

The Generation store uses graph and Publication identifiers as directory components. Publishers can currently derive a path from the incoming identity without scanning the store. User-selected labels and ancestor depth introduce collisions and mean one identity can have earlier content in a different location. Live and pinned Preview, generation retention and session scopes rely on resolving that identity consistently. The user selected readable hierarchy for both the Current build and the artifact store.

## Decision

Add versioned store metadata that maps a Publication identity to its active location and retained locations and maps Generation identities to validated relative paths. Keep the existing transport identities and Generation manifests. Make the first location cutover atomic under the store and Publication locks, with the new pointer durable before activation. Keep earlier locations available for retention and pinned lookup. The Current build keeps the separate publication and repair mechanism in ADR-suite-004.

## Alternatives considered

- Derive locations from current graph labels on each access. Renames and ancestry moves would change the expected folder, and detached Preview has no authoritative graph session.
- Scan directories for matching UUID metadata when opening a Publication. Cost would grow with unrelated Publications and interfere with the direct lookup requirement.
- Rename all existing paths immediately. Such a migration would require moving retained output and coordinating old writers and open leases before any Publication could use the new layout.

## Consequences

The store can allocate readable names independently of identity and resolve its current and retained output without a graph connection. Location metadata becomes part of the durable store protocol and requires recovery and mixed-layout tests. Legacy directories can remain reachable under their original paths during their retention period. An older Publisher can read a store it previously managed before the new layout is activated. Open the adopted store with a Publisher that understands its location metadata.

## References

The user selected readable hierarchy for both output trees and approved local publication on 2026-12-04. The suite foundation requirement *Allocate readable output locations* and its implementation map define the maintained behavior and bindings.
