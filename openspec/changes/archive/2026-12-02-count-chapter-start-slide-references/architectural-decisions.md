# Architectural decisions for Chapter-start Slide references

## Assessment

| Existing choice | Disposition | Reason |
| --- | --- | --- |
| ADR-suite-001, independently deployed Authoring and Publishing | Reuse existing. | No runtime callback or cross-application source dependency is added. |
| ADR-suite-005, authored-only Slide references | Partially supersede through a proposed decision. | The reference sequence gains established automatic Chapter-start positions. The read-only derivation and shared vectors remain. |
| Independent rendered deck numbering | Reuse existing. | The export owns the actual presentation ordinal and the reference sequence owns the graph location. |

## Publication mapping

Review [ADR-suite-007](architectural-decisions/ADR-suite-007.md) before publishing it under `openspec/specs/suite-foundation/architecture/ADR-suite-007.md`. Recheck the identifier and actual approval status during integration. Add the supersession reference to ADR-suite-005 and update the existing handbook decision index. Preserve both records and the justification for the earlier choice.

## Consistency

The suite foundation delta owns the observable requirement and future impact review. The domain model defines shared meaning. The design maps the two applications and executable checks.
