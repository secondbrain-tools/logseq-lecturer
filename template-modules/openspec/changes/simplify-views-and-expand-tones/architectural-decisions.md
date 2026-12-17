# Architectural decisions: Simplify Views and expand Tones

## Assessment

Reuse existing ADR-suite-011 for versioned revisions and ADR-suite-003 for packaged assets and user copies. Removing an option from installation and active authoring leaves its historical identity readable in the contract. The proposed icon distribution is a reversible build detail.

## Records and publication mapping

No new record or status change is required. Reconcile contract references and bindings as specified in design.md.

## Consistency and unresolved decisions

Guard against accidental contract deletion by comparing the composed projection with the producer and testing removed identities separately from a fresh installation.
