# Architectural decisions: simplify-authoring-ribbons

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| ADR-suite-001, owned deployment boundaries and packaged consumer contracts. | Reuse existing. | Authoring supplies pure presentation metadata and guarded native edits; Publishing retains independent packaged interpretation. No new cross-deployment import, service or storage representation is required. |
| Shared ribbon placement metadata with adapter-specific rendering. | No ADR required. | This extends the existing shared ribbon model and preserves the application save boundary. Header positions, group partitioning and detail surfaces are reversible UI choices recorded in design.md. |
| Reuse existing visibility values, fallback and exclusion behavior. | No ADR required. | Inspection resolves the earlier semantic concern: normal default/non-parent-inheritance behavior already exists. UI aliases and removal of one ordinary selector do not justify a new architecture decision. Historical Publication values remain valid. |

## Records and publication mapping

Create no new or superseding ADR record or placeholder directory. Preserve `openspec/specs/suite-foundation/architecture/ADR-suite-001.md`, its Accepted status and history. Reuse its existing handbook navigation. Concrete implementation-map publication is mapped in design.md and is separate from decision status.

## Consistency and unresolved decisions

The feature delta owns interaction obligations, domain-model-changes.md records unchanged meaning, and design.md owns the current layout and implementation choices. The latter resolves the proposal's exploratory placement questions without inventing stakeholder acceptance of every visual detail. No architectural decision blocks the planned implementation.

If Apply discovers a required wire/semantic change or an outward dependency from the presentation model, revise the affected assessment before proceeding. Do not introduce a broad architecture-test exception to make a UI dependency pass. New significant choices must be assessed on their actual consequences rather than automatically producing an ADR for every added helper or field group.
