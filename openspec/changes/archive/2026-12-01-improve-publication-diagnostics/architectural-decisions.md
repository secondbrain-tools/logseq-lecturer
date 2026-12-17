# Architectural decisions: Actionable publication diagnostics

## Assessment

| Decision | Disposition | Reason |
| --- | --- | --- |
| ADR-suite-001 (Snapshot monorepo) and ADR-suite-002 (embedded CPython, coordinated versions) | Reuse existing | Authoring and Publishing remain separate deployments. The shared rule is coordinated through packaged contract files and versioned releases. |
| Slide references as target-independent outline positions, implemented in both deployments with shared vectors | New ADR: [ADR-suite-005](architectural-decisions/ADR-suite-005.md) | The choice defines a user-visible identifier across both deployments. A later attempt to align it with rendered footer numbers would reintroduce dependencies the extension deliberately avoids. |
| Message catalog as a pure Publishing module, English only | No ADR required | A routine, reversible placement within Publishing's existing core. |
| Collecting node-level errors with a recoverable-code list | No ADR required | A behavior change owned by the spec delta within the existing planning boundary. |
| `logseq://` deep link with copy fallback | No ADR required | An adapter detail verified during Apply. |

## Records and publication mapping

| Record | Status | Destination at integration |
| --- | --- | --- |
| `architectural-decisions/ADR-suite-005.md` | Proposed | `openspec/specs/suite-foundation/architecture/ADR-suite-005.md`, handbook page `openspec/system-architecture/adr-suite-005.md`, index entry in `openspec/system-architecture/architectural-decisions.md` |

The record number is provisional. At integration, check for collisions with the uncommitted ADR-suite-004 and any other concurrently published record.

## Consistency and unresolved decisions

The suite-foundation delta owns the numbering rule. The ADR owns only its rationale. No decision blocks implementation.
