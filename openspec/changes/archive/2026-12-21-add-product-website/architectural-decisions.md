# Architectural decisions for the product website

## Assessment

Reuse accepted ADR-suite-010 and ADR-suite-014. The website consumes the reported Current build through the versioned CLI result. Neither the output lifecycle nor the command boundary changes. No ADR is required for a reversible choice of renderer, static host or example storage. The refresh and storage tradeoffs are documented in design.md.

## Records and publication mapping

No new or superseding record, exception or handbook index update is proposed.

## Consistency and unresolved decisions

The product-website delta can be implemented independently of any later decision on hosting a Logseq Web playground.
