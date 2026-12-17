# Architectural decision assessment

## Assessment

Reuse [ADR-suite-001](../../../specs/suite-foundation/architecture/ADR-suite-001.md) and the existing Authoring boundary in the [implementation map](../../../specs/suite-foundation/architecture/implementation-map.md). Write ordering and draft ownership are application concerns inside the existing plugin deployment. Native writes still use the same graph session and adapter. The design introduces no architectural exception, host transaction contract or deployment dependency.

The application design records the reversible choice to share write ordering across the two ribbon surfaces. No new ADR or decision-index update is required.
