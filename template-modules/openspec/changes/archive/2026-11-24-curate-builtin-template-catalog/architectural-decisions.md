# Architectural decisions: curate-builtin-template-catalog

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| ADR-suite-002, embedded CPython AppImage and coordinated versions | Reuse existing | AppImage installs the release wheel and qualifies the same candidate. The accepted decision remains authoritative. |
| Public package resources and ownership of editable Templates and Themes | New ADR | Source visibility, release inclusion and user edits need a durable ownership and update policy. The same decision establishes independent Theme composition with a single-parent chain. The record is proposed. |
| Root opt-in representation and Settings copy controls | No ADR required | These details implement the resource ownership choice and existing catalog composition. The design and contracts cover them. |

## Records and publication mapping

| Existing record / inspected basis | Change-local record | Maintained target / supersession |
| --- | --- | --- |
| `openspec/specs/suite-distribution/architecture/ADR-suite-002.md`, current vendoring and packaged resource discovery | [ADR-suite-003](architectural-decisions/ADR-suite-003.md) | `openspec/specs/suite-distribution/architecture/ADR-suite-003.md`, alongside ADR-suite-002. Reconcile `openspec/system-architecture/architectural-decisions.md` and handbook navigation once a published view exists. Check the ID for collisions at integration. |

## Consistency and unresolved decisions

The maintainer accepted ADR-suite-003 on 2026-11-24. The maintained record and handbook index carry the accepted decision. The exact public artifact and file inventory is a separate release input. Review of that inventory is required before package qualification.
