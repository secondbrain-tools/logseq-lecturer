# Architectural decisions: span-columns-in-place

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Set two-column parts as column containers when a PDF contains a spanning element | No ADR required | A detail of one adapter, the document renderer, forced by what the pinned Typst version offers; recorded in design with the evidence. It can be replaced without touching another component when Typst gains in-place spanning or balanced columns. |
| Keep page columns for every other PDF | No ADR required | Keeps existing output unchanged; recorded in design. |

## Records and publication mapping

None.

## Consistency and unresolved decisions

No open decision.
