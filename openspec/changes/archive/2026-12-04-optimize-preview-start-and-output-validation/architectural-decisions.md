# Architectural decision assessment

## Assessment

| Existing choice | Disposition | Reason and actual status |
| --- | --- | --- |
| [ADR-suite-010, direct publication and optional history](../../../specs/suite-foundation/architecture/ADR-suite-010.md) | Reuse existing | Accepted. Complete staging, the job fence and recoverable installation remain the publication authority. Delivery verifies served files against the selected completed revision. |
| [ADR-suite-004, incremental Current build](../../../specs/suite-foundation/architecture/ADR-suite-004.md) and [ADR-suite-009, readable artifact locations](../../../specs/suite-foundation/architecture/ADR-suite-009.md) | Reuse existing | Both are accepted. Verification reuse supports incremental installation under the existing identity and ownership rules. |
| [ADR-suite-008, Preview resource addresses](../../accelerate-generation-and-preview/architectural-decisions/ADR-suite-008.md) | Reference the existing proposal | The predecessor owns the proposed record and its disposition. The follow-up preserves its resource-address and session scopes without publishing or approving the decision. |
| Startup scheduling and verified file versions | No ADR required | These are reversible adapter changes within the existing publication and browser lifecycle guarantees. The design records the limits and the tests. |

## Publication mapping

Existing records retain their owning locations. This change adds no decision companion.

## Consistency and unresolved decisions

The startup trace guides implementation within the current App Component contract. The design excludes solutions that require a new artifact storage model or revised app lifecycle semantics.
