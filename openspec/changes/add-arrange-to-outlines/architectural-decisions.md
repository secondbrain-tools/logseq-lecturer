# Architectural decisions for Arrange

## Assessment

Reuse accepted ADR-suite-001 for the two deployments, ADR-suite-011 for versioned fields and ADR-suite-018 for Theme ownership. The durable decision proposed here concerns where structure is interpreted across two products and two renderers. Control placement, labels and the choice of initial diagrams belong in the feature contracts.

## Records and publication mapping

| Basis | Change-local record | Maintained target |
| --- | --- | --- |
| Existing snapshot boundary and the shared native Table model | [ADR-suite-021](architectural-decisions/ADR-suite-021.md), Proposed | `openspec/specs/suite-foundation/architecture/ADR-suite-021.md`. At integration check the identifier, include the record in `openspec/system-architecture/adr-suite-021.md` and link it from `architectural-decisions.md` and `SUMMARY.md` with its actual status. |

## Consistency and unresolved decisions

No accepted record is superseded. The decision requires review before relying on its cross-product contract. Real Logseq verification is still required for the separate grouping guarantee. Neither review nor implementation is claimed here.
